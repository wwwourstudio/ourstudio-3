import type {SelectedSourceReview} from '../selectedSourceStyleReview'
import type {CandidateDiagnosticSelection} from '../sourceCandidateDiagnostic'
import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Row} from '../components/AdminDojoPresentation'
import type {useNaturalGraphReview} from '../components/useNaturalGraphReview'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import type {SourceProjectElement} from '../sourceProjectGraph'
import type {OwnerMatrixGraphCallback} from '../naturalGraphPlannerChat'
import type {SystemWorkspaceView} from '../workspaceRoute'
import type {SourceLeafEvent} from '../runDojoSourceLeafPlan'
import type {LeafCandidate,LeafCompileReceipt} from '../dojoSourceLeafPlan'
import type {openOwnerDojoTranscript} from '../ownerDojoTranscript'
import type {Site} from '../builderData'
import type {DojoComponentGraph,ComponentCodeArtifact} from '../dojoComponentGraph'
import type {SourceLabelRequest} from '../dojoSourceLabelRequest'
import type {OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import type {BrowserSourceStatus} from '../components/BrowserSystemSource'
import type {OwnerSourceJobState} from '../useOwnerSourceJob'
import type {LocalGraphAuditProgress} from '../ownerGraphAuditClient'
import type {AdminManifest} from '../adminHealthContract'
type Setter<T>=Dispatch<SetStateAction<T>>
type Token=()=>Promise<string>
/** Explicit state/capability seam: all handlers retain the original mounted,
 * request controller, owner and candidate boundaries; no new authority. */
export type AdminDojoDispatchContext={
 ownerGraphUser?:User;matrixGraphRevision?:number;selectedSourceElement?:SourceProjectElement;latestSelectedSourceElement:RefObject<SourceProjectElement|undefined>;selectedStyleReview:RefObject<SelectedSourceReview|null>;onMatrixGraphCheck?:(target:string)=>{id:string;label:string;branches:number;leaves:number;missing:string[];revision:number};onMatrixGraphCommand?:OwnerMatrixGraphCallback;graphReview:ReturnType<typeof useNaturalGraphReview>;controller:RefObject<AbortController|null>;mounted:RefObject<boolean>;setInput:Setter<string>;setRows:Setter<Row[]>;setBusy:Setter<boolean>;setMatrixWorking:Setter<boolean>;onNavigateView?:(view:SystemWorkspaceView)=>void;activeView?:SystemWorkspaceView;navPending:RefObject<{question:string;view:SystemWorkspaceView}|null>;moduleGraph:SourceModuleGraph|null;onInspectSourceLeaf?:(id:string,diagnostic?:CandidateDiagnosticSelection)=>boolean;
 sourceSite?:Site;archiveRef:RefObject<Awaited<ReturnType<typeof openOwnerDojoTranscript>>|null>;setMemoryStatus:Setter<string>;setLeafEvents:Setter<SourceLeafEvent[]>;setLeafCandidate:Setter<LeafCandidate|null>;setLeafBefore:Setter<Record<string,string>>;setLeafCompile:Setter<LeafCompileReceipt|null>;setLeafRunning:Setter<boolean>;onComponentGraphCreated?:(candidate:{graph:DojoComponentGraph;files:ComponentCodeArtifact[];planDigest:string})=>void;onStressLeaf?:()=>boolean;onRepairFault?:()=>boolean;liveFault?:string;
 onSourceLabelRequest?:(request:SourceLabelRequest,expectedRevision?:string)=>void;setLocatorWorking:Setter<boolean>;setSourceDiagnosticWorking:Setter<boolean>;rows:Row[];memoryReady:boolean;leafCandidate:LeafCandidate|null;sourceStatus?:BrowserSourceStatus;sourceJob?:OwnerSourceJobState|null;setModuleGraph:Setter<SourceModuleGraph|null>;sourceDiagnosticsChanged?:(result:OwnerSourceDiagnostics)=>void;
 setGithubWorking:Setter<boolean>;setNativeWorking:Setter<boolean>;getToken:Token;setAuditWorking:Setter<boolean>;setAuditProgress:Setter<Record<string,LocalGraphAuditProgress['phase']>>;onSourceImportRequest?:(path:string)=>void;request:(token:Token,path:string,question?:string,signal?:AbortSignal)=>Promise<any>;mode:RefObject<AdminManifest['mode']>;setFailed:Setter<boolean>;setReady:Setter<boolean>
}
