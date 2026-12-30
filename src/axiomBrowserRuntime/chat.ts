import type {BrowserAxiomRequest} from './runtime'
import {runBrowserDojoTasks} from './dojo'
const pin='c2cbb6109e4cbb66a634839ea9ac7df28638344c'
const prefix=/^(?:run\s+)?(?:dojo|axiom)\s+(?:local\s+)?(math|rust|jepa|vision)\s*:\s*(.*)$/is
export const specialistHelp='Run on-device Axiom from Dojo: “Dojo math: [goal]”, “Dojo rust: [question]”, “Dojo JEPA: [six measured values]”, or “Dojo vision: [64 pixels]”. Sending one of these commands runs the pinned model on this device; WebGPU when available, CPU otherwise. No external inference. No learned website-generation head is installed (dependency axiom.website_plan is unavailable). Website editing uses the separate deterministic graph engine.'
export function isAxiomChatCommand(text:string){return /^(?:(?:run\s+)?(?:dojo|axiom)\s+(?:local\s+)?(?:math|rust|jepa|vision)\s*:|(?:dojo|axiom)\s+(?:model|capabilities|help|website model)\s*[?!.]?$)/i.test(text)}
export function parseAxiomChatCommand(text:string):BrowserAxiomRequest|null{
 const m=prefix.exec(text);if(!m)return null
 const kind=m[1].toLowerCase(),body=m[2].trim()
 if(!body||new TextEncoder().encode(body).byteLength>4096)return null
 if(kind==='math')return {kind:'math_proposal',goal:body}
 if(kind==='rust')return {kind:'rust_proposal',question:body}
 let values:unknown;try{values=JSON.parse(body)}catch{return null}
 if(!Array.isArray(values)||values.length!==(kind==='jepa'?6:64)||values.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1))return null
 return kind==='jepa'?{kind:'teacher_plan',state:values}:{kind:'vision_reconstruct',pixels:values}
}
export type AxiomChatReceipt={schema:'ourstudio.dojo.axiom-chat.v1';sourceCommit:string;backend:'wasm-cpu'|'webgpu-verified';requestKind:BrowserAxiomRequest['kind'];result:Record<string,unknown>;authority:'proposal-only';productionAuthorized:false;siteChanged:false}
export function validAxiomChatReceipt(x:unknown):x is AxiomChatReceipt{
 if(!x||typeof x!=='object')return false;const r=x as AxiomChatReceipt
 return r.schema==='ourstudio.dojo.axiom-chat.v1'&&r.sourceCommit===pin&&['wasm-cpu','webgpu-verified'].includes(r.backend)&&['teacher_plan','math_proposal','rust_proposal','vision_reconstruct'].includes(r.requestKind)&&r.authority==='proposal-only'&&r.productionAuthorized===false&&r.siteChanged===false&&r.result?.sourceCommit===pin&&r.result.backend===r.backend&&r.result.productionAuthorized===false&&r.result.verified===false&&(r.result.status==='proposal'||r.result.status==='reconstructed')
}
export async function runAxiomChat(request:BrowserAxiomRequest,isCurrent:()=>boolean):Promise<AxiomChatReceipt>{
 let rows:Awaited<ReturnType<typeof runBrowserDojoTasks>>
 try{rows=await runBrowserDojoTasks([{nodeId:'dojo-chat-specialist',request}],{deviceConsent:true,preferGpu:true,isCurrent})}
 catch(e){throw Error('Axiom dependency '+request.kind+' did not run: '+(e instanceof Error?e.message:'local runtime failed')+'. No alternate model was invoked.')}
 const result=rows[0].result
 const receipt={schema:'ourstudio.dojo.axiom-chat.v1',sourceCommit:result.sourceCommit,backend:result.backend,requestKind:request.kind,result,authority:'proposal-only',productionAuthorized:false,siteChanged:false} as AxiomChatReceipt
 if(!validAxiomChatReceipt(receipt))throw Error('Installed Axiom did not return a supported model result.')
 return receipt
}
export function axiomChatReply(r:AxiomChatReceipt){
 const result=r.result,backend=r.backend==='wasm-cpu'?'WASM CPU':'verified WebGPU'
 let answer:string
 switch(r.requestKind){
 case 'teacher_plan':answer='The JEPA curriculum head proposes '+String(result.subject)+' as the next subject.';break
 case 'math_proposal':answer='The math head proposes the Lean tactic '+String(result.tactic)+'. This is not a proof.';break
 case 'rust_proposal':answer='The Rust head proposes '+String(result.routine)+'. Source is a proposal, not executed or compiled.';break
 case 'vision_reconstruct':answer='The vision head reconstructed an 8×8 pixel estimate; inferred pixels are not ground truth.';break
 }
 return answer+' Ran the pinned canonical Axiom model locally on '+backend+'. No draft changes.'
}
