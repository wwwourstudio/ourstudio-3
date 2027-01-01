import {lazy,Suspense} from 'react'
import type {User} from 'firebase/auth'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import type {WorkspaceSystemPresentation} from '../useWorkspaceSystemPresentation'
import {DependencyMapView} from '../DependencyMapView'

const SourceProjectCanvas=lazy(()=>import('./SourceProjectCanvas').then(m=>({default:m.SourceProjectCanvas})))
const CandidateDiagnosticViewer=lazy(()=>import('./CandidateSourceDiagnosticViewer').then(m=>({default:m.CandidateSourceDiagnosticViewer})))
const OwnerScopeSource=lazy(()=>import('./BrowserSystemSource').then(m=>({default:m.BrowserSystemSource})))
type Props={user:User;systemScope:ReturnType<typeof useSystemEditorScope>;presentation:WorkspaceSystemPresentation;device:'desktop'|'tablet'|'mobile';onNotice:(message:string)=>void;onOpenHome:()=>void;onContinueHome:(text:string,attachment?:File)=>void}
/** Shared editor's protected canvas, exact source inspector and Matrix map.
 * No extra editor shell and no independent source authority. */
export function WorkspaceSystemView({user,systemScope,presentation,device,onNotice,onOpenHome,onContinueHome}:Props){
 const {sourceProjectSite,sourceTree,sourceMapFocusKey,editSourceGraphLeaf,setFocusedMatrixGraph,inspectGraphElement,authorGraph,graphCommand,selectCanvasElement,openCanvasGraphLeaf,editCanvasLeaf}=presentation
 return <Suspense fallback={<span role="status" className="sr-only">Loading preview</span>}>
  {systemScope.view==='preview'?<SourceProjectCanvas
   device={device} editing={systemScope.visualEditing} selected={systemScope.selectedElement}
   candidate={systemScope.sourceStatus?.candidate} faultId={systemScope.faultElement}
   onReviewCandidate={()=>systemScope.navigate('source')} onGraph={systemScope.setRenderedGraph}
   onSelect={selectCanvasElement} onGraphLeaf={openCanvasGraphLeaf} onEditLeaf={editCanvasLeaf}
   onNotice={onNotice} onOpenHome={onOpenHome} onContinueHome={onContinueHome}
  />:<div className={`relative z-10 flex min-h-0 w-full min-w-0 flex-col ${systemScope.view==='source'?'overflow-auto':'overflow-hidden'}`}>
   {systemScope.view==='source'?<>
    <button type="button" onClick={()=>systemScope.navigate('dependencies')} className="mb-2 rounded-md border border-line px-3 py-2 text-xs">Back to dependency graph</button>
    {systemScope.inspectedDiagnostic?<CandidateDiagnosticViewer key={user.uid+':'+systemScope.inspectedDiagnostic.receipt.candidateDigest+':'+systemScope.inspectedDiagnostic.index} user={user} selection={systemScope.inspectedDiagnostic}/>:<OwnerScopeSource key={user.uid} user={user} inspectPath={systemScope.inspectPath} inspectFunction={systemScope.inspectFunction} generatedFile={systemScope.generatedFile}
     request={systemScope.request} expectedRevision={systemScope.expectedRevision} importRequest={systemScope.importRequest} publishRequested={false} onStatus={systemScope.sourceResult} job={systemScope.sourceJob}/>}
   </>:sourceProjectSite?<>
    <div role="status" className="px-3 text-xs text-muted">{!systemScope.sourceDiagnostics?.moduleGraph?'Source inventory loading or unavailable. Dojo can retry with Audit source code.':null}{systemScope.queueUnavailable?' Private to-do retrieval unavailable.':null}</div>
    <DependencyMapView key={systemScope.view} site={sourceProjectSite} projectGraph={sourceTree} onFocusedGraphChange={setFocusedMatrixGraph}
     projectLeafValue={editSourceGraphLeaf} onGraphAuthoring={authorGraph} initialTodo={systemScope.view==='todo'} projectGraphCommand={graphCommand}
     initialFocusNodeId={systemScope.selectedElement||undefined} focusRequestKey={sourceMapFocusKey} onBackToSite={()=>systemScope.navigate('preview')}
     onApplySite={()=>{}} onInspectElement={inspectGraphElement} onLog={()=>{}}/>
   </>:<p role="status">Source project metadata unavailable.</p>}
  </div>}
 </Suspense>
}
