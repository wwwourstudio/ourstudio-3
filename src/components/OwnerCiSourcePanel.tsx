import {ExternalLink} from 'lucide-react'
import type {SourceLabelRequest} from '../dojoSourceLabelRequest'
import {matchingOwnerCiRecipe,ownerCiLabelRecipe,ownerCiWorkflowUrl} from '../ownerSourceCi'
/** Mount only inside the authenticated protected source controller. This is an honest
 * fallback until an owner-scoped GitHub Actions dispatch authority exists. */
export function OwnerCiSourcePanel({request}:{request?:SourceLabelRequest|null}){
 const supported=!request||Boolean(matchingOwnerCiRecipe(request))
 return <section aria-label="Cloud source verification" className="rounded-xl border border-line bg-panel p-4 text-sm"><h2 className="font-semibold">Verify source in GitHub</h2><p className="mt-1 text-xs text-muted">One supported label change can be verified without a Mac. It does not publish or create a branch.</p><p className="mt-2">{ownerCiLabelRecipe.before} → {ownerCiLabelRecipe.after}</p>{supported?<><p className="mt-2 text-xs text-muted">Not started. Automatic GitHub connection is not authorized yet. Review the exact check on GitHub.</p><a href={ownerCiWorkflowUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2">Open GitHub verification <ExternalLink size={12}/></a></>:<p className="mt-2 text-xs text-muted">This request is outside the supported cloud check. No execution started.</p>}</section>
}
