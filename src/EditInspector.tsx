import {useInspectorModel,type InspectorPanelContext} from './components/editInspector/useInspectorModel'
import type {EditInspectorProps} from './components/editInspector/types'
export type {SavedElementStyle} from './components/editInspector/types'
import {InspectorHeader} from './components/editInspector/InspectorHeader'
import {TypographyStylePanel} from './components/editInspector/TypographyStylePanel'
import {ContainerStylePanel} from './components/editInspector/ContainerStylePanel'
import {MediaStylePanel} from './components/editInspector/MediaStylePanel'
import {SavedStylePanel} from './components/editInspector/SavedStylePanel'
import {MediaLayoutPanel} from './components/editInspector/MediaLayoutPanel'
import {TextLayoutPanel} from './components/editInspector/TextLayoutPanel'
import {ContainerLayoutPanel} from './components/editInspector/ContainerLayoutPanel'
import {TextContentPanel} from './components/editInspector/TextContentPanel'
import {LinkContentPanel} from './components/editInspector/LinkContentPanel'
import {MediaContentPanel} from './components/editInspector/MediaContentPanel'
import {MotionPanel} from './components/editInspector/MotionPanel'

function panelProps<K extends keyof InspectorPanelContext>(context:InspectorPanelContext,...keys:K[]):Pick<InspectorPanelContext,K>{
  return Object.fromEntries(keys.map(key=>[key,context[key]])) as Pick<InspectorPanelContext,K>
}

/** Both Admin scopes render exactly this inspector; protected source retains the same fieldset and qualified draft gates. */
export function EditInspector(props:EditInspectorProps){
  const model=useInspectorModel(props)
  const context:InspectorPanelContext={...props,...model,savedStyles:props.savedStyles??[]}
  const {sourceEdit}=props
  const {tab,TabControls,draftSourceClass,setDraftSourceClass}=model
  return (
    <div className="mb-2.5 overflow-hidden rounded-2xl bg-white/[0.04]">
        <InspectorHeader {...panelProps(context,
          'availableTabs','canMoveDown','canMoveUp','hasMotion','hasOverrides','onClearSelection','onMove',
          'onReplayAnimation','onResetElement','onResetGeometry','onSelectParent','parentLabel','selected','setTab',
          'site','sourceEdit','tab','typeBadge'
        )}/>
      {/* Tab Body */}
      <div className="space-y-3 p-3 text-[11px]">
        {sourceEdit&&<div className="space-y-1 text-[10px] text-muted"><p className="break-all">{sourceEdit.path}</p>{sourceEdit.selector&&<div className="flex flex-wrap items-center gap-1"><code className="min-w-0 flex-1 break-all">{sourceEdit.selector}</code>{sourceEdit.onDraft&&<button type="button" disabled={sourceEdit.disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>sourceEdit.onDraft?.('Inspect selected element: '+sourceEdit.selector)} className="rounded border border-line px-2 py-1 disabled:opacity-40">Use in chat</button>}</div>}<p role="note">{tab==='content'&&sourceEdit.text?'Static text can be prepared as an unpublished source candidate.':tab==='style'&&sourceEdit.classValue?'Only the exact static class recipe below is qualified; other style controls are read-only.':'These controls are not yet qualified for this protected source leaf. No draft or published source changes.'}</p></div>}
        {sourceEdit&&tab==='style'&&sourceEdit.classValue&&<div className="space-y-1.5"><label className="block text-muted">Source CSS classes<input aria-label="Source CSS classes" value={draftSourceClass} onChange={e=>setDraftSourceClass(e.target.value)} disabled={sourceEdit.disabled} className="mt-1 w-full rounded-lg border border-line bg-shell px-2 py-1.5 text-white"/></label><button type="button" disabled={!sourceEdit.canPrepare(draftSourceClass)} onMouseDown={e=>e.preventDefault()} onClick={()=>sourceEdit.onPrepareClass(draftSourceClass)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Prepare change with Dojo</button></div>}
        <TabControls {...(sourceEdit?{disabled:sourceEdit.disabled||tab!=='content'||!sourceEdit.text,className:'min-w-0 space-y-3'}:{})}>


        <TypographyStylePanel {...panelProps(context,
          'colorTimerRef','draftColor','draftSize','draftTracking','isPlainText','onCommitStyle','onPreviewStyle',
          'selected','setDraftColor','setDraftSize','setDraftTracking','site','sourceEdit','styleState',
          'tab'
        )}/>
        <ContainerStylePanel {...panelProps(context,
          'bgTimerRef','colorTimerRef','draftBg','draftColor','draftRadius','draftSize','generatedHeroAuto',
          'isButton','isContainer','onCommitStyle','onPreviewStyle','selected','setDraftBg','setDraftColor',
          'setDraftRadius','setDraftSize','site','sourceEdit','styleState','tab'
        )}/>
        <MediaStylePanel {...panelProps(context,
          'draftOpacity','draftRadius','isMedia','onCommitStyle','onPreviewStyle','selected','setDraftOpacity',
          'setDraftRadius','styleState','tab'
        )}/>
        <SavedStylePanel {...panelProps(context,
          'onApplySavedStyle','onDeleteSavedStyle','onPreviewStyle','onRemixAB','onSaveCurrentStyle','savedStyles','selected',
          'styleState','tab'
        )}/>
        <MediaLayoutPanel {...panelProps(context,
          'isMedia','onCommitStyle','onPreviewStyle','selected','styleState','tab'
        )}/>
        <TextLayoutPanel {...panelProps(context,
          'draftLineHeight','draftSize','isPlainText','onCommitStyle','onPreviewStyle','selected','setDraftLineHeight',
          'setDraftSize','styleState','tab'
        )}/>
        <ContainerLayoutPanel {...panelProps(context,
          'draftSize','hasAbout','isButton','isContainer','isSection','onAddCard','onAddFaq',
          'onAddPlan','onAddTestimonial','onCommitStyle','onDeleteCard','onDeleteFaq','onDeletePlan','onDeleteTestimonial',
          'onDuplicateCard','onDuplicateFaq','onDuplicatePlan','onDuplicateTestimonial','onPreviewStyle','onToggleAbout','selected',
          'selectedGridCols','setDraftSize','site','styleState','tab'
        )}/>
        <TextContentPanel {...panelProps(context,
          'draftText','isButton','isPlainText','onCommitText','onPreviewText','selected','setDraftText',
          'sourceEdit','tab','textTimerRef'
        )}/>
        <LinkContentPanel {...panelProps(context,
          'activeLinkOverride','defaultLinkFor','draftUrl','effectiveLink','isLink','linkMode','onCommitLink',
          'onNavigatePage','parseLinkMode','parsePageTarget','selected','setDraftUrl','setLinkMode','site',
          'sitePages','tab'
        )}/>
        <MediaContentPanel {...panelProps(context,
          'imageUrls','isMedia','mediaTargetId','onCommitStyle','onMediaFile','onMediaUrl','onPreviewAnimation',
          'onRequestImageEdit','onRequestImagePair','requestedMediaTab','requestedTab','requestedTabToken','selected','site',
          'sourceEdit','tab'
        )}/>
        <MotionPanel {...panelProps(context,
          'animState','draftShaderIntensity','motionScope','onPreviewAnimation','selected','setDraftShaderIntensity','site',
          'tab','updateAnim'
        )}/>
        </TabControls>
      </div>
    </div>
  )
}
