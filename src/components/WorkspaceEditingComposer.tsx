import type {Dispatch,SetStateAction,RefObject,ComponentProps,FormEvent,ChangeEvent} from 'react'
import {WorkspaceComposerSelection} from './WorkspaceComposerSelection'
import {StudioComposerFrame,StudioComposerTextarea,builderComposerPlaceholder} from './StudioComposer'
import {ComposerSuggestionRail} from './ComposerSuggestionRail'
import {ComposerAttachmentButton} from './ComposerAttachmentButton'
import {PromptAssistActions} from './PromptAssistActions'
import {SendStopButton} from './SendStopButton'
import {HomeTypingPlaceholder} from './HomeTypingPlaceholder'
import {HOME_MEDIA_ACCEPT} from '../homeComposerContext'
import type {SelectedElement} from '../builderData'
import type {BuilderDraftSuggestion} from '../builderNextActions'
import type {WorkspacePendingAttachment} from '../workspaceMediaAttachmentActions'
type Set<T>=Dispatch<SetStateAction<T>>
type Scope={submit:(event:FormEvent)=>void;builderComposerExpanded:boolean;builderDrafts:BuilderDraftSuggestion[];ranked:boolean;builderComposerLocked:boolean;builderComposerFocused:boolean;setBuilderComposerFocused:Set<boolean>;interactionLocked:()=>boolean;dragDepthRef:RefObject<number>;setComposerDragActive:Set<boolean>;composerDragActive:boolean;routeMediaFile:(file:File)=>void;selected:SelectedElement|null;selectedItems:SelectedElement[];editMode:boolean;prefillBuilderDraft:(text:string)=>void;focusSelectedItem:(id:string)=>void;setContextMenu:Set<{x:number;y:number;elementId:string}|null>;removeSelectedItem:(id:string)=>void;setToolsOpen:Set<boolean>;toolsOpen:boolean;clearSelection:()=>void;pendingAttachment:WorkspacePendingAttachment|null;applyMediaFile:(id:string,file:File)=>void;setPendingAttachment:Set<WorkspacePendingAttachment|null>;setEditMode:Set<boolean>;setEditDirty:Set<boolean>;setNotice:Set<string>;input:RefObject<HTMLTextAreaElement|null>;builderShowTyping:boolean;prompt:string;onDraftChange:(text:string)=>void;builderIdlePhrases:string[];handleAttachFile:(event:ChangeEvent<HTMLInputElement>)=>boolean;signedIn:boolean;onSignIn?:()=>void;setBuilderAttachmentOpen:Set<boolean>;promptAssistProps:ComponentProps<typeof PromptAssistActions>;running:boolean;stopActiveRun:()=>void;repairPending:boolean;cancelRepair:()=>void}
export type WorkspaceComposerSelectionScope=Pick<Scope,'builderComposerLocked'|'selectedItems'|'pendingAttachment'|'selected'|'focusSelectedItem'|'setContextMenu'|'removeSelectedItem'|'setToolsOpen'|'toolsOpen'|'clearSelection'|'editMode'|'applyMediaFile'|'setPendingAttachment'|'setEditMode'|'setEditDirty'|'setNotice'>
/** Same ordinary editor composer markup and controls; no dispatch or authority lives here. */
export function WorkspaceEditingComposer({submit,builderComposerExpanded,builderDrafts,ranked,builderComposerLocked,builderComposerFocused,setBuilderComposerFocused,interactionLocked,dragDepthRef,setComposerDragActive,composerDragActive,routeMediaFile,selected,selectedItems,editMode,prefillBuilderDraft,focusSelectedItem,setContextMenu,removeSelectedItem,setToolsOpen,toolsOpen,clearSelection,pendingAttachment,applyMediaFile,setPendingAttachment,setEditMode,setEditDirty,setNotice,input,builderShowTyping,prompt,onDraftChange,builderIdlePhrases,handleAttachFile,signedIn,onSignIn,setBuilderAttachmentOpen,promptAssistProps,running,stopActiveRun,repairPending,cancelRepair}:Scope){
 return (
          <StudioComposerFrame
            onSubmit={submit}
            data-composer-expanded={builderComposerExpanded?'true':'false'}
            data-pills-visible={builderDrafts.length?'true':'false'} data-neo-ranked={ranked?'true':'false'}
            data-composer-locked={builderComposerLocked?'true':'false'}
            data-composer-focused={builderComposerFocused?'true':'false'}
            aria-busy={builderComposerLocked||undefined}
            onFocusCapture={()=>setBuilderComposerFocused(true)}
            onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))setBuilderComposerFocused(false)}}
            onDragEnter={event => {
              if (!event.dataTransfer.types.includes('Files')||builderComposerLocked||interactionLocked()) return
              event.preventDefault()
              dragDepthRef.current += 1
              setComposerDragActive(true)
            }}
            onDragOver={event => {
              if (!event.dataTransfer.types.includes('Files')||builderComposerLocked||interactionLocked()) return
              event.preventDefault()
              event.dataTransfer.dropEffect = 'copy'
            }}
            onDragLeave={() => {
              dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
              if (dragDepthRef.current === 0) setComposerDragActive(false)
            }}
            onDrop={event => {
              dragDepthRef.current = 0
              setComposerDragActive(false)
              if (!event.dataTransfer.files.length||builderComposerLocked||interactionLocked()) return
              event.preventDefault()
              routeMediaFile(event.dataTransfer.files[0])
            }}
            className={`${builderComposerLocked?'os-thinking-composer':''} ${composerDragActive?'ring-1 ring-white/35':''}`}
          >
            <div className="os-builder-pill-fold" data-pills-visible={builderDrafts.length?'true':'false'} data-neo-ranked={ranked?'true':'false'} inert={!builderDrafts.length} aria-hidden={!builderDrafts.length}>
              <div className="min-h-0 overflow-hidden">
                {builderDrafts.length>0&&<ComposerSuggestionRail label={selected?'Suggestions for '+selected.label:'Suggested next actions'} className="px-2.5 pt-2.5 pb-1.5">
                  {builderDrafts.map(suggestion=><button key={suggestion.key} type="button" data-next-action-key={suggestion.key} title="Draft only. Review and send separately." onMouseDown={e=>e.preventDefault()} onClick={()=>prefillBuilderDraft(suggestion.prompt)} className="os-composer-suggestion min-h-8 max-w-full rounded-full border border-white/10 bg-white/[0.025] px-2.5 text-left text-[11px] text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white">{suggestion.label}</button>)}
                </ComposerSuggestionRail>}
              </div>
            </div>
            {composerDragActive && (
              <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-panel/85 text-[12px] font-medium text-white backdrop-blur-[2px]">
                Drop image or video to {selected?.kind === 'media' ? `replace ${selected.label}` : editMode ? 'update hero cover' : 'attach'}
              </div>
            )}
            <WorkspaceComposerSelection {...{builderComposerLocked,selectedItems,pendingAttachment,selected,focusSelectedItem,setContextMenu,removeSelectedItem,setToolsOpen,toolsOpen,clearSelection,editMode,applyMediaFile,setPendingAttachment,setEditMode,setEditDirty,setNotice}}/>
            <div className={`flex min-w-0 gap-1 ${builderComposerExpanded?'flex-col p-1.5':'items-center p-1 sm:p-1.5'}`}>
              <div className="relative min-w-0 flex-1">
              <StudioComposerTextarea
                ref={input}
                expanded={builderComposerExpanded}
                showTyping={builderShowTyping}
                aria-label={
                  selectedItems.length > 1
                    ? `Describe a change to ${selectedItems.length} selected items`
                    : selected
                      ? `Describe a change to ${selected.label}`
                      : 'Describe a website change'
                }
                placeholder={builderComposerPlaceholder({count:selectedItems.length,selected,focused:builderComposerFocused,locked:builderComposerLocked,typing:builderShowTyping})}
                value={prompt}
                disabled={builderComposerLocked}
                maxLength={1000}
                onChange={event => {if(!builderComposerLocked&&!interactionLocked()){onDraftChange(event.target.value)}}}
                onKeyDown={event => {
                  if(builderComposerLocked||interactionLocked()){event.preventDefault();return}
                  if (event.key === 'Escape' && selected) {
                    event.preventDefault()
                    clearSelection()
                    return
                  }
                  if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                rows={1}
              />
              {builderShowTyping&&<HomeTypingPlaceholder phrases={builderIdlePhrases}/>}
              </div>
              <div className={`flex min-w-0 items-center gap-1 ${builderComposerExpanded?'justify-between':'shrink-0 justify-end'}`}>
              <fieldset disabled={builderComposerLocked} className="contents">
              {builderComposerExpanded&&<ComposerAttachmentButton accept={HOME_MEDIA_ACCEPT} onChange={handleAttachFile} label={selected?.kind === 'media' ? `Replace ${selected.label}` : 'Attach image or video'} signedIn={signedIn} onSignIn={onSignIn} disabled={builderComposerLocked} onMenuOpenChange={setBuilderAttachmentOpen} />}
              </fieldset>
              <div className="flex shrink-0 items-center gap-0 ml-auto">
              <fieldset disabled={builderComposerLocked} className="contents">
              <PromptAssistActions {...promptAssistProps} />
              </fieldset>
              <SendStopButton
                running={running}
                canSend={!builderComposerLocked&&Boolean(prompt.trim())}
                onStop={stopActiveRun}
              />
              </div>
              </div>
            </div>
            {repairPending&&!builderComposerLocked?<div className="px-2 pb-1"><button type="button" onClick={cancelRepair} className="min-h-8 rounded-md px-2 text-xs text-muted hover:text-white ">Cancel scoped repair</button></div>:null}
          </StudioComposerFrame>
 )
}
