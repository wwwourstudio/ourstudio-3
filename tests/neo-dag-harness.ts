import {original,normalizeSite} from '../src/builderData'
import {bindSiteNeoDagScope,runSiteNeoDependencyDag,planSiteNeoDag,type SiteNeoPlan} from '../src/siteNeoDependencyDag'
import {decomposeNeoDagFailure,neoIdForNode} from '../src/neoDependencyDag'
const fixture=async()=>{
 const site=normalizeSite(structuredClone(original));site.styles['hero-title']={fontSize:'999px'};site.styles['hero-subtitle']={fontSize:'999px'};site.footerSocialLinks=[{platform:'instagram',url:''}]
 const options={projectId:'proj-neo-dag-fixture',revision:2,owner:null,isCurrent:()=>true,concurrency:3},scope=await bindSiteNeoDagScope(site,options.projectId,options.revision,options.owner)
 const first='leaf-home-hero-title',second='leaf-home-hero-subtitle',healthy='leaf-footer-brand',missing='leaf-footer-social-instagram',parent='site-root'
 const tree=(third:string,recipe:string):SiteNeoPlan=>({scope,nodes:[{id:parent,deps:[first,second,third],recipe:'site-note-merge',input:{dependencyId:parent}},{id:first,deps:[],recipe:'site-style-repair',input:{dependencyId:first}},{id:second,deps:[],recipe:'site-style-repair',input:{dependencyId:second}},{id:third,deps:[],recipe,input:{dependencyId:third}}]})
 const plan=tree(healthy,'site-node-check'),firstRun=await runSiteNeoDependencyDag(site,plan,options)
 const blockedPlan=tree(missing,'site-requirement-check'),blocked=await runSiteNeoDependencyDag(site,blockedPlan,options)
 const refined=await decomposeNeoDagFailure(blockedPlan,blocked.report,missing,[{id:missing+'/inspect',deps:[],recipe:'site-node-check',input:{dependencyId:missing}}])
 const retried=await runSiteNeoDependencyDag(site,refined,{...options,previous:blocked.report})
 const wrongOwner=await bindSiteNeoDagScope(site,options.projectId,options.revision,'other-owner')
 const isolated=await neoIdForNode(wrongOwner,first)!==await neoIdForNode(scope,first)
 const selectedPlan=planSiteNeoDag(site,scope,{mode:'repair',nodeIds:[first,second]})
 const selectedRun=await runSiteNeoDependencyDag(site,selectedPlan,{...options,previous:firstRun.report})
 return {firstRun,blocked,retried,selectedRun,selectedPlan,isolated,originalSite:site,ids:{first,second,healthy,missing,parent}}
}
;(window as unknown as {runNeoDagFixture:typeof fixture}).runNeoDagFixture=fixture

import {composeInitialPreviewPair} from '../src/initialPreviewGraph'
const requestedPageFixture=async()=>{
 const site=composeInitialPreviewPair('Build a photography studio called Lumen & Form with Gallery, Services, Portfolio, About page and Contact.',false,false)!.a.site
 const options={projectId:'proj-requested-page-fixture',revision:0,owner:null,isCurrent:()=>true,concurrency:3}
 const scope=await bindSiteNeoDagScope(site,options.projectId,options.revision,options.owner)
 const nodeIds=['leaf-dojo-feature--portfolio--page--portfolio','leaf-dojo-feature--services--page--services']
 const plan=planSiteNeoDag(site,scope,{mode:'repair',nodeIds})
 return {nodeIds,plan,result:await runSiteNeoDependencyDag(site,plan,options)}
}
;(window as unknown as {runRequestedPageFixture:typeof requestedPageFixture}).runRequestedPageFixture=requestedPageFixture

const gpuContrastFixture=async()=>{const site=normalizeSite(structuredClone(original));site.styles['hero-title']={fontSize:'40px',color:'#202020',backgroundColor:'#202020'};const options={projectId:'proj-gpu-contrast-fixture',revision:0,owner:null,isCurrent:()=>true};const scope=await bindSiteNeoDagScope(site,options.projectId,options.revision,options.owner),id='leaf-home-hero-title',plan=planSiteNeoDag(site,scope,{mode:'repair',nodeIds:[id]});return {id,plan,result:await runSiteNeoDependencyDag(site,plan,options),original:site}};
;(window as unknown as {runGpuContrastFixture:typeof gpuContrastFixture}).runGpuContrastFixture=gpuContrastFixture
