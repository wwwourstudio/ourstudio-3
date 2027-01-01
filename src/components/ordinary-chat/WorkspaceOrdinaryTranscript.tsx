import type {Dispatch,RefObject,SetStateAction} from 'react'
import type {ProjectRecord} from '../../projectStorage'
import type {Site} from '../../builderData'
import type {AccountViewId} from '../../dependencyMap'
import type {BrandingTabId} from '../../SiteBrandingCard'
import type {useWorkspaceConversation} from '../../useWorkspaceConversation'
import type {useWorkspaceRequestState} from '../../useWorkspaceRequestState'
import type {useWorkspaceComposerState} from '../../useWorkspaceComposerState'
import type {deriveProjectChecklist} from '../../projectChecklist'
import type {BuilderNextAction} from '../../builderNextActions'
import type {useOwnedProjectGraphWorkspace} from '../../project-graph/useProjectGraphWorkspace'
import type {MessageCardScope} from '../project-message/types'
import {OWNER_LOCAL_ONLY} from '../../localOnlyMode'
import {isEmptyPlanningProject} from '../../projectStorage'
import {Assistant,activeProjectAssistantPresentation} from '../StudioAssistant'
import {BlogEditor} from '../BlogEditor'
import {BrandKitSummary} from '../BrandKitSummary'
import {PrivateChatMemoryCard} from '../PrivateChatMemoryCard'
import {ProjectMessageCard} from '../project-message/ProjectMessageCard'
import {ProjectChecklistCard} from '../ProjectChecklistCard'
import {DependencyGraphTimeline} from '../DependencyGraphTimeline'
import {ThinkingTodo} from '../../ThinkingTodo'
import {ProjectGraphChatTurns} from '../../project-graph/ProjectGraphSurface'
import {ProjectChatTranscript} from '../ProjectChatSurface'
type Setter<T>=Dispatch<SetStateAction<T>>
export type TranscriptScope=MessageCardScope & Pick<ReturnType<typeof useWorkspaceConversation>,'conversationMemory'|'chatRollup'|'memoryExpanded'|'setMemoryExpanded'> & Pick<ReturnType<typeof useWorkspaceRequestState>,'requestedTodo'|'setRequestedTodo'> & Pick<ReturnType<typeof useWorkspaceComposerState>,'activeRun'> & {
 chat:RefObject<HTMLDivElement|null>;activeProject:ProjectRecord;logoStudioOpen:boolean;commitSite:(site:Site,label:string,source?:string,detail?:string)=>void;setBrandingTab:Setter<BrandingTabId>;setLogoStudioOpen:Setter<boolean>;openAuthModal:(view?:AccountViewId)=>void;checklist:ReturnType<typeof deriveProjectChecklist>;openNextAction:(action:BuilderNextAction)=>void;projectGraphWorkspace:ReturnType<typeof useOwnedProjectGraphWorkspace>['projectGraphWorkspace']
}
export function WorkspaceOrdinaryTranscript({scope}:{scope:TranscriptScope}){
 const {chat,messages,activeRun,hasDraft,activeProject,logoStudioOpen,activeProjectId,current,site,commitSite,setBrandingTab,setLogoStudioOpen,setSelectedItems,setMobilePanel,guest,openAuthModal,conversationMemory,chatRollup,authUser,memoryExpanded,setMemoryExpanded,requestedTodo,checklist,openNextAction,localBuildBusy,setRequestedTodo,projectGraphWorkspace}=scope
 return (
        <ProjectChatTranscript scrollRef={chat}>
            {messages.length === 0 && !activeRun && (
              <Assistant showLabel>
                <p data-chat-copy data-chat-reply className="leading-relaxed text-muted">{hasDraft ? 'Your saved website draft is ready to preview. Use Edit to select or rearrange its elements.' : activeProject.initialPrompt ? 'Planning has not finished. Your original prompt is saved below; send it when you are ready to resume.' : 'Describe what you would like to build. We will clarify the missing details before building.'}</p>
              </Assistant>
            )}
            {hasDraft&&!logoStudioOpen&&<BlogEditor key={activeProjectId+':'+current} site={site} save={next=>commitSite(next,'Article added to draft')}/>}
            {hasDraft&&<BrandKitSummary site={site} onOpen={()=>{setBrandingTab('parameters');setLogoStudioOpen(true);setSelectedItems([]);setMobilePanel('chat')}}/>}
            {guest&&hasDraft&&!isEmptyPlanningProject(activeProject)&&<div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.07] px-2.5 py-2 text-[11px] text-muted" role="note"><span className="min-w-0 flex-1">{OWNER_LOCAL_ONLY?'Local draft stays on this device.':'Guest draft stays on this device.'}</span>{!OWNER_LOCAL_ONLY&&<button type="button" className="rounded-md px-1.5 py-1 font-medium text-white/80 hover:bg-white/5 hover:text-white " onClick={()=>openAuthModal('signin')}>Sign in to save your work</button>}</div>}
            {conversationMemory&&chatRollup&&<PrivateChatMemoryCard key={activeProjectId+authUser?.uid} memory={conversationMemory} rollup={chatRollup} scope={activeProjectId} open={memoryExpanded} onToggle={()=>setMemoryExpanded(v=>!v)}/>}
            {messages.map((message,i)=>!memoryExpanded&&chatRollup?.indices.has(i)?null:<ProjectMessageCard key={i} message={message} i={i} scope={scope}/>)}
            {requestedTodo?.projectId===activeProjectId&&requestedTodo.revision===current&&requestedTodo.owner===(authUser?.uid??null)&&!activeRun&&<ProjectChecklistCard key={activeProjectId+':'+current} checklist={checklist} onAction={item=>openNextAction({key:item.key,label:item.label,detail:item.detail,kind:'required',item})} disabled={localBuildBusy} onClose={()=>setRequestedTodo(null)}/>}
            {activeRun && (
              <div data-chat-turn className="space-y-4">
                <div data-chat-question className="ml-7 space-y-1">
                  {activeRun.target && (
                    <div className="inline-flex items-center gap-1 rounded-md border border-line bg-shell px-2 py-0.5 text-[10px] font-medium text-muted">
                      <span>{activeRun.target}</span>
                    </div>
                  )}
                  <p data-chat-copy className="rounded-xl rounded-tr-sm border border-line bg-raised p-3.5 wrap-break-word">{activeRun.prompt}</p>
                </div>
                <Assistant working showLabel presentation={activeProjectAssistantPresentation(activeRun.run,activeRun.dependencyTimeline)}>
                  {activeRun.dependencyTimeline ? <DependencyGraphTimeline snapshot={activeRun.dependencyTimeline} /> : <ThinkingTodo run={activeRun.run} />}
                </Assistant>
              </div>
            )}
            <ProjectGraphChatTurns workspace={projectGraphWorkspace}/>
        </ProjectChatTranscript>
 )
}
