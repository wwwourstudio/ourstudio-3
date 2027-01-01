import {lazy,Suspense} from 'react'
import type {User} from 'firebase/auth'
import type {Site} from '../builderData'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import {sourceProjectElement} from '../sourceProjectGraph'
import {pathFromModuleId,sourceFunctionById} from '../sourceModuleGraph'

const OwnerScopeChat=lazy(()=>import('./AdminDojoChat').then(m=>({default:m.AdminDojoChat})))
type Props={systemUser:User;systemScope:ReturnType<typeof useSystemEditorScope>;sourceProjectSite:Site|null;getToken:()=>Promise<string>;setMobilePanel:(panel:'chat'|'preview')=>void;onClose:()=>void}

/** Presentation bridge: caller must already have verified the exact owner. */
export function WorkspaceSystemChat({systemUser,systemScope,sourceProjectSite,getToken,setMobilePanel,onClose}:Props){
 return <Suspense fallback={<span role="status" className="sr-only">Loading Dojo</span>}><OwnerScopeChat
 key={systemUser.uid}
 embedded
 getToken={getToken}
 ownerGraphUser={systemUser}
 ownerQueue={systemScope.queue}
 matrixGraphRevision={systemScope.matrixDraft.revision}
 onMatrixGraphCommand={systemScope.editMatrixGraph}
 onMatrixGraphCheck={systemScope.checkMatrixGraph}
 onConversationGraph={systemScope.setConversationGraph}
 activeView={systemScope.view}
 onNavigateView={view=>{systemScope.selectElement('');systemScope.navigate(view);setMobilePanel('preview')}}
 onInspectSourceLeaf={(id,diagnostic)=>{if(diagnostic){systemScope.inspectDiagnostic(diagnostic);setMobilePanel('preview');return true}const fn=systemScope.sourceDiagnostics?.moduleGraph?sourceFunctionById(systemScope.sourceDiagnostics.moduleGraph,id):null,path=fn?.path??pathFromModuleId(id);if(!path)return false;systemScope.inspectSourceFile(path,fn??undefined);setMobilePanel('preview');return true}}
 selectedSourceVisual={systemScope.selectedVisual}
 selectedSourceInspectorOpen={systemScope.selectionInspectorOpen}
 onToggleSourceInspector={systemScope.setSelectionInspectorOpen}
 selectedSourceTab={systemScope.selectionTab}
 selectedSourceElement={systemScope.renderedGraph?.elements.find(e=>e.id===systemScope.selectedElement)??sourceProjectElement(systemScope.selectedElement)}
 onClearSourceSelection={()=>systemScope.selectElement('')}
 onPrepareVisualSource={request=>{systemScope.prepare(request);setMobilePanel('preview')}}
 liveFault={systemScope.faultElement}
 observedMissing={systemScope.renderedGraph?.missingBindings??[]}
 onStressLeaf={systemScope.stressLeaf}
 onRepairFault={systemScope.repairFault}
 sourceSite={sourceProjectSite??undefined}
 onComponentGraphCreated={systemScope.retainGenerated}
 sourceDiagnosticsChanged={systemScope.setSourceDiagnostics}
 requestedDojo={systemScope.requestedDojo}
 acknowledgeDojo={systemScope.acknowledgeDojo}
 sourceStatus={systemScope.sourceStatus}
 sourceJob={systemScope.sourceJob.state}
 onSourceLabelRequest={(request,revision)=>{systemScope.prepare(request,revision);setMobilePanel('preview')}}
 onSourceImportRequest={path=>{systemScope.prepareImport(path);setMobilePanel('preview')}}
 onDiagnosticCandidate={(path,revision)=>{systemScope.prepareImport(path);systemScope.sourceJob.startImport({path,revision});setMobilePanel('preview')}}
 onClose={onClose}/></Suspense>
}
