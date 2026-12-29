export const releaseSteps = ['Dependency checks','Responsive evidence','Owner session','Release authority','Qualified revision','Public artifact readback'] as const
export type StepState = 'pending'|'working'|'checked'|'blocked'
export type ReleaseProgress = {phase:'checking'|'ready'|'blocked'|'publishing'|'confirmed';steps:StepState[]; message:string;url?:string}
export type LocalChecks = {compiled:boolean;responsive:boolean;signedIn:boolean;reason:string}
export function startReview(c:LocalChecks):ReleaseProgress {return {phase:'checking',steps:[c.compiled?'checked':'blocked',c.responsive?'checked':'blocked',c.signedIn?'checked':'blocked','working','pending','pending'],message:'Checking release authority…'}}
export function reviewed(s:ReleaseProgress,c:LocalChecks,available:boolean,reason:string):ReleaseProgress {
 if(s.phase!=='checking')return s
 const ready=c.compiled&&c.responsive&&c.signedIn&&available
 return {...s,phase:ready?'ready':'blocked',steps:s.steps.map((v,i)=>i===3?(available?'checked':'blocked'):v),message:!c.signedIn?'Sign in to verify release ownership.':!c.compiled||!c.responsive?(c.reason||'The current revision has unresolved checks.'):!available?reason:'Ready to request server qualification.'}
}
export function requested(s:ReleaseProgress):ReleaseProgress{return s.phase!=='ready'?s:{...s,phase:'publishing',steps:s.steps.map((v,i)=>i===4?'working':v),message:'Qualifying the exact revision…'}}
export function received(s:ReleaseProgress):ReleaseProgress{return s.phase!=='publishing'||s.steps[4]!=='working'?s:{...s,steps:s.steps.map((v,i)=>i===4?'checked':i===5?'working':v),message:'Checking the public artifact…'}}
export function blocked(s:ReleaseProgress,message:string):ReleaseProgress{return s.phase==='confirmed'?s:{phase:'blocked',steps:s.steps.map(v=>v==='working'?'blocked':v),message}}
export function readback(s:ReleaseProgress,url:string,origin:string):ReleaseProgress{
 if(s.phase!=='publishing'||s.steps[4]!=='checked'||s.steps[5]!=='working')return s
 try{const u=new URL(url);if(u.origin===origin&&u.pathname==='/'&&u.searchParams.size===1&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(u.searchParams.get('preview')??'')&&!u.hash&&!u.username&&!u.password)return {...s,phase:'confirmed',steps:s.steps.map((v,i)=>i===5?'checked':v),message:'Published',url}}catch{}
 return blocked(s,'Public artifact readback did not confirm the release.')
}
export const fraction=(s:ReleaseProgress)=>s.steps.filter(v=>v==='checked').length/releaseSteps.length
