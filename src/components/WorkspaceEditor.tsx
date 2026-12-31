import type {ReactNode,RefObject} from 'react'
import {Icon} from './Icon'
import {StudioSidebarDivider} from './StudioSidebarDivider'
/** One editor surface for every scope. Data and actions come from the scope controller. */
export function WorkspaceEditor({header,chat,preview,expanded,mobilePanel,setMobilePanel,mobileChatToggle,previewLabel='Live website preview',planning=false}:{header:ReactNode;chat:ReactNode;preview:ReactNode;expanded:boolean;mobilePanel:'chat'|'preview';setMobilePanel:(panel:'chat'|'preview')=>void;mobileChatToggle:RefObject<HTMLButtonElement|null>;previewLabel?:string;planning?:boolean}){
 return <>{header}<main className={`os-studio-workspace grid min-h-0 flex-1 grid-cols-1 ${expanded?'os-studio-expanded':''} ${mobilePanel==='chat'?'os-studio-chat-open':''} ${planning?'os-studio-planning':''}`}>
  <aside id="studio-chat-dock" aria-label="Studio chat" onKeyDown={event=>{if(event.key==='Escape'&&!event.defaultPrevented&&!(event.target instanceof Element&&event.target.closest('dialog[open]'))&&window.matchMedia('(max-width:1023px)').matches){setMobilePanel('preview');mobileChatToggle.current?.focus()}}} className={`os-studio-chat ${expanded?'hidden':mobilePanel==='chat'?'flex':'hidden lg:flex'} min-h-0 min-w-0 flex-col bg-panel lg:border-r lg:border-line`}>{chat}</aside>
  <StudioSidebarDivider expanded={expanded}/>
  <section aria-label={previewLabel} className="os-studio-preview relative flex min-h-0 min-w-0 flex-col bg-shell">{preview}</section>
  {!expanded&&<button ref={mobileChatToggle} type="button" aria-controls="studio-chat-dock" aria-expanded={mobilePanel==='chat'} className="os-studio-chat-toggle lg:hidden" onClick={()=>setMobilePanel(mobilePanel==='chat'?'preview':'chat')}><Icon name="sparkle" size={17}/><span>{mobilePanel==='chat'?'Collapse chat':'Open chat'}</span><span className="os-chat-toggle-caret" aria-hidden="true"><Icon name="chevron" size={16}/></span></button>}
 </main></>
}
