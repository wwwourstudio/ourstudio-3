import {useEffect,useRef,useState} from 'react'
import type {User} from 'firebase/auth'
import {ExternalLink,Github,Loader2} from 'lucide-react'
import {checkReleaseAuthority} from '../releaseClient'
import {githubConnectionStatus,listGitHubRepos,selectGitHubRepo,type GithubRepoMetadata} from '../githubConnectionClient'

/** A provider's global status is not an owner/project connection receipt. */
export function PublishProviderConnections({user,projectId,onSignIn}:{user:User|null;projectId:string;onSignIn:()=>void}){
 const [firebaseOpen,setFirebaseOpen]=useState(false),[firebaseStatus,setFirebaseStatus]=useState('')
 const [githubOpen,setGithubOpen]=useState(false),[repositories,setRepositories]=useState<GithubRepoMetadata[]>([]),[repo,setRepo]=useState(''),[githubStatus,setGithubStatus]=useState(''),[busy,setBusy]=useState(false)
 const generation=useRef(0)
 useEffect(()=>{generation.current++;setFirebaseOpen(false);setFirebaseStatus('');setGithubOpen(false);setRepositories([]);setRepo('');setGithubStatus('');setBusy(false);return()=>{generation.current++}},[projectId,user?.uid])
 async function github(){if(!user){onSignIn();return}const request=++generation.current;setGithubOpen(true);setBusy(true);setRepositories([]);setGithubStatus('Checking repository access…');try{
  if(await githubConnectionStatus()!=='available'){if(request===generation.current)setGithubStatus('GitHub authorization unavailable.');return}
  const rows=await listGitHubRepos(user,projectId)
  if(request!==generation.current)return
  setRepositories(rows);setRepo(rows[0]?rows[0].installationId+':'+rows[0].id:'');setGithubStatus(rows.length?'Select an authorized repository.':'No authorized repository for this site.')
 }catch(err){if(request===generation.current)setGithubStatus(err instanceof Error?err.message:'Repository access unavailable.')}finally{if(request===generation.current)setBusy(false)}}
 async function select(){if(!user||busy)return;const row=repositories.find(r=>r.installationId+':'+r.id===repo);if(!row)return;const request=++generation.current;setBusy(true);try{const result=await selectGitHubRepo(user,projectId,row.installationId,row.id);if(request===generation.current){setGithubStatus(result.repository.fullName+' · metadata verified');setRepositories([])}}catch(err){if(request===generation.current)setGithubStatus(err instanceof Error?err.message:'Repository selection unavailable.')}finally{if(request===generation.current)setBusy(false)}}
 async function recheck(){const request=generation.current;setFirebaseStatus('Checking release service…');const result=await checkReleaseAuthority();if(request===generation.current)setFirebaseStatus(result.configured?'Release service available. Owner Firebase approval still required.':'Owner Firebase connection unavailable.')}
 return <section aria-label="Publishing providers" className="space-y-1 border-y border-white/10 py-2">
  <div className="flex min-w-0 items-center justify-between gap-2 py-1"><span className="text-xs font-medium">Firebase</span><button type="button" aria-expanded={firebaseOpen} onClick={()=>setFirebaseOpen(v=>!v)} className="min-h-8 rounded-md bg-white/[.08] px-2.5 text-[11px] hover:bg-white/10">Connect Firebase</button></div>
  {firebaseOpen&&<div className="space-y-2 rounded-md bg-white/[.04] p-2.5 text-[11px] text-white/65"><p>Open your own project. Owner hosting authorization must be configured before publishing.</p><a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer" className="flex min-h-8 items-center gap-1.5 text-white/90"><ExternalLink size={12}/>Firebase console</a><button type="button" onClick={()=>void recheck()} className="min-h-8 rounded bg-white/[.08] px-2 text-white/85">Check release connection</button>{firebaseStatus&&<p role="status">{firebaseStatus}</p>}</div>}
  <div className="flex min-w-0 items-center justify-between gap-2 py-1"><span className="flex items-center gap-1.5 text-xs font-medium"><Github size={13}/>GitHub</span><button type="button" disabled={busy} aria-expanded={githubOpen} onClick={()=>void github()} className="flex min-h-8 items-center gap-1.5 rounded-md bg-white/[.08] px-2.5 text-[11px] hover:bg-white/10 disabled:opacity-45">{busy&&<Loader2 className="size-3 animate-spin"/>}Connect GitHub</button></div>
  {githubOpen&&<div className="space-y-2 rounded-md bg-white/[.04] p-2.5 text-[11px] text-white/65"><p role="status" className="break-words">{githubStatus}</p>{repositories.length>0&&<><label className="block">Repository<select value={repo} disabled={busy} onChange={e=>setRepo(e.target.value)} className="mt-1 block w-full rounded bg-[#222] p-2 text-white">{repositories.map(row=><option key={row.installationId+':'+row.id} value={row.installationId+':'+row.id}>{row.fullName}</option>)}</select></label><button type="button" onClick={()=>void select()} disabled={busy||!repo} className="min-h-8 rounded bg-white/[.1] px-2.5 text-white disabled:opacity-40">Select repository</button></>}<p>Repository metadata only. Source write access is not verified.</p></div>}
 </section>
}
