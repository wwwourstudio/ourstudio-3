import {getActivePage,type Site} from './builderData'
import {normalizeModule,defaultCapabilitiesFor,attachModuleToSite} from './modules'
import {createOwnerArticle} from './site-modules/owner-blog'
import {scopeForSite} from './generalDojoIntent'
import {compileGeneralDojo} from './generalDojoGraph'
import {buildDependencyMap} from './dependencyMap'
import {canonicalJson} from './releaseProtocol'
import {copyDigest,type CopyScope} from './localCopyEdit'
import {validBlogInstallParams,type BlogInstallParams} from './project-graph/site-blog-contract'
export type BoundBlogAction={kind:'bound-blog';scope:CopyScope;site:Site;params:BlogInstallParams}
export type BoundBlogResult={scope:CopyScope;params:BlogInstallParams;candidate:Site;candidateDigest:string;resultDigest:string}
const plannedCodes=new Set(['DOJO_OWNER_INPUT','DOJO_DECLARED','DOJO_RELEASE_BLOCKED','DOJO_UNQUALIFIED'])
/** One actual local editorial module, reusing existing module lifecycle and
 * owner article construction. No stock media, newsletter, real data writes. */
export function composeOwnerBlog(site:Site,params:BlogInstallParams):Site{
 if(!validBlogInstallParams(params)||site.buildPhase==='awaiting-clarification'||!site.pages?.length)throw Error('Complete the current site first and provide exact blog parameters.')
 const id=params.slug,rootPageId='modpage-'+id,prefix='mod-'+id
 if(site.modules?.some(m=>m.type==='blog'))throw Error('A blog already exists. Edit its existing article leaves instead.')
 if(site.modules?.some(m=>m.id===id||m.rootPageId===rootPageId)||site.pages.some(p=>p.slug===id||p.id===rootPageId)||[site.textOverrides,site.styles,site.mediaOverrides,site.linkOverrides??{}].some(row=>Object.keys(row).some(k=>k==='nav-page-'+rootPageId||k==='section-'+prefix||k.startsWith(prefix+'-')))||site.hiddenElements?.[rootPageId]?.length)throw Error('That blog route or retained namespace already exists. Choose a new route.')
 const oldScope=scopeForSite(site)
 if(oldScope&&(oldScope.excluded?.includes('blog')||oldScope.uncertain?.includes('blog')))throw Error('Resolve the existing blog capability decision before installation.')
 const article=createOwnerArticle('first-article',params.articleTitle,params.articleBody,params.category)
 const module=normalizeModule({id,type:'blog',name:params.name,slug:id,rootPageId,capabilities:defaultCapabilitiesFor('blog').filter(x=>x!=='subscribe-hook'),ownedKeys:{pageIds:[],sectionIds:[],textKeys:[],styleKeys:[],mediaKeys:[],hookIds:[]},data:{kind:'blog',authoring:'owner-authored',heading:params.name,subtitle:params.intro,categories:['All',params.category],authors:[],posts:[article]}})
 const attached=attachModuleToSite(site,module)
 const goal=oldScope??{kind:'website' as const,requested:[],installed:[],reviewIntent:true}
 const candidate={...attached,buildPhase:site.buildPhase,dojoIntent:{...goal,requested:[...new Set([...goal.requested,'blog'])].sort(),installed:[...new Set([...goal.installed,'blog'])].sort()}}
 compileGeneralDojo(candidate.dojoIntent)
 if(canonicalJson(site.pages)!==canonicalJson(candidate.pages?.filter(p=>p.id!==rootPageId))||canonicalJson(site.modules??[])!==canonicalJson(candidate.modules?.filter(m=>m.id!==id)))throw Error('Existing page or module would change. No installation.')
 const ignore=new Set(['modules','pages','activePageId','sections','dojoIntent'])
 const rest=(s:Site)=>Object.fromEntries(Object.entries(s).filter(([k])=>!ignore.has(k)))
 if(canonicalJson(rest(site))!==canonicalJson(rest(candidate)))throw Error('Unrelated site field would change.')
 const issues=(s:Site)=>new Set(Object.values(buildDependencyMap(s).nodeMap).flatMap(n=>n.issues.filter(i=>n.id==='leaf-dojo-invalid'||!plannedCodes.has(i.code)).map(i=>[n.id,i.id,i.code,i.severity].join(':')))),prior=issues(site)
 if([...issues(candidate)].some(i=>!prior.has(i)))throw Error('Blog module introduces a new static diagnostic. No installation.')
 return candidate
}
export async function proposeBoundBlogInstall(action:BoundBlogAction):Promise<BoundBlogResult>{
 const {scope,site,params}=action
 if(action.kind!=='bound-blog'||!/^proj-[a-z0-9-]{4,80}$/.test(scope.projectId)||!Number.isSafeInteger(scope.baseVersion)||scope.baseVersion<0||!/^[a-f0-9]{64}$/.test(scope.ownerScope)||scope.pageId!==getActivePage(site).id||scope.siteDigest!==await copyDigest(site))throw Error('Exact blog draft scope changed.')
 const candidate=composeOwnerBlog(site,params),candidateDigest=await copyDigest(candidate)
 return {scope,params,candidate,candidateDigest,resultDigest:await copyDigest({scope,params,candidateDigest})}
}
export async function verifyBoundBlogResult(action:BoundBlogAction,result:unknown){try{return canonicalJson(result)===canonicalJson(await proposeBoundBlogInstall(action))}catch{return false}}
