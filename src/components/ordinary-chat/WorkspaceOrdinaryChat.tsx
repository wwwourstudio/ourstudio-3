import {ProjectChatControls} from '../ProjectChatSurface'
import {WorkspaceOrdinaryTranscript,type TranscriptScope} from './WorkspaceOrdinaryTranscript'
import {WorkspaceOrdinaryTools,type ToolsScope} from './WorkspaceOrdinaryTools'
import {WorkspaceOrdinaryComposer,type ComposerScope} from './WorkspaceOrdinaryComposer'
export type OrdinaryChatScope=TranscriptScope & ToolsScope & ComposerScope
/** Shared ordinary chat surface; protected system chat is still selected by the workspace boundary. */
export function WorkspaceOrdinaryChat({scope}:{scope:OrdinaryChatScope}){
 return <><WorkspaceOrdinaryTranscript scope={scope}/><ProjectChatControls><WorkspaceOrdinaryTools scope={scope}/><WorkspaceOrdinaryComposer scope={scope}/></ProjectChatControls></>
}
