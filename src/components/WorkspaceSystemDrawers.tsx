import {lazy,Suspense} from 'react'
import type {User} from 'firebase/auth'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import type {WorkspaceSystemPresentation} from '../useWorkspaceSystemPresentation'
import {WorkspaceHistoryDrawer} from './WorkspaceHistoryDrawer'
const OwnerScopePublish=lazy(()=>import('./OwnerSourcePublishReview').then(m=>({default:m.OwnerSourcePublishDrawer})))
type Props={user:User;systemScope:ReturnType<typeof useSystemEditorScope>;presentation:WorkspaceSystemPresentation;publishEnabled:boolean;historyOpen:boolean;onCloseHistory:()=>void}
/** Owner history and publish presentation stay mounted at the same scope
 * boundary. Opening the publish drawer never publishes anything. */
export function WorkspaceSystemDrawers({user,systemScope,presentation,publishEnabled,historyOpen,onCloseHistory}:Props){
 return <>
  <WorkspaceHistoryDrawer mode="protected" historyOpen={historyOpen} user={user} diagnostics={systemScope.sourceDiagnostics} onClose={onCloseHistory}/>
  {publishEnabled&&systemScope.ready&&systemScope.publishRequested&&<Suspense fallback={null}>
   <OwnerScopePublish key={user.uid} user={user} graph={presentation.sourceTree.root} job={systemScope.sourceJob}
    priorDiagnostics={systemScope.sourceDiagnostics} onDiagnostics={systemScope.setSourceDiagnostics} onClose={systemScope.closePublish}
    onPrepareCandidate={()=>systemScope.navigate('source')} onInspect={presentation.inspectCompilerDiagnostic}/>
  </Suspense>}
 </>
}
