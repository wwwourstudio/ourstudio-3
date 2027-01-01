import type {ReactNode,RefObject} from 'react'
/** A single visual editor canvas for every project. The artifact and guarded
 * selection controller are project data, not another user interface. */
export function ProjectPreviewCanvas({frameRef,revision,title,srcDoc,device,editing,onLoad,children,localOnly=false,staticOnly=false,interactiveContent,showInteractive=false}:{frameRef:RefObject<HTMLIFrameElement|null>;revision:string|number;title:string;srcDoc:string;device:'desktop'|'tablet'|'mobile';editing:boolean;onLoad?:()=>void;children?:ReactNode;localOnly?:boolean;staticOnly?:boolean;interactiveContent?:ReactNode;showInteractive?:boolean}){
 return <div data-project-preview-canvas className={`relative z-10 flex min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-xl border bg-panel shadow-[0_12px_45px_#0007] transition-[max-width,border-color] duration-200 ${editing?'border-white/30':'border-line'} ${device==='mobile'?'max-w-[390px]':device==='tablet'?'max-w-[768px]':''}`}>
  {interactiveContent!==undefined&&<div data-project-preview-interactive hidden={!showInteractive} inert={!showInteractive} className={showInteractive?'min-h-0 w-full flex-1 overflow-y-auto':'hidden'}>{interactiveContent}</div>}
  {!showInteractive&&<iframe data-project-preview-frame ref={frameRef} key={revision} onLoad={onLoad} title={title} sandbox={staticOnly?'':localOnly?'allow-scripts':'allow-scripts allow-popups allow-popups-to-escape-sandbox'} srcDoc={srcDoc} className="min-h-0 w-full flex-1 bg-shell transition-opacity duration-200"/>}
  {children}
 </div>
}
