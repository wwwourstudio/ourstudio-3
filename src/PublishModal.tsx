import './components/PublishPresentation.css'
import {PublishingDrawerFrame} from './components/ReleaseProgressPanel'
import {PublishSetupPanel} from './components/publishModal/PublishSetupPanel'
import {PublishConnectionsPanel} from './components/publishModal/PublishConnectionsPanel'
import {PublishedLinksPanel} from './components/publishModal/PublishedLinksPanel'
import {PublishPrimaryDock} from './components/publishModal/PublishPrimaryDock'
import {PublishWorkflowPanel} from './components/publishModal/PublishWorkflowPanel'
import {usePublishModal} from './components/publishModal/usePublishModal'
import type {PublishModalProps} from './components/publishModal/publishModalTypes'
export type {PublishLocalFix} from './components/publishModal/publishModalTypes'
export {proposedPlatformLink} from './components/publishModal/publishQualification'

/** Shared publish drawer: only orchestrates reusable views, exact release logic
 * stays in the independently qualified operation modules. */
export function PublishModal(props:PublishModalProps){
 const model=usePublishModal(props)
 if(!model)return null
 const {startInConnections,versionLabel}=props
 const {dlg,close,working,keepFocus,workflow,notice,error}=model
 return <PublishingDrawerFrame dialogRef={dlg} label={startInConnections?'Site connections':'Publish site'} heading={startInConnections?'Site connections':'Publish '+versionLabel} onClose={close} busy={working.current} onKeyDown={keepFocus}>
  {workflow?<PublishWorkflowPanel model={model} props={props}/>:<>
   <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-4 py-3">
    <PublishSetupPanel model={model} props={props}/>
    <PublishConnectionsPanel model={model} props={props}/>
    <PublishedLinksPanel model={model} props={props}/>
    {notice&&!error&&<p className="text-xs text-white/65">{notice}</p>}
    {error&&<p role="alert" className="text-xs text-white/75">{error}</p>}
   </div>
   <PublishPrimaryDock model={model} props={props}/>
  </>}
 </PublishingDrawerFrame>
}
