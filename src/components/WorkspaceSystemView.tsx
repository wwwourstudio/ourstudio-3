import {lazy,Suspense} from 'react'
import type {User} from 'firebase/auth'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import type {WorkspaceSystemPresentation} from '../useWorkspaceSystemPresentation'
import {DependencyMapView} from '../DependencyMapView'

const SourceProjectCanvas=lazy(()=>import('./SourceProjectCanvas').then(m=>({default:m.SourceProjectCanvas})))
const CandidateDiagnosticViewer=lazy(()=>import('./CandidateSourceDiagnosticViewer').then(m=>({default:m.CandidateSourceDiagnosticViewer})))
const PagedInventory=lazy(()=>import('./SourceInventoryBrowsePanel').then(m=>({default:m.SourceInventoryBrowsePanel})))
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
    <details className="shrink-0 px-2 py-1 text-xs text-muted"><summary className="w-fit cursor-pointer rounded px-2 py-1 hover:text-white">Code tools</summary><div className="mt-1 space-y-1"><Suspense fallback={<p role="status" className="px-2 text-xs text-muted">Loading source inventory metadata…</p>}><PagedInventory key={user.uid} user={user} compact/></Suspense><div className="flex flex-wrap items-center gap-2 text-xs"><span role="status" className="text-muted">{systemScope.sourceDiagnostics?.moduleGraph?'Exact source audit available to Dojo.':'Default: metadata-only. Full exact source audit is separate.'}{systemScope.queueUnavailable?' Private to-do retrieval unavailable.':null}</span><button type="button" disabled={Boolean(systemScope.requestedDojo)} onClick={()=>systemScope.askDojo('Audit source code')} className="rounded border border-line px-2 py-1 text-xs disabled:opacity-40">Audit exact source</button><button type="button" aria-pressed={systemScope.showFullSourceGraph} disabled={!systemScope.showFullSourceGraph&&Boolean(systemScope.requestedDojo)} onClick={()=>{const next=!systemScope.showFullSourceGraph;systemScope.setShowFullSourceGraph(next);if(next&&!systemScope.sourceDiagnostics?.moduleGraph)systemScope.askDojo('Audit source code')}} className="rounded border border-line px-2 py-1 text-xs disabled:opacity-40">{systemScope.showFullSourceGraph?'Hide full code map':'Show full code map'}</button></div></div></details>
    <DependencyMapView key={systemScope.view} site={sourceProjectSite} projectGraph={sourceTree} onFocusedGraphChange={setFocusedMatrixGraph}
     projectLeafValue={editSourceGraphLeaf} onGraphAuthoring={authorGraph} initialTodo={systemScope.view==='todo'} projectGraphCommand={graphCommand}
     initialFocusNodeId={systemScope.selectedElement||undefined} focusRequestKey={sourceMapFocusKey} onBackToSite={()=>systemScope.navigate('preview')}
     onApplySite={()=>{}} onInspectElement={inspectGraphElement} onLog={()=>{}}/>
   </>:<p role="status">Source project metadata unavailable.</p>}
  </div>}
 </Suspense>
}
