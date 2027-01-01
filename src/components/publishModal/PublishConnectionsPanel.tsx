import {Download} from 'lucide-react'
import {PublishProviderConnections} from '../PublishProviderConnections'
import type {PublishModalProps} from './publishModalTypes'
import type {PublishModalModel} from './usePublishModal'
export function PublishConnectionsPanel({model,props}:{model:Pick<PublishModalModel,'scope'|'connectionsDetails'|'siteWordmark'|'displayName'|'releaseCompiled'|'responsiveVerified'|'authorityStatus'>;props:Pick<PublishModalProps,'authUser'|'projectId'|'onClose'|'onSignIn'|'site'|'exporting'|'onDownloadHtml'>}){
 const {scope,connectionsDetails,siteWordmark,displayName,releaseCompiled,responsiveVerified,authorityStatus}=model
 const {authUser,projectId,onClose,onSignIn,site,exporting,onDownloadHtml}=props
 return (
<>            <PublishProviderConnections key={scope} user={authUser} projectId={projectId} onSignIn={()=>{onClose();void onSignIn()}}/>
            <details ref={connectionsDetails} className="border-y border-white/10 py-2">
              <summary className="cursor-pointer py-2 text-xs text-white/75">Connections & checks</summary>
              <div className="space-y-3 pb-2 text-[11px] text-white/60">
                <div><p className="font-medium text-white/80">{site.title||siteWordmark||displayName}</p>{site.subtitle&&<p className="mt-1 break-words">{site.subtitle}</p>}</div>
                <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-b border-white/10 pb-3"><dt>Hosting</dt><dd>Unverified</dd><dt>Domain</dt><dd>Optional · unverified</dd><dt>Repository source</dt><dd>Unverified</dd><dt>Database</dt><dd>Unverified</dd><dt>Other connections</dt><dd>Unverified</dd></dl>
                <dl className="grid grid-cols-[1fr_auto] gap-y-2"><dt>Dependencies</dt><dd>{releaseCompiled?'Checked':'Pending'}</dd><dt>Responsive evidence</dt><dd>{responsiveVerified?'Checked':'Pending'}</dd><dt>Owner</dt><dd>{authUser?'Signed in':'Sign in required'}</dd><dt>Release authority</dt><dd>{authorityStatus==='available'?'Available':authorityStatus==='checking'?'Checking':'Unavailable'}</dd></dl>
                <button type="button" disabled={exporting} onClick={()=>void onDownloadHtml()} className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-white/70 hover:bg-white/[.08]"><Download className="size-3.5"/>{exporting?'Preparing…':'Download'}</button>

              </div>
            </details>

</>
 )
}
