import type {Site} from '../builderData'
import type {ResponsiveEvidence} from '../responsiveVerification'
import {validNeoTechnique} from '../neoTechnique'
import type {AccountDepContext,DependencyCompileResult} from './types'
import {createDependencyContext} from './context'
import {buildSiteDna} from './brand'
import {buildAppCore} from './app-core'
import {buildTopLevelPages} from './pages'
import {buildAccountNode} from './account'
import {buildLayoutEvidence} from './layout'
import {buildDojoPlanGroups} from './dojo-plan'
import {finalizeNode,indexDependencyTree} from './tree'

export function buildDependencyMap(rawSite:Site,accountContext?:AccountDepContext,responsiveEvidence?:ResponsiveEvidence|null):DependencyCompileResult {
  const ctx=createDependencyContext(rawSite),{site,pages,localPreview,txt}=ctx
  const siteDnaNode=buildSiteDna(ctx),appCoreNode=buildAppCore(ctx),topLevelPageNodes=buildTopLevelPages(ctx),accountNode=buildAccountNode(accountContext)
  const moduleCount=(site.modules??[]).length
  const {validLayout,matchingEvidence,layoutNode,motionNode,videoNode}=buildLayoutEvidence(ctx,responsiveEvidence)
  const dojoGroups=buildDojoPlanGroups(site,responsiveEvidence,matchingEvidence)
  const root = finalizeNode({
    id: 'site-root',
    label: localPreview ? txt('brand','')||'Local preview' : txt('brand', 'Northline Site'),
    sublabel: `App Core · Account & Auth · ${pages.length} page${pages.length === 1 ? '' : 's'}${moduleCount > 0 ? ` · ${moduleCount} module${moduleCount === 1 ? '' : 's'}` : ''}`,
    kind: 'site',
    issues: [],
    children: [siteDnaNode, appCoreNode, accountNode, ...dojoGroups, ...(localPreview?[...(site.previewVisual?.status==='owner-input'?[finalizeNode({id:'leaf-preview-visual-intent',label:'Requested colors',sublabel:site.previewVisual.requested.join(' · '),kind:'leaf',issues:[{id:'preview-visual-unresolved',severity:'warning',code:'PREVIEW_VISUAL_UNRESOLVED',message:'Requested colors need exact palette review; the provisional preview does not claim to match them.',fixLabel:'Review colors'}],children:[]})]:[]),finalizeNode({id:'leaf-local-preview-qualification',label:'Local preview qualification',sublabel:'Not a qualified website build',kind:'leaf',issues:[{id:'preview-build-unqualified',severity:'error',code:'LOCAL_PREVIEW_UNQUALIFIED',message:validLayout?'Rendered layout checks passed. Owner inputs, approved build, real services and independent release qualification are still required.':'Owner inputs and an independently qualified build are required before release.',fixLabel:'Review requirements'}],children:[]}),...(site.previewGraph??[]).filter(n=>['connection:booking','connection:payments','connection:checkout','connection:subscriptions','connection:sign-in','connection:account','connection:database'].includes(n.id)).map(n=>finalizeNode({id:'leaf-preview-'+n.id.replace(':','-'),label:n.id.slice('connection:'.length),sublabel:'Requested · not connected',kind:'leaf',issues:[{id:n.id+'-unqualified',severity:'error',code:'PREVIEW_CONNECTION_UNQUALIFIED',message:'This requested capability has not been installed or qualified.',fixLabel:'Review requirements'}],children:[]}))]:[]), ...topLevelPageNodes, ...(site.neoTechnique?[finalizeNode({id:'leaf-neo-hero-trace',label:'Original hero trace technique',sublabel:'Verified numeric worker and local rendered composition',kind:'leaf',pageId:site.neoTechnique.pageId,issues:validNeoTechnique(site.neoTechnique)&&pages.some(p=>p.id===site.neoTechnique?.pageId&&p.sections.includes('hero'))?[]:[{id:'neo-trace-invalid',severity:'error',code:'NEO_TECHNIQUE_INVALID',message:'Exact verified original technique or target is unavailable.',fixLabel:'Review technique'}],children:[]})]:[]), ...(motionNode?[motionNode]:[]), ...(videoNode?[videoNode]:[]), layoutNode],
  })

  return indexDependencyTree(root)
}
