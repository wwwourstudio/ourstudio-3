import {useEffect,useMemo,useRef,useState} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {StudioHome} from './StudioHome'
import {ProjectPreviewCanvas} from './ProjectPreviewCanvas'
import {editScript,type SelectedElement} from '../builderData'
import {PreviewContextMenu,type ContextMenuTab} from '../PreviewContextMenu'
import {deriveRenderedProjectGraph,type SourceProjectElement} from '../sourceProjectGraph'
import type {DepNode} from '../dependencyMap'
import type {BrowserSourceStatus} from './BrowserSystemSource'
const noop=()=>{}
/** A source artifact is rendered through exactly the same document/canvas
 * selection bridge as other projects. No second live React app is mounted. */
function actualCompiledCss(){
 const rules:string[]=[]
 for(const sheet of Array.from(document.styleSheets)){
  try{if(sheet.href&&new URL(sheet.href,location.href).origin!==location.origin)continue
   for(const r of Array.from(sheet.cssRules))if(r.type!==CSSRule.IMPORT_RULE)rules.push(r.cssText)
  }catch{/* Unreadable external stylesheet is not imported into a private preview. */}
 }
 return rules.join('\n').replace(/<\/style/gi,'<\\/style')
}
export function compileSourceProjectDocument(editing:boolean,selected:string,candidate?:BrowserSourceStatus['candidate'],faultId?:string,embeddedBrandFont?:string){
 const html=renderToStaticMarkup(<StudioHome readOnlyPreview projects={[]} authUser={null} onStart={noop} onOpenProject={noop} onRenameProject={async()=>{}} onCreateNew={noop} onOpenAccount={noop} onSignOut={noop}/>)
 // React event handlers are not serialized. Inert is removed only inside
 // the sandbox so the existing selection overlay can inspect actual nodes.
 const parsed=new DOMParser().parseFromString(html,'text/html')
 const root=parsed.querySelector('[data-system-home-preview]');root?.removeAttribute('inert');root?.removeAttribute('aria-hidden')
 // Owner-only reversible fault: remove one actual DOM leaf from this project
 // canvas. The ordinary rendered graph detects the absent element; no published
 // site, source bytes, account or customer project changes.
 const baseline=deriveRenderedProjectGraph(parsed)
 const fault=faultId?baseline.elements.find(n=>n.id===faultId&&!n.children?.length):undefined
 if(fault)parsed.querySelector('[data-el="'+fault.id+'"]')?.remove()
 const graph=fault?deriveRenderedProjectGraph(parsed,undefined,fault):baseline;let candidateShown=false
 if(candidate&&/^[a-f0-9]{40}$/.test(candidate.revision)&&/^[a-f0-9]{64}$/.test(candidate.candidateSha256)){
  const r=candidate.request,matches=graph.elements.filter(n=>(n.path===r.path||n.path==='Source binding not yet mapped')&&(r.kind==='className'?n.classValue:n.textValue)===r.before)
  const node=matches.length===1?parsed.querySelector('[data-el="'+matches[0].id+'"]'):null
  if(node&&r.kind==='className'&&node.getAttribute('class')===r.before){node.setAttribute('class',r.after);candidateShown=true}
  else if(node&&!r.kind&&node.childElementCount===0&&node.textContent===r.before){node.textContent=r.after;candidateShown=true}
 }
 const markup=parsed.body.innerHTML
 // Reuse actual published OFL font bytes; keep the sandbox font-src data-only.
 const fontCss=embeddedBrandFont&&/^data:font\/ttf;base64,[A-Za-z0-9+/=]+$/.test(embeddedBrandFont)?'@font-face{font-family:Kodchasan;src:url('+embeddedBrandFont+') format("truetype");font-style:normal;font-weight:700;font-display:swap}':''

 const htmlDocument=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; connect-src 'none'"><style>${actualCompiledCss()}${fontCss}html,body{margin:0;height:100%;min-height:100%;background:#101012}.os-home-layout{max-width:min(700px,100%)}[data-system-home-preview]{min-height:100%!important;background-image:radial-gradient(circle at center,rgba(110,110,110,.3) 0 1px,transparent 1.3px);background-size:22px 22px}</style></head><body data-el="body">${markup}<script>document.addEventListener('submit',e=>e.preventDefault(),true);document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true);</script>${editScript(selected?[selected]:[],editing)}</body></html>`
 return {html:htmlDocument,graph,candidateShown}
}
export function SourceProjectCanvas({device,editing,selected,onSelect,onGraph,candidate,onReviewCandidate,faultId,onGraphLeaf,onEditLeaf,onNotice,onContinueHome,onOpenHome}:{device:'desktop'|'tablet'|'mobile';editing:boolean;selected:string;onSelect:(id:string,selection?:SelectedElement)=>void;onGraph?:(graph:{root:DepNode;elements:SourceProjectElement[];missingBindings:string[]})=>void;candidate?:BrowserSourceStatus['candidate'];onReviewCandidate?:()=>void;faultId?:string;onGraphLeaf?:(id:string)=>void;onEditLeaf?:(id:string,tab:ContextMenuTab)=>void;onNotice?:(message:string)=>void;onContinueHome?:(prompt:string,attachment?:File)=>void;onOpenHome?:()=>void}){
 const frame=useRef<HTMLIFrameElement>(null)
 const [homeDraft,setHomeDraft]=useState<{prompt:string;attachment?:File}|null>(null),[previewNotice,setPreviewNotice]=useState(''),[accountHandoff,setAccountHandoff]=useState(false)
 const [brandFont,setBrandFont]=useState<string|undefined>()
 useEffect(()=>{const c=new AbortController();void (async()=>{try{const response=await fetch('/fonts/kodchasan-700-latin.ttf',{credentials:'omit',cache:'force-cache',signal:c.signal,redirect:'error'});if(!response.ok)return;const bytes=new Uint8Array(await response.arrayBuffer());if(c.signal.aborted||!bytes.length||bytes.length>500000)return;let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);setBrandFont('data:font/ttf;base64,'+btoa(binary))}catch{/* Font load failure leaves the source preview usable. */}})();return()=>c.abort()},[])

 const [menu,setMenu]=useState<{x:number;y:number;element:SelectedElement}|null>(null)
 const artifact=useMemo(()=>compileSourceProjectDocument(false,'',candidate,faultId,brandFont),[candidate,faultId,brandFont])
 useEffect(()=>{onGraph?.(artifact.graph)},[artifact])
 useEffect(()=>{const listener=(event:MessageEvent)=>{
  if(event.source!==frame.current?.contentWindow||!editing||typeof event.data!=='object'||!event.data)return
  const d=event.data
  if(d.type==='os-select'&&typeof d.id==='string'){const node=artifact.graph.elements.find(e=>e.id===d.id);if(node){setMenu(null);onSelect(node.id,{id:node.id,label:node.label,tag:node.previewTag??'div',kind:d.kind==='media'||d.kind==='container'?d.kind:'text',text:node.textValue??'',color:typeof d.color==='string'?d.color.slice(0,100):'',backgroundColor:typeof d.backgroundColor==='string'?d.backgroundColor.slice(0,100):''})}}
  else if(d.type==='os-deselect'){setMenu(null);onSelect('')}
  else if(d.type==='os-context-menu'&&d.element&&typeof d.element.id==='string'){
   const node=artifact.graph.elements.find(e=>e.id===d.element.id),rect=frame.current?.getBoundingClientRect()
   if(!node||!rect||!Number.isFinite(d.clientX)||!Number.isFinite(d.clientY))return
   const raw=d.element,element:SelectedElement={id:node.id,label:node.label,tag:String(raw.tag||'div'),kind:raw.kind==='media'||raw.kind==='container'?raw.kind:'text',text:String(raw.text||''),color:String(raw.color||''),backgroundColor:String(raw.backgroundColor||'')}
   onSelect(node.id,element);setMenu({x:rect.left+d.clientX,y:rect.top+d.clientY,element})
  }else if(d.type==='os-update-text'&&typeof d.id==='string'&&artifact.graph.elements.some(e=>e.id===d.id)){
   onEditLeaf?.(d.id,'content');onNotice?.('Edit the source leaf value and submit it to Dojo; preview-only changes are not saved.')
  }else if(d.type==='os-update-geometry'&&typeof d.id==='string'&&artifact.graph.elements.some(e=>e.id===d.id)){
   onEditLeaf?.(d.id,'layout');onNotice?.('Geometry must be committed through the source graph. Preview geometry is not saved.')
  }
 };window.addEventListener('message',listener);return()=>window.removeEventListener('message',listener)},[editing,onSelect,artifact,onEditLeaf,onNotice])
 useEffect(()=>{if(!editing)setMenu(null)},[editing])

 const sync=()=>{const win=frame.current?.contentWindow;win?.postMessage({type:'os-set-edit-mode',enabled:editing},'*');win?.postMessage({type:'os-set-selected',ids:selected?[selected]:[]},'*')}
 useEffect(sync,[editing,selected])
 // Only the trusted, already-shipped Home React component is interactive.
 // Proposed source and edit/fault projections stay in the original opaque sandbox.
 const interactive=!editing&&!faultId&&!artifact.candidateShown
 const localAccountNotice=()=>{setPreviewNotice('Account and provider changes are unavailable in the source preview. Continue to actual Home to manage your account.');setAccountHandoff(true)}
 const feedback=<div className="w-full space-y-2 text-xs text-muted">{previewNotice&&<p role="status">{previewNotice}</p>}{accountHandoff&&onOpenHome&&<button type="button" onClick={onOpenHome} className="rounded-lg border border-line px-3 py-2 text-white">Open actual Home</button>}{homeDraft&&<section aria-label="Local preview draft" className="space-y-2 rounded-lg border border-line bg-panel p-3"><p className="font-medium text-white">Draft ready for review</p><p className="break-words whitespace-pre-wrap">{homeDraft.prompt}</p>{homeDraft.attachment&&<p>Local attachment: {homeDraft.attachment.name}</p>}<div className="flex flex-wrap gap-2">{onContinueHome&&<button type="button" className="rounded-lg bg-white px-3 py-2 text-black" onClick={()=>onContinueHome(homeDraft.prompt,homeDraft.attachment)}>Continue in Home</button>}<button type="button" className="rounded-lg border border-line px-3 py-2" onClick={()=>{setHomeDraft(null);setPreviewNotice('Local preview draft discarded.')}}>Discard draft</button></div><p className="text-[11px]">No build or account action here. Continue opens the real Home composer with this draft for your next explicit Send.</p></section>}</div>
 const trustedHome=<StudioHome interactivePreview routeScene={interactive?'settled':'loading'} projects={[]} authUser={null} onStart={(prompt,attachment)=>{setHomeDraft({prompt,attachment});setPreviewNotice('Prepared locally. No project or source changed.')}} onOpenProject={localAccountNotice} onRenameProject={async()=>{throw Error('Project renaming is not available in a source preview.')}} onCreateNew={()=>{setHomeDraft(null);setPreviewNotice('New local preview draft. No project created.')}} onOpenAccount={localAccountNotice} onSignOut={localAccountNotice} previewFeedback={feedback}/>
 const parent=menu?artifact.graph.elements.find(e=>e.children?.some(c=>c.id===menu.element.id)):undefined
 return <ProjectPreviewCanvas frameRef={frame} revision={(candidate?.candidateSha256??"source")+(faultId??"") } title="OurStudio website preview" srcDoc={artifact.html} device={device} editing={editing} onLoad={sync} localOnly interactiveContent={trustedHome} showInteractive={interactive}>{faultId&&<div role="status" className="absolute left-2 top-2 z-20 rounded-lg border border-red-500/50 bg-shell/95 px-3 py-2 text-xs text-red-200">Owner stress mode · {artifact.graph.missingBindings.includes(faultId)?"Actual rendered leaf missing":"Fault not observed"}</div>}{artifact.candidateShown&&<div role="status" className="absolute right-2 top-2 z-20 rounded-lg border border-line bg-shell/95 px-3 py-2 text-xs text-white">Unpublished candidate · visual projection (source only) <button type="button" onClick={onReviewCandidate} className="ml-1 rounded border border-line px-2 py-1">Review</button></div>}{menu&&editing&&<PreviewContextMenu x={menu.x} y={menu.y} selected={menu.element} parentLabel={parent?.label??null} hasOverrides={false} canMoveUp={false} canMoveDown={false} canDuplicate={false} canDelete={false} canHide={false} hidden={false} aiPairAvailable={false} aiPairReason="Source A/B generation is not yet qualified." onClose={()=>setMenu(null)} onOpenTab={tab=>onEditLeaf?.(menu.element.id,tab)} onViewDependency={()=>onGraphLeaf?.(menu.element.id)} onAskAiPair={noop} onMove={noop} onSelectParent={()=>{if(parent)onSelect(parent.id)}} onReset={noop} deleteReason="Source deletion requires Dojo to plan and compile the graph." hideReason="Source visibility must be committed through the graph."/>}</ProjectPreviewCanvas>
}
