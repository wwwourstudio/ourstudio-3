import {EditInspector} from '../EditInspector'
import {sourceProjectSelectionRequest,type SourceProjectElement} from '../sourceProjectGraph'
import type {ContextMenuTab} from '../PreviewContextMenu'
import type {SelectedElement,Site} from '../builderData'
const noop=()=>{}
/** Protected source adapter of the ordinary Admin inspector. The graph-backed
 * static literal recipe is the only enabled commit. Other shared controls are
 * visible but explicitly unavailable, never redirected to a customer draft. */
export function SourceProjectSelection({element,visual,site,tab,open,onToggle,disabled,onClear,onPrompt,onDraft}:{element:SourceProjectElement;visual?:SelectedElement|null;site:Site;tab:ContextMenuTab;open:boolean;onToggle:(open:boolean)=>void;disabled:boolean;onClear?:()=>void;onPrompt:(prompt:string)=>void;onDraft?:(prompt:string)=>void}){
 const tag=element.previewTag??(element.kind==='className'?'div':'span')
 const selected:SelectedElement=visual?.id===element.id?{...visual,kind:['div','main','section','form','header','footer','nav'].includes(tag)?'container':visual.kind,text:element.textValue??visual.text}:{
  id:element.id,label:element.label,tag,kind:['img','video'].includes(tag)?'media':['div','main','section','form','header','footer','nav'].includes(tag)?'container':'text',text:element.textValue??'',color:'',backgroundColor:''
 }
 const text=element.kind!=='className'&&element.value&&sourceProjectSelectionRequest(element,element.value==='Preview'?'Edit':'Preview')?element.value:undefined
 const classValue=element.kind==='className'&&element.value&&sourceProjectSelectionRequest(element,element.value==='p-1'?'p-2':'p-1')?element.value:undefined
 const prepare=(value:string)=>{const r=sourceProjectSelectionRequest(element,value);if(!disabled&&r)onPrompt('Change the '+(r.kind??'label')+' "'+r.before+'" to "'+r.after+'" in '+r.path)}
 const selector=/^[a-z0-9_-]+$/i.test(element.id)?'[data-el="'+element.id+'"]':undefined
 return <>{!open&&<div aria-label="Selected project element" className="mb-2 flex min-w-0 items-center gap-1 rounded-lg border border-line px-2 py-1 text-xs"><span className="min-w-0 flex-1 truncate" title={element.label}>{element.label}</span><button type="button" disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>onToggle(true)} className="rounded px-2 py-1 text-white">Edit</button>{selector&&onDraft&&<button type="button" disabled={disabled} onMouseDown={e=>e.preventDefault()} onClick={()=>onDraft('Inspect selected element: '+selector)} className="rounded px-2 py-1 text-muted">Ask Dojo</button>}<button type="button" aria-label="Clear selected element" onMouseDown={e=>e.preventDefault()} onClick={onClear} className="rounded px-2 py-1 text-muted">×</button></div>}<div hidden={!open} inert={!open}><EditInspector key={element.id} selected={selected} site={site} imageUrls={[]} parentLabel={null} hasOverrides={false} canMoveUp={false} canMoveDown={false} onSelectParent={noop} onMove={noop} onClearSelection={()=>onToggle(false)} onResetElement={noop} onPreviewStyle={noop} onCommitStyle={noop} onPreviewAnimation={noop} onReplayAnimation={noop} onPreviewText={noop} onCommitText={(_id,value)=>prepare(value)} onMediaFile={noop} onMediaUrl={noop} onToggleAbout={noop} requestedTab={tab} sourceEdit={{text,classValue,selector,path:element.path,disabled,onDraft,onPrepareClass:prepare,canPrepare:value=>!disabled&&Boolean(sourceProjectSelectionRequest(element,value))}}/></div></>
}
