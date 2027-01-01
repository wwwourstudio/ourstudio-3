import type {CandidateDiagnosticSelection} from '../sourceCandidateDiagnostic'
import type {User} from 'firebase/auth'
import type {OwnerMatrixGraphCallback} from '../naturalGraphPlannerChat'
import type {QueueView} from '../server/adminWorkQueue'
import type {OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import type {BrowserSourceStatus} from '../components/BrowserSystemSource'
import type {SourceLabelRequest} from '../dojoSourceLabelRequest'
import type {OwnerSourceJobState} from '../useOwnerSourceJob'
import type {Site,SelectedElement} from '../builderData'
import type {DojoComponentGraph,ComponentCodeArtifact} from '../dojoComponentGraph'
import type {SourceProjectElement} from '../sourceProjectGraph'
type Token=()=>Promise<string>
export type AdminDojoChatProps={getToken:Token;onClose:()=>void;embedded?:boolean;ownerGraphUser?:User;matrixGraphRevision?:number;runnerConnected?:boolean;onSourceLabelRequest?:(request:SourceLabelRequest,expectedRevision?:string)=>void;onSourceImportRequest?:(path:string)=>void;onDiagnosticCandidate?:(path:string,revision:string)=>void;sourceStatus?:BrowserSourceStatus;sourceJob?:OwnerSourceJobState|null;selectedSourceElement?:SourceProjectElement;selectedSourceVisual?:SelectedElement|null;selectedSourceInspectorOpen?:boolean;onToggleSourceInspector?:(open:boolean)=>void;selectedSourceTab?:import('../PreviewContextMenu').ContextMenuTab;onClearSourceSelection?:()=>void;onPrepareVisualSource?:(request:SourceLabelRequest)=>void;liveFault?:string;observedMissing?:string[];onStressLeaf?:()=>boolean;onRepairFault?:()=>boolean;sourceSite?:Site;sourceDiagnosticsChanged?:(result:OwnerSourceDiagnostics)=>void;requestedDojo?:{id:string;prompt:string}|null;acknowledgeDojo?:(id:string)=>void;onComponentGraphCreated?:(candidate:{graph:DojoComponentGraph;files:ComponentCodeArtifact[];planDigest:string})=>void;onNavigateView?:(view:import('../workspaceRoute').SystemWorkspaceView)=>void;activeView?:import('../workspaceRoute').SystemWorkspaceView;onInspectSourceLeaf?:(id:string,diagnostic?:CandidateDiagnosticSelection)=>boolean;ownerQueue?:QueueView|null;onMatrixGraphCommand?:OwnerMatrixGraphCallback;onMatrixGraphCheck?:(target:string)=>{id:string;label:string;branches:number;leaves:number;missing:string[];revision:number};onConversationGraph?:(graph:import('../dependencyMap').DepNode|null)=>void}
