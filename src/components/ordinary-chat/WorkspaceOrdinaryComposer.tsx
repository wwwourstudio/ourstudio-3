import type {ComponentProps,RefObject,Dispatch,SetStateAction} from 'react'
import type {User} from 'firebase/auth'
import type {AccountViewId} from '../../dependencyMap'
import type {RepairQuestionBinding} from '../../repairQuestion'
import {OWNER_LOCAL_ONLY} from '../../localOnlyMode'
import {WorkspaceEditingComposer} from '../WorkspaceEditingComposer'
type Props=ComponentProps<typeof WorkspaceEditingComposer>
export type ComposerScope=Omit<Props,'interactionLocked'|'signedIn'|'onSignIn'|'running'|'repairPending'|'cancelRepair'> & {
 activeRunMetaRef:RefObject<unknown>;localBuildLock:RefObject<boolean>;mediaTurnRef:RefObject<unknown>;authUser:User|null;openAuthModal:(view?:AccountViewId)=>void;activeRun:unknown;repairDraftRef:RefObject<RepairQuestionBinding|null>;setPrompt:Dispatch<SetStateAction<string>>
}
export function WorkspaceOrdinaryComposer({scope}:{scope:ComposerScope}){
 const {submit,builderComposerExpanded,builderDrafts,ranked,builderComposerLocked,builderComposerFocused,setBuilderComposerFocused,activeRunMetaRef,localBuildLock,mediaTurnRef,dragDepthRef,setComposerDragActive,composerDragActive,routeMediaFile,selected,selectedItems,editMode,prefillBuilderDraft,focusSelectedItem,setContextMenu,removeSelectedItem,setToolsOpen,toolsOpen,clearSelection,pendingAttachment,applyMediaFile,setPendingAttachment,setEditMode,setEditDirty,setNotice,input,builderShowTyping,prompt,onDraftChange,builderIdlePhrases,handleAttachFile,authUser,openAuthModal,setBuilderAttachmentOpen,promptAssistProps,activeRun,stopActiveRun,repairDraftRef,setPrompt}=scope
 return (
          <WorkspaceEditingComposer submit={submit} builderComposerExpanded={builderComposerExpanded} builderDrafts={builderDrafts} ranked={ranked} builderComposerLocked={builderComposerLocked} builderComposerFocused={builderComposerFocused} setBuilderComposerFocused={setBuilderComposerFocused} interactionLocked={()=>Boolean(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current)} dragDepthRef={dragDepthRef} setComposerDragActive={setComposerDragActive} composerDragActive={composerDragActive} routeMediaFile={routeMediaFile}
            selected={selected} selectedItems={selectedItems} editMode={editMode} prefillBuilderDraft={prefillBuilderDraft} focusSelectedItem={focusSelectedItem} setContextMenu={setContextMenu} removeSelectedItem={removeSelectedItem} setToolsOpen={setToolsOpen} toolsOpen={toolsOpen} clearSelection={clearSelection} pendingAttachment={pendingAttachment} applyMediaFile={applyMediaFile} setPendingAttachment={setPendingAttachment} setEditMode={setEditMode} setEditDirty={setEditDirty} setNotice={setNotice}
            input={input} builderShowTyping={builderShowTyping} prompt={prompt} onDraftChange={onDraftChange} builderIdlePhrases={builderIdlePhrases} handleAttachFile={handleAttachFile} signedIn={Boolean(authUser)} onSignIn={OWNER_LOCAL_ONLY?undefined:()=>openAuthModal('signin')} setBuilderAttachmentOpen={setBuilderAttachmentOpen}
            promptAssistProps={promptAssistProps}
            running={Boolean(activeRun)} stopActiveRun={stopActiveRun} repairPending={Boolean(repairDraftRef.current)} cancelRepair={()=>{repairDraftRef.current=null;setPrompt('');setNotice('Scoped repair canceled. No dependency changed.')}}/>
 )
}
