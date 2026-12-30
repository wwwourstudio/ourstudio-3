import {useState,useEffect} from 'react'
import {VerifiedMotionPreview} from './VerifiedMotionPreview'
import {MOTION_IDS,prepareMotionDraft,requestMotionDraft,type MotionId,type MotionDraft,type LocalApproval,type MotionScope,type HexColor} from './registry'
import {verifyOwnerLocalSession} from '../../localMotionClient'
import {currentOwnerLocalSession} from '../../localMotionSession'
import type {LocalMotionRevision} from '../../localMotionReceipt'
export function LocalReviewedMotionPanel({revision}:{revision:LocalMotionRevision}){
 const [choice,setChoice]=useState<MotionId|null>(null),[words,setWords]=useState(''),[compute,setCompute]=useState(false),[preview,setPreview]=useState<{draft:MotionDraft;scope:MotionScope;approval:LocalApproval}|null>(null),[status,setStatus]=useState('')
 useEffect(()=>{if(!preview)return;let mounted=true;const timer=window.setInterval(()=>void verifyOwnerLocalSession(revision).then(ok=>{if(mounted&&!ok)setPreview(null)}),5000);return()=>{mounted=false;window.clearInterval(timer)}},[preview,revision])
 const validHex=(v:unknown,fallback:HexColor):HexColor=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v as HexColor:fallback
 async function run(){
  setPreview(null);setStatus('')
  const session=await currentOwnerLocalSession(revision)
  if(!session||!choice){setStatus('Pair this exact local draft before reviewing a capability.');return}
  const scope={ownerId:session.ownerId,projectId:revision.projectId,revision:revision.version}
  const approval:LocalApproval={...scope,permission:'local-preview',approvedDeviceCompute:compute&&choice===MOTION_IDS[0]}
  const site=JSON.parse(revision.serializedSite)
  const accent=validHex(site.accent,'#777777')
  const values=choice===MOTION_IDS[0]?{seed:17,colors:[accent,'#171717','#b0b0b0','#eeeeee'] as [HexColor,HexColor,HexColor,HexColor],stroke:7,combine:0 as const,blend:0 as const,stage:0,animate:compute}:{words:words.trim().split(/\s+/) as [string,string,string,string,string],surface:'#171717' as HexColor,text:'#ffffff' as HexColor,duration:700,ambient:false}
  const checked=prepareMotionDraft(requestMotionDraft(choice,scope,values),scope,approval)
  if(!checked.ok){setStatus(checked.reason);return}
  setPreview({draft:checked.draft,scope,approval})
 }
 return <div className="mt-3 space-y-2 text-xs"><p className="text-muted">Reviewed local visual previews · not canonical Dojo execution</p><div className="flex flex-wrap gap-2">{MOTION_IDS.map((id,i)=><button type="button" key={id} className="rounded-lg bg-white/10 px-3 py-2" onClick={()=>{setChoice(id);setPreview(null);setCompute(false)}}>{i===0?'Organic ink':'Kinetic type'}</button>)}</div>{choice&&<div className="space-y-2">{choice===MOTION_IDS[0]?<label className="flex gap-2"><input type="checkbox" checked={compute} onChange={e=>{setCompute(e.target.checked);setPreview(null)}}/>Enable local graphics compute for this preview</label>:<label className="block">Five words for the preview<input aria-label="Kinetic preview words" className="mt-1 w-full rounded-lg bg-white/10 p-2" value={words} onChange={e=>{setWords(e.target.value);setPreview(null)}}/></label>}<button type="button" className="rounded-lg bg-white px-3 py-2 text-black" onClick={()=>void run()}>Preview reviewed effect</button></div>}{status&&<p role="status">{status}</p>}{preview&&<VerifiedMotionPreview {...preview}/>}</div>
}
