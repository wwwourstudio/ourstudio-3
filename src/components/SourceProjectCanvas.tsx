import {useEffect,useMemo,useRef} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {StudioHome} from './StudioHome'
import {ProjectPreviewCanvas} from './ProjectPreviewCanvas'
import {editScript} from '../builderData'
import {deriveRenderedProjectGraph,flattenSourceProjectElements,type SourceProjectElement} from '../sourceProjectGraph'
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
export function compileSourceProjectDocument(editing:boolean,selected:string,candidate?:BrowserSourceStatus['candidate'],faultId?:string){
 const html=renderToStaticMarkup(<StudioHome readOnlyPreview projects={[]} authUser={null} onStart={noop} onOpenProject={noop} onRenameProject={async()=>{}} onCreateNew={noop} onOpenAccount={noop} onSignOut={noop}/>)
 // React event handlers are not serialized. Inert is removed only inside
 // the sandbox so the existing selection overlay can inspect actual nodes.
 const parsed=new DOMParser().parseFromString(html,'text/html')
 const root=parsed.querySelector('[data-system-home-preview]');root?.removeAttribute('inert');root?.removeAttribute('aria-hidden')
 // Owner-only reversible fault: remove one actual DOM leaf from this project
 // canvas. The ordinary rendered graph detects the absent element; no published
 // site, source bytes, account or customer project changes.
 if(faultId&&flattenSourceProjectElements().some(n=>n.id===faultId&&n.value&&!n.children?.length))parsed.querySelector('[data-el="'+faultId+'"]')?.remove()
 const graph=deriveRenderedProjectGraph(parsed);let candidateShown=false
 if(candidate&&/^[a-f0-9]{40}$/.test(candidate.revision)&&/^[a-f0-9]{64}$/.test(candidate.candidateSha256)){
  const r=candidate.request,matches=graph.elements.filter(n=>n.path===r.path&&n.value===r.before&&n.kind===r.kind)
  const node=matches.length===1?parsed.querySelector('[data-el="'+matches[0].id+'"]'):null
  if(node&&r.kind==='className'&&node.getAttribute('class')===r.before){node.setAttribute('class',r.after);candidateShown=true}
  else if(node&&!r.kind&&node.childElementCount===0&&node.textContent===r.before){node.textContent=r.after;candidateShown=true}
 }
 const markup=parsed.body.innerHTML
 const htmlDocument=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; connect-src 'none'"><style>${actualCompiledCss()}html,body{margin:0;height:100%;min-height:100%;background:#101012}.os-home-layout{max-width:min(700px,100%)}[data-system-home-preview]{min-height:100%!important;background-image:radial-gradient(circle at center,rgba(110,110,110,.3) 0 1px,transparent 1.3px);background-size:22px 22px}</style></head><body data-el="body">${markup}<script>document.addEventListener('submit',e=>e.preventDefault(),true);document.addEventListener('click',e=>{if(e.target.closest('a'))e.preventDefault()},true);</script>${editScript(selected?[selected]:[],editing)}</body></html>`
 return {html:htmlDocument,graph,candidateShown}
}
export function SourceProjectCanvas({device,editing,selected,onSelect,onGraph,candidate,onReviewCandidate,faultId}:{device:'desktop'|'tablet'|'mobile';editing:boolean;selected:string;onSelect:(id:string)=>void;onGraph?:(graph:{root:DepNode;elements:SourceProjectElement[];missingBindings:string[]})=>void;candidate?:BrowserSourceStatus['candidate'];onReviewCandidate?:()=>void;faultId?:string}){
 const frame=useRef<HTMLIFrameElement>(null)
 const artifact=useMemo(()=>compileSourceProjectDocument(false,'',candidate,faultId),[candidate,faultId])
 useEffect(()=>{onGraph?.(artifact.graph)},[artifact])
 useEffect(()=>{const listener=(event:MessageEvent)=>{if(event.source!==frame.current?.contentWindow||!editing||typeof event.data!=='object'||!event.data)return;if(event.data.type==='os-select'&&typeof event.data.id==='string'&&artifact.graph.elements.some(e=>e.id===event.data.id))onSelect(event.data.id);else if(event.data.type==='os-deselect')onSelect('')};window.addEventListener('message',listener);return()=>window.removeEventListener('message',listener)},[editing,onSelect,artifact])
 const sync=()=>{const win=frame.current?.contentWindow;win?.postMessage({type:'os-set-edit-mode',enabled:editing},'*');win?.postMessage({type:'os-set-selected',ids:selected?[selected]:[]},'*')}
 useEffect(sync,[editing,selected])
 return <ProjectPreviewCanvas frameRef={frame} revision={(candidate?.candidateSha256??"source")+(faultId??"") } title="OurStudio website preview" srcDoc={artifact.html} device={device} editing={editing} onLoad={sync} localOnly>{faultId&&<div role="status" className="absolute left-2 top-2 z-20 rounded-lg border border-red-500/50 bg-shell/95 px-3 py-2 text-xs text-red-200">Owner stress mode · {artifact.graph.missingBindings.includes(faultId)?"Actual rendered leaf missing":"Fault not observed"}</div>}{artifact.candidateShown&&<div role="status" className="absolute right-2 top-2 z-20 rounded-lg border border-line bg-shell/95 px-3 py-2 text-xs text-white">Unpublished candidate · visual projection <button type="button" onClick={onReviewCandidate} className="ml-1 rounded border border-line px-2 py-1">Review</button></div>}</ProjectPreviewCanvas>
}
