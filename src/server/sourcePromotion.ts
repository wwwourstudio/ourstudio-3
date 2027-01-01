import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,symlinkSync,unlinkSync,writeFileSync} from 'node:fs'
import {join,sep} from 'node:path'
import {SYSTEM_PROJECT_REPO,gitHash} from '../protectedSystemProject.ts'
import type {ProtectedSourcePort} from './protectedGitSource.ts'
import type {IsolatedChecks,SourceCheck} from './isolatedSourceChecks.ts'
import {sourceSizeIssueForText} from './sourceSizePolicy.mjs'
const digest=(x:string|Buffer)=>createHash('sha256').update(x).digest('hex')
const sha=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export type SourceQualification={schema:'ourstudio.source-qualification.v1';id:string;proposalId:string;base:string;commit:string;tree:string;path:string;candidateSha256:string;branch:string;bundleSha256:string;checks:SourceCheck[];status:'verified-not-pushed'}
export type SourceWriteGrant={ownerUid:string;repository:typeof SYSTEM_PROJECT_REPO;repositoryId:number;installationId:number|null;grantKind?:'github-app-user'|'owner-local-gh-cli';githubUserId:number;grantVersion:string;expiresAt:number;revoked:boolean;permissions:{metadata:'read';contents:'write';pullRequests:'write'};defaultBranch:'main';mainHead:string}
export type SourcePushReceipt={repository:typeof SYSTEM_PROJECT_REPO;branch:string;base:string;commit:string;pullRequestUrl:string|null;status:'branch-pushed-pr-opened'|'fixture-branch-pushed-no-pr'}
/** Real owner-linked GitHub write authority, separately provisioned. An existing metadata-only or login grant is not enough. The provider must atomically recheck owner/grant/repo/main and read back branch/PR; no force pushes/merges. */
export interface ScopedSourceWriter{current(ownerUid:string):Promise<SourceWriteGrant|null>;pushVerified(input:{grant:SourceWriteGrant;qualification:SourceQualification;bundlePath:string;recheck?:()=>Promise<boolean>}):Promise<SourcePushReceipt|null>}
function validGrant(x:SourceWriteGrant|null,owner:string,base:string):x is SourceWriteGrant{return !!x&&x.ownerUid===owner&&x.repository===SYSTEM_PROJECT_REPO&&Number.isSafeInteger(x.repositoryId)&&x.repositoryId>0&&(x.grantKind==='owner-local-gh-cli'?x.installationId===null:Number.isSafeInteger(x.installationId)&&Number(x.installationId)>0)&&Number.isSafeInteger(x.githubUserId)&&x.githubUserId>0&&!x.revoked&&x.expiresAt>Date.now()&&x.defaultBranch==='main'&&x.mainHead===base&&/^[A-Za-z0-9_-]{1,128}$/.test(x.grantVersion)&&x.permissions?.metadata==='read'&&x.permissions.contents==='write'&&x.permissions.pullRequests==='write'&&Object.keys(x.permissions).sort().join(',')==='contents,metadata,pullRequests'}
export type SourcePromotionPort={canPush(uid:string,base:string):Promise<boolean>;qualify(uid:string,id:string):Promise<SourceQualification|null>;push(uid:string,qualificationId:string,explicit:true,recheck:()=>Promise<boolean>):Promise<SourcePushReceipt|null>}
/** Local exact Git candidate and checks; public write is a separate explicit action. */
export function createSourcePromotion(config:{source:ProtectedSourcePort;checkout:string;privateDirectory:string;dependencies:string;checks:IsolatedChecks;writer?:ScopedSourceWriter}):SourcePromotionPort{
 const sourceRoot=realpathSync(config.checkout),root=realpathSync(config.privateDirectory),deps=realpathSync(config.dependencies)
 if(root===sourceRoot||root.startsWith(sourceRoot+sep)||sourceRoot.startsWith(root+sep)||lstatSync(config.privateDirectory).isSymbolicLink()||(lstatSync(root).mode&0o077)!==0||config.checks.kind!=='owner-local-macos-seatbelt')throw Error('Exact private qualification directory and isolated checker required.')
 const gitHome=join(root,'git-home');if(!existsSync(gitHome))mkdirSync(gitHome,{mode:0o700})
 const env={PATH:'/usr/bin:/bin',HOME:gitHome,GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:'/dev/null',GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0',GIT_ALLOW_PROTOCOL:'file',GIT_AUTHOR_NAME:'OurStudio Dojo',GIT_AUTHOR_EMAIL:'dojo@ourstudio.invalid',GIT_COMMITTER_NAME:'OurStudio Dojo',GIT_COMMITTER_EMAIL:'dojo@ourstudio.invalid'}
 const git=(cwd:string,...args:string[])=>execFileSync('/usr/bin/git',['-C',cwd,'-c','core.hooksPath=/dev/null',...args],{env,timeout:30_000,maxBuffer:8_000_000,stdio:['ignore','pipe','pipe']}).toString().trim()
 let busy=false
 function readReceipt(uid:string,id:string){if(!sha(id))return null;try{const data=JSON.parse(readFileSync(join(root,id+'.json'),'utf8')),q=data.q as SourceQualification;if(data.ownerKey!==digest(uid)||q.id!==id||!sha(q.bundleSha256)||!gitHash(q.commit)||!gitHash(q.base)||!gitHash(q.tree)||digest(JSON.stringify({ownerKey:data.ownerKey,...Object.fromEntries(Object.entries(q).filter(([k])=>k!=='id'))}))!==id)return null
 const work=realpathSync(data.work);if(!work.startsWith(root+sep)||!lstatSync(join(work,'candidate.bundle')).isFile()||digest(readFileSync(join(work,'candidate.bundle')))!==q.bundleSha256)return null
 const checkout=join(work,'checkout');if(git(checkout,'rev-parse','HEAD')!==q.commit||git(checkout,'rev-parse','HEAD^{tree}')!==q.tree||git(checkout,'rev-parse','HEAD^')!==q.base||git(checkout,'status','--porcelain')||git(checkout,'diff','--name-only',q.base,q.commit)!==q.path||digest(readFileSync(join(checkout,q.path)))!==q.candidateSha256)return null
 const record=config.source.readStaged?.(uid,q.proposalId);if(!record?.neoReceipt||record.receipt.candidateSha256!==q.candidateSha256||record.change.revision!==q.base||record.change.path!==q.path)return null
 return {q,bundle:join(work,'candidate.bundle')}
 }catch{return null}}
 return {
 async canPush(uid,base){try{return gitHash(base)&&config.source.project().revision===base&&!!config.writer&&validGrant(await config.writer.current(uid),uid,base)}catch{return false}},
 async qualify(uid,id){if(busy||!sha(id)||!config.source.readStaged)return null;busy=true;try{
  const staged=config.source.readStaged(uid,id);if(!staged?.neoReceipt)return null;const {change,candidate,receipt}=staged,project=config.source.project();if(project.revision!==change.revision||project.tree!==change.tree||digest(candidate)!==receipt.candidateSha256)return null
  const work=mkdtempSync(join(root,'qualification-')),checkout=join(work,'checkout'),tmp=join(work,'tmp');mkdirSync(checkout);mkdirSync(tmp)
  git(checkout,'init','--quiet');git(checkout,'fetch','--no-tags','--depth=1',sourceRoot,change.revision);git(checkout,'checkout','--detach',change.revision)
  if(git(checkout,'rev-parse','HEAD^{tree}')!==change.tree||git(checkout,'status','--porcelain')||git(checkout,'rev-parse','HEAD:'+change.path)!==change.blob)return null
  const path=join(checkout,change.path);if(lstatSync(path).isSymbolicLink()||!realpathSync(path).startsWith(checkout+sep))return null
  const sizeIssue=sourceSizeIssueForText(change.path,readFileSync(path,'utf8'),candidate);if(sizeIssue){console.warn('SOURCE SIZE ERROR '+sizeIssue);return null}
  writeFileSync(path,candidate,'utf8');git(checkout,'add','--',change.path);if(git(checkout,'diff','--cached','--name-only')!==change.path)return null
  git(checkout,'commit','--quiet','-m','Dojo verified source leaf '+id.slice(0,16));const commit=git(checkout,'rev-parse','HEAD'),tree=git(checkout,'rev-parse','HEAD^{tree}'),branch='dojo/source-'+id.slice(0,32)
  if(git(checkout,'rev-parse','HEAD^')!==change.revision||git(checkout,'status','--porcelain'))return null
  const dependencyLink=join(checkout,'node_modules');symlinkSync(deps,dependencyLink,'dir');const checks=config.checks.run(checkout,tmp)
  if(!lstatSync(dependencyLink).isSymbolicLink()||realpathSync(dependencyLink)!==deps)return null;unlinkSync(dependencyLink)
  if(checks.map(c=>c.name).join(',')!=='typecheck,tests,build'||checks.some(c=>!c.passed||!sha(c.outputSha256))||git(checkout,'status','--porcelain')||git(checkout,'rev-parse','HEAD')!==commit||git(checkout,'rev-parse','HEAD^{tree}')!==tree||digest(readFileSync(path))!==receipt.candidateSha256||config.source.project().revision!==change.revision)return null
  git(checkout,'branch',branch,commit);const bundle=join(work,'candidate.bundle');git(checkout,'bundle','create',bundle,'refs/heads/'+branch,'^'+change.revision)
  const body={schema:'ourstudio.source-qualification.v1' as const,proposalId:id,base:change.revision,commit,tree,path:change.path,candidateSha256:receipt.candidateSha256,branch,bundleSha256:digest(readFileSync(bundle)),checks,status:'verified-not-pushed' as const},ownerKey=digest(uid),qid=digest(JSON.stringify({ownerKey,...body})),q={...body,id:qid}
  writeFileSync(join(root,qid+'.json'),JSON.stringify({ownerKey,q,work}),{mode:0o600,flag:'wx'});return readReceipt(uid,qid)?.q??null
 }catch{return null}finally{busy=false}},
 async push(uid,id,explicit,recheck){if(explicit!==true||busy||!config.writer)return null;busy=true;try{const prepared=readReceipt(uid,id);if(!prepared||!await recheck())return null;const grant=await config.writer.current(uid);if(!validGrant(grant,uid,prepared.q.base)||!await recheck())return null;const receipt=await config.writer.pushVerified({grant,qualification:prepared.q,bundlePath:prepared.bundle,recheck});return receipt&&receipt.repository===SYSTEM_PROJECT_REPO&&receipt.branch===prepared.q.branch&&receipt.commit===prepared.q.commit&&receipt.base===prepared.q.base&&(config.source.project().mode==='fixture'?receipt.status==='fixture-branch-pushed-no-pr'&&receipt.pullRequestUrl===null:receipt.status==='branch-pushed-pr-opened'&&typeof receipt.pullRequestUrl==='string'&&/^https:\/\/github\.com\/wwwourstudio\/ourstudio-3\/pull\/[1-9][0-9]*$/.test(receipt.pullRequestUrl))?receipt:null}catch{return null}finally{busy=false}}
 }
}
