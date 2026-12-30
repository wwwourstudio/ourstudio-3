/** One explicit public GitHub repository at a time, source metadata only.
 * No article scraping, source download, code execution or automatic rights grant. */
const plainRepo=/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}\/[a-zA-Z0-9_.-]{1,100}$/
const validSha=(x:unknown):x is string=>typeof x==='string'&&/^[0-9a-f]{40}$/.test(x)
const validLicense=(x:unknown):x is string=>typeof x==='string'&&/^[A-Z0-9][A-Z0-9.+-]{0,39}$/i.test(x)
const branchOk=(x:unknown):x is string=>typeof x==='string'&&x.length<=160&&!x.includes('..')&&!x.includes('//')&&!/[\x00-\x20<>?#\\]/.test(x)&&!x.startsWith('/')&&!x.endsWith('/')
export function validPublicRepo(x:unknown):x is string{return typeof x==='string'&&plainRepo.test(x)&&!x.split('/').some(s=>s==='.'||s==='..')}
export type SkillDiscoveryNote={schema:'ourstudio.neo.skill-discovery.v1';repository:string;repositoryUrl:string;commit:string;commitUrl:string;reportedSpdx:string|null;classification:'reference-only';sourceRead:false;learnedModel:false;executable:false;observedAt:string}
async function readJson(url:URL,fetcher:typeof fetch){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6000)
 try{const r=await fetcher(url,{credentials:'omit',method:'GET',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:abort.signal})
  if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw Error('Public repository metadata unavailable.')
  const body=await r.text();if(body.length>512000)throw Error('Public metadata exceeds local budget.');return JSON.parse(body)
 }finally{clearTimeout(timer)}
}
export async function inspectPublicSkillRepo(repository:string,fetcher:typeof fetch=fetch):Promise<SkillDiscoveryNote>{
 if(!validPublicRepo(repository))throw Error('Enter an explicit public owner/repository.')
 const base='https://api.github.com/repos/'+repository
 const repo=await readJson(new URL(base),fetcher)
 if(repo.private!==false||repo.full_name?.toLowerCase()!==repository.toLowerCase()||!branchOk(repo.default_branch))throw Error('Repository identity or visibility unavailable.')
 const commit=await readJson(new URL(base+'/commits/'+encodeURIComponent(repo.default_branch)),fetcher)
 if(!validSha(commit.sha))throw Error('Could not read exact revision.')
 return {schema:'ourstudio.neo.skill-discovery.v1',repository,repositoryUrl:'https://github.com/'+repository,commit:commit.sha,commitUrl:'https://github.com/'+repository+'/tree/'+commit.sha,reportedSpdx:validLicense(repo.license?.spdx_id)&&repo.license.spdx_id!=='NOASSERTION'?repo.license.spdx_id:null,classification:'reference-only',sourceRead:false,learnedModel:false,executable:false,observedAt:new Date().toISOString()}
}
export function verifyDiscoveryNote(expected:string,x:unknown):x is SkillDiscoveryNote{
 try{const n=x as SkillDiscoveryNote;return validPublicRepo(expected)&&!!n&&Object.keys(n).sort().join(',')==='classification,commit,commitUrl,executable,learnedModel,observedAt,reportedSpdx,repository,repositoryUrl,schema,sourceRead'&&n.schema==='ourstudio.neo.skill-discovery.v1'&&n.repository===expected&&n.repositoryUrl==='https://github.com/'+expected&&validSha(n.commit)&&n.commitUrl==='https://github.com/'+expected+'/tree/'+n.commit&&(n.reportedSpdx===null||validLicense(n.reportedSpdx))&&n.classification==='reference-only'&&n.sourceRead===false&&n.learnedModel===false&&n.executable===false&&new Date(n.observedAt).toISOString()===n.observedAt}catch{return false}
}
