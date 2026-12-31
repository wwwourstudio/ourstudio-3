import type {ReactNode,RefObject} from 'react'
/** The ordinary Admin chat surface: both project scopes use this same log,
 * scrolling, controls dock and composer styling. Tools are project data. */
export function ProjectChatTranscript({scrollRef,children}:{scrollRef:RefObject<HTMLDivElement|null>;children:ReactNode}){
 return <div ref={scrollRef} data-project-chat-transcript className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-[15px] text-[12px]"><div role="log" aria-label="Conversation" className="space-y-5">{children}</div></div>
}
export function ProjectChatControls({children}:{children:ReactNode}){
 return <div data-project-chat-controls className="os-studio-chat-controls shrink-0 border-t border-white/[0.06] bg-panel p-[15px]">{children}</div>
}
