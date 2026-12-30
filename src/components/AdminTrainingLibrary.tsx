import {useEffect,useRef,useState} from 'react'
import {AdminTrainingSchedule} from './AdminTrainingSchedule'
import {BROWSER_SKILL_IDS,SKILL_NOTES,SOURCE_PINS,demoSkillRequest,findSkill,planSkillGraph,skillCatalog,type BrowserSkillId} from '../neoSkillRegistry'
import {buildReusableRecipe,loadReusableRecipe,type ReusableRecipe} from '../neoReusableRecipe'
/** The Training branch is a view of the same recipe DAG that site Dojo invokes.
 * No source from a reference tutorial is admitted to this library. */
export function AdminTrainingLibrary({authorizeTraining}:{authorizeTraining:(signal:AbortSignal)=>Promise<boolean>}){
 const [recipes,setRecipes]=useState<Partial<Record<BrowserSkillId,ReusableRecipe>>>({}),[selected,setSelected]=useState<BrowserSkillId>('ghost-trails'),[working,setWorking]=useState<BrowserSkillId|null>(null),[status,setStatus]=useState('')
 const active=useRef<AbortController|null>(null),mounted=useRef(false)
 useEffect(()=>{mounted.current=true;const c=new AbortController();active.current=c;void Promise.all(BROWSER_SKILL_IDS.map(async id=>[id,await loadReusableRecipe(id,localStorage)] as const)).then(rows=>{if(!c.signal.aborted)setRecipes(Object.fromEntries(rows.filter(([,r])=>!!r)))});return()=>{mounted.current=false;active.current?.abort()}},[])
 async function qualify(){
  if(working)return
  const c=new AbortController();active.current=c
  const hidden=()=>{if(document.visibilityState!=='visible')c.abort()}
  document.addEventListener('visibilitychange',hidden);setWorking(selected);setStatus('')
  try{const {recipe,reused}=await buildReusableRecipe(selected,localStorage,c.signal);if(!c.signal.aborted){setRecipes(old=>({...old,[selected]:recipe}));setStatus(reused?'Retained recipe independently rechecked.':'Neo executed, verified and retained the original recipe.')}}catch(e){if(!c.signal.aborted)setStatus(e instanceof Error?e.message:'Original recipe failed.')}finally{document.removeEventListener('visibilitychange',hidden);if(mounted.current){setWorking(null);if(c.signal.aborted)setStatus('Qualification stopped; no recipe retained.')}}
 }
 const recipe=recipes[selected],graph=recipe?.graph??planSkillGraph([demoSkillRequest(selected)])
 return <section aria-label="Original reusable Neo recipes" className="space-y-3 rounded-xl border border-line p-3 text-xs">
  <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Research and Training · Recipe library</h2><span className="text-muted">{Object.keys(recipes).length}/4 retained numeric · 1 renderer available</span></div>
  <p className="text-muted">{skillCatalog.length} indexed tutorial references · 0 full tutorials verified. Original independent recipes only.</p>
  <div className="flex flex-wrap gap-1">{BROWSER_SKILL_IDS.map(id=><button key={id} type="button" disabled={!!working} aria-pressed={selected===id} onClick={()=>{setSelected(id);setStatus('')}} className={'min-h-8 rounded-lg border border-line px-2 '+(selected===id?'bg-white/10':'text-muted')}>{findSkill(id)?.title??id}{recipes[id]?' · retained':''}</button>)}</div>
  <p>{SKILL_NOTES[selected]}</p><p className="text-muted">{selected==='ghost-trails'?'Original hero-trace renderer available; each site independently compiles its application.':'Numeric only; website renderer not qualified.'}</p>
  <ol className="space-y-1" aria-label="Exact recipe dependency graph">{graph.map(node=><li key={node.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-white/[.035] px-2 py-1.5"><code className="break-all">{node.id}{node.deps.length?' ← '+node.deps.join(', '):''}</code><span className="text-muted">{recipe?'Verified':working===selected?'Checking':'Pending'}</span></li>)}</ol>
  <button type="button" disabled={!!working} onClick={()=>void qualify()} className="min-h-9 rounded-lg bg-white px-3 font-medium text-black disabled:opacity-40">{working===selected?'Neo working…':recipe?'Recheck retained recipe':'Qualify original recipe'}</button>{status&&<p role="status">{status}</p>}
  <AdminTrainingSchedule key={selected} id={selected} qualified={!!recipe} authorize={authorizeTraining}/>
  <details><summary>Source and receipt</summary><p className="break-all text-muted">OurStudio original · SHA-256 {SOURCE_PINS[selected]}</p>{recipe&&<p className="break-all">Recipe {recipe.recipeDigest}<br/>Worker {recipe.receipt.instanceId}<br/>Receipt {recipe.receipt.receiptHash}</p>}</details>
 </section>
}
