import {PreviewContextMenu,type ContextMenuTab,type ContextMenuMediaTab} from '../PreviewContextMenu'
import {defaultPricing,defaultTestimonials,defaultFaq,type Site,type SelectedElement} from '../builderData'
import {planGraphPair,type GraphPairDecision} from '../dojoGraphPair'
import {buildDependencyMap} from '../dependencyMap'
import {buildElementGraph} from '../elementGraph'
import {resolvePreviewDependency} from '../todoContext'
import {safeDeleteTarget,hiddenOnPage,canHideElement} from '../elementVisibility'

type Props={
 contextMenu:{x:number;y:number;elementId:string}|null
 selected:SelectedElement|null
 site:Site
 pageId:string
 parentLabel:string|null
 hasSelectedOverrides:boolean
 moveMeta:{canMoveUp:boolean;canMoveDown:boolean}
 hoverPreviewSite:Site|null
 selectionGraph:ReturnType<typeof buildElementGraph>|null
 busy:boolean
 onClose:()=>void
 onOpenTab:(tab:ContextMenuTab,mediaTab?:ContextMenuMediaTab)=>void
 onViewDependency:(expectedId:string)=>void
 onAskAiPair:()=>void
 setDraftElementVisibility:(id:string,hidden:boolean)=>void
 duplicateJourneyCard:(id:string)=>void
 duplicatePricingPlan:(id:string)=>void
 duplicateTestimonial:(id:string)=>void
 duplicateFaqItem:(id:string)=>void
 moveSelectedElement:(delta:-1|1)=>void
 selectParentElement:()=>void
 resetElementOverrides:(id:string)=>void
 resetElementGeometry:(id:string)=>void
 deleteContextElement:(id:string)=>void
}

/** Exact selected-element menu. Mutable operations and stale-revision guards stay at the owner boundary. */
export function WorkspaceSelectionMenu({contextMenu,selected,site,pageId,parentLabel,hasSelectedOverrides,moveMeta,hoverPreviewSite,selectionGraph,busy,onClose,onOpenTab,onViewDependency,onAskAiPair,setDraftElementVisibility,duplicateJourneyCard,duplicatePricingPlan,duplicateTestimonial,duplicateFaqItem,moveSelectedElement,selectParentElement,resetElementOverrides,resetElementGeometry,deleteContextElement}:Props){
  if(!contextMenu||!selected||contextMenu.elementId!==selected.id)return null
      const cardMatch = site.journeys.find(t => `card-${t.id}` === selected.id)
      const plans = site.pricing ?? defaultPricing
      const planMatch = plans.find(p => `plan-${p.id}` === selected.id)
      const quotes = site.testimonials ?? defaultTestimonials
      const quoteMatch = quotes.find(t => `testimonial-${t.id}` === selected.id)
      const faqs = site.faq ?? defaultFaq
      const faqMatch = faqs.find(f => `faq-item-${f.id}` === selected.id)
      const canDup = Boolean(cardMatch || planMatch || quoteMatch || faqMatch)
      const deleteTarget = safeDeleteTarget(site,pageId,selected.id)
      const canDel = Boolean(deleteTarget)
      const hidden = hiddenOnPage(site,pageId).includes(selected.id)
      const canHide = canHideElement(site,pageId,selected.id)
      const selStyle = site.styles[selected.id]
      const hasGeom = Boolean(selStyle?.width || selStyle?.height || selStyle?.transform)
      const selectedDependency=(()=>{try{return hoverPreviewSite?null:resolvePreviewDependency(buildDependencyMap(site),selectionGraph??buildElementGraph(site),selected,pageId)}catch{return null}})()
      let pairDecision:GraphPairDecision;try{pairDecision=planGraphPair(site,[selected],selectionGraph??buildElementGraph(site))}catch{pairDecision={reason:'The exact renderer graph for '+selected.id+' could not be read.'}}
      return (
        <PreviewContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          selected={selected}
          parentLabel={parentLabel}
          hasOverrides={hasSelectedOverrides}
          hasGeometryOverrides={hasGeom}
          canMoveUp={moveMeta.canMoveUp}
          canMoveDown={moveMeta.canMoveDown}
          canDuplicate={canDup}
          canDelete={canDel}
          deleteLabel="Delete"
          deleteDetail={deleteTarget?.kind === 'record' ? 'Remove this page-owned item and its own saved overrides. Other items remain intact. Undo restores the previous revision.' : 'Remove this section from this page. Its reusable content records are retained. Undo restores the previous revision.'}
          canHide={canHide}
          hidden={hidden}
          onVisibility={() => setDraftElementVisibility(selected.id,!hidden)}
          onClose={() => onClose()}
          onOpenTab={onOpenTab}
          aiPairAvailable={Boolean(pairDecision.plan&&!busy)}
          aiPairReason={pairDecision.reason??(busy?'Wait for the current Dojo task to complete.':undefined)}
          onViewDependency={selectedDependency?()=>onViewDependency(selectedDependency.id):undefined}
          onAskAiPair={onAskAiPair}
          onDuplicate={
            cardMatch
              ? () => duplicateJourneyCard(cardMatch.id)
              : planMatch
                ? () => duplicatePricingPlan(planMatch.id)
                : quoteMatch
                  ? () => duplicateTestimonial(quoteMatch.id)
                  : faqMatch
                    ? () => duplicateFaqItem(faqMatch.id)
                    : undefined
          }
          onMove={moveSelectedElement}
          onSelectParent={selectParentElement}
          onReset={() => resetElementOverrides(selected.id)}
          onResetGeometry={() => resetElementGeometry(selected.id)}
          onDelete={() => deleteContextElement(selected.id)}
        />
      )

}
