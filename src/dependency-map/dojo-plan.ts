import {generalPlanForSiteWithResponsiveEvidence} from '../generalDojoSiteEvidence'
import {requestedPageRole,hasRequestedPage} from '../requestedPreviewPages'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from '../responsiveVerification'
import {finalizeNode} from './tree'
import type {DepNode} from './types'
import type {Site} from '../builderData'

export function buildDojoPlanGroups(site:Site,responsiveEvidence?:ResponsiveEvidence|null,matchingEvidence?:ResponsiveEvidence|null):DepNode[] {
  // Functional dependencies are not visual templates or proof of an endpoint.
  const dojoGroups:DepNode[]=[]
  if(site.dojoIntent) {
    try {
      const plan=generalPlanForSiteWithResponsiveEvidence(site,responsiveEvidence)!
      const requirementId = (id: string) => 'leaf-dojo-' + id.replaceAll(':','--')
      // Start with the release checks, then link to the actual feature branches
      // on this revision. Following a link never changes qualification.
      const leaf=(n:typeof plan.nodes[number])=>{const missingPage=n.kind==='page'&&requestedPageRole(n.id)&&site.dojoIntent!.requested.includes(n.id.split(':')[1])&&!hasRequestedPage(site,n.id);return finalizeNode({
        requirementIds: n.id==='responsive'?[...n.dependsOn.map(requirementId),RESPONSIVE_LEAF_ID]:[...new Set(n.dependsOn.map(requirementId))],
        id:requirementId(n.id),label:n.id==='dashboard'?'Dashboard entry page':n.id==='release'?'Release qualification':n.id==='brand'&&site.previewArt?'Brand and art direction':n.label,
        sublabel:n.id==='responsive'&&n.state==='verified'?`${matchingEvidence?.screens.length} exact current browser checks passed`:n.kind==='page'&&n.state==='verified'?'Rendered route checked at all required widths':n.id==='brand'&&site.previewArt?[site.previewArt.typeface,site.previewArt.scale,site.previewArt.rhythm,site.previewArt.alignment,site.previewArt.source].join(' · '):n.dependsOn.length?'Requires: '+n.dependsOn.map(id=>plan.nodes.find(x=>x.id===id)?.label??id).join(' · '):'Project requirement',
        kind:'leaf',children:[],issues:n.state==='verified'?[]:[{id:'dojo-'+n.id,severity:n.kind==='release'||missingPage?'error':'warning',
          code:missingPage?'DOJO_PAGE_MISSING':n.state==='owner-input'?'DOJO_OWNER_INPUT':n.state==='declared'?'DOJO_DECLARED':n.kind==='release'?'DOJO_RELEASE_BLOCKED':'DOJO_UNQUALIFIED',
          message:missingPage?'The explicitly requested '+requestedPageRole(n.id)!.name+' route is not present. Its static layout can be added; owner content and browser checks remain separate.':n.state==='owner-input'?'Owner confirmation is needed; no facts are assumed.':n.state==='declared'?'Declared requirement; implementation has not been verified.':n.kind==='release'?'This is a layout preview. Publishing requires working features, verified services, layout checks and owner approval.':'Planned or installed requirement; not independently qualified.',fixLabel:missingPage?'Add requested page layout':'Review requirement'}]})}
      const dashboard=plan.nodes.filter(n=>n.id==='owner-auth'||n.id==='owner-data'||n.id==='dashboard'||plan.dashboardControls.includes(n.id))
      const decisionIds=new Set<string>()
      const featureParents=plan.capabilities.map(id=>{
        const feature=finalizeNode({id:'group-dojo-feature-'+id,label:plan.nodes.find(n=>n.id==='feature:'+id)!.label,sublabel:'Functional page, data and endpoint requirements',kind:'group',issues:[],children:plan.nodes.filter(n=>n.id==='feature:'+id||n.id.startsWith('feature:'+id+':')).map(leaf)})
        const decision=plan.nodes.find(n=>['intent:include:','intent:exclude:','intent:ask:','intent:required:'].some(prefix=>n.id===prefix+id))!
        decisionIds.add(decision.id)
        const d=leaf(decision)
        return finalizeNode({id:d.id,label:d.label,sublabel:'Direct decision parent · feature branches beneath',kind:'group',issues:d.issues,children:[feature]})
      })
      const pendingParents=plan.nodes.filter(n=>n.id.startsWith('pending:')).map(n=>{
        const decision=plan.nodes.find(d=>d.id===n.dependsOn[0])!;decisionIds.add(decision.id)
        const d=leaf(decision)
        return finalizeNode({id:d.id,label:d.label,sublabel:'Answer this question before activating the child',kind:'group',issues:d.issues,children:[leaf(n)]})
      })
      dojoGroups.push(finalizeNode({id:'group-general-dojo',label:'Dojo application plan',sublabel:'Functional dependencies · independent of visual design',kind:'group',issues:[],children:[
        ...plan.nodes.filter(n=>!dashboard.includes(n)&&!n.id.startsWith('feature:')&&!n.id.startsWith('pending:')&&!decisionIds.has(n.id)).map(leaf),
        ...featureParents,...pendingParents,
        finalizeNode({id:'group-owner-dashboard',label:'Owner dashboard',sublabel:'Private sign-in · content · stats · capability controls',kind:'group',issues:[],children:dashboard.map(leaf)})
      ]}))
    }catch{
      dojoGroups.push(finalizeNode({id:'leaf-dojo-invalid',label:'Dojo plan',sublabel:'Invalid or unsupported requirements',kind:'leaf',issues:[{id:'dojo-invalid',severity:'error',code:'DOJO_UNQUALIFIED',message:'The saved functional graph could not be validated.',fixLabel:'Review requirements'}],children:[]}))
    }
  }
  return dojoGroups
}
