import {ExternalLink} from 'lucide-react'
import type {BrowserSourceCandidate} from '../browserSystemSource'
import type {OwnerSourceJob,OwnerSourceJobState} from '../useOwnerSourceJob'

export function OwnerSourceJobLinks({state}:{state:OwnerSourceJobState}){
 const run=state.run
 return <>{run?.url&&<a href={run.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">View verified run <ExternalLink size={12}/></a>}{run?.state==='candidate-branch-verified'&&run.branch&&<a href={'https://github.com/wwwourstudio/ourstudio-3/tree/'+run.branch} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-1 underline">View candidate branch <ExternalLink size={12}/></a>}</>
}
/** The only compile action, rendered after exact source and checkpoint admission. */
export function OwnerCiSourcePanel({candidate,job}:{candidate:BrowserSourceCandidate;job:OwnerSourceJob}){
 const state=job.state,matching=state?.candidateId===candidate.id,terminal=state?.run?.state==='candidate-branch-verified'||state?.run?.state==='checks-failed',blocked=!!state&&!matching&&(state.busy||state.attempted&&!terminal)
 return <div aria-label="Cloud source verification" className="space-y-2 border-t border-line pt-3 text-xs">
  {matching&&state&&<p role="status" className="text-muted">{state.message}</p>}
  {blocked&&<p className="text-muted">Finish or check the existing source request first.</p>}
  {!blocked&&(!matching||!state?.attempted)&&<button type="button" className="inline-flex items-center rounded-lg border border-line px-3 py-2" onClick={()=>job.start(candidate)}>Compile and create candidate branch</button>}
  {state?.run&&!state.busy&&!terminal&&<button type="button" className="rounded-lg border border-line px-3 py-2" onClick={job.check}>Check progress</button>}
  {matching&&state&&<OwnerSourceJobLinks state={state}/>}
 </div>
}
