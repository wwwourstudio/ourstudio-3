import {getActivePage,type Site,type SelectedElement,type AbTargetScope} from './builderData'
import {buildElementGraph,findGraphInstances,type ElementGraph} from './elementGraph'
import {selectedElementRole} from './selectedElementRole'
import {planDojoGraphEdit,verifyDojoGraphResult,verifyDojoGraphRenderer,type GraphEditPlan,type GraphEditExecution} from './dojoGraphEdit'
import {copyScope} from './localCopyEdit'
import {runDojoGraphEdit} from './dojoGraphEditClient'
export type PairProposal={title:string;plan:GraphEditPlan}
export type GraphPairPlan={scope:AbTargetScope;a:PairProposal;b:PairProposal}
export type GraphPairDecision={plan:GraphPairPlan;reason?:never}|{plan?:never;reason:string}
export type GraphPairReceipt={recipe:'ourstudio.dojo.graph-pair.v1';a:GraphEditExecution;b:GraphEditExecution;scope:AbTargetScope;learnedModel:false}
export type GraphPairOption={title:string;summary:string;site:Site}
const blocked=(reason:string):GraphPairDecision=>({reason})
export const isGraphPairRequest=(text:string)=>/^(?:a\s*\/\s*b(?: ai builder| comparison| test)?|compare (?:two )?(?:site |brand )?accent colors|compare (?:two )?(?:selected element )?(?:design|style) options|show (?:me )?(?:two )?(?:a\/b|alternate) (?:design|style) options)[?!.]*$/i.test(text.trim())
const choose=(values:string[],current:unknown)=>values.filter(v=>v!==String(current??'')).slice(0,2)
const title=(key:string,value:string)=>({fontSize:'Type size',borderRadius:'Corner radius',padding:'Section spacing',textAlign:'Alignment',opacity:'Opacity'}[key]??key)+' · '+value
function accentChoices(accent:string){const raw=/^#[0-9a-f]{6}$/i.test(accent)?accent.slice(1):'356a64',rgb=[0,2,4].map(i=>parseInt(raw.slice(i,i+2),16)),shade=(target:number,ratio:number)=>'#'+rgb.map(v=>Math.round(v+(target-v)*ratio).toString(16).padStart(2,'0')).join('');return choose([shade(0,.25),shade(255,.27),'#1b5e6a','#9a623e'],accent.toLowerCase())}
export function planGraphPair(site:Site,selection:readonly SelectedElement[],graph:ElementGraph=buildElementGraph(site)):GraphPairDecision{
 const page=getActivePage(site),scope:AbTargetScope={pageId:page.id,pageName:page.name,sectionLabel:page.name}
 if(site.buildPhase==='awaiting-clarification')return blocked('First build an actual draft graph before comparing styles.')
 if(selection.length>1)return blocked('The pair must resolve one exact rendered leaf. Select one element instead of a group.')
 if(!selection.length){const [a,b]=accentChoices(site.accent);const ap=planDojoGraphEdit(site,[],'Set accent color to '+a,graph)?.plan,bp=planDojoGraphEdit(site,[],'Set accent color to '+b,graph)?.plan;if(!ap||!bp)return blocked('The active draft does not expose a qualified site accent token.');return {plan:{scope:{...scope,sectionLabel:'Site accent · all pages'},a:{title:'Deeper accent · '+a,plan:ap},b:{title:'Lighter accent · '+b,plan:bp}}}}
 const item=selection[0],id=item.id,here=findGraphInstances(graph,id,page.id),all=findGraphInstances(graph,id)
 if(here.length!==1||all.length!==1)return blocked('Leaf '+id+' is shared or ambiguous across pages. Choose one unique page element, or request the site accent A/B comparison.')
 const role=selectedElementRole(graph,item,page.id),tag=item.tag.toLowerCase(),style=site.styles[id]??{}
 let key:string,values:string[]
 if(role==='text'||role==='link'){
  key='fontSize';const px=/^(\d+(?:\.\d+)?)px$/.exec(style.fontSize??'');const basis=px?Number(px[1]):tag==='h1'?56:/^h[2-6]$/.test(tag)?32:18;
  values=[Math.max(10,Math.min(128,Math.round(basis*.8))),Math.max(10,Math.min(128,Math.round(basis*1.2))),24,40].map(n=>n+'px')
 }else if(['button','image','video'].includes(role)){key='borderRadius';values=['8px','24px','0px','40px']}
 else if(['section','container'].includes(role)){key='padding';values=['24px','48px','16px','64px']}
 else return blocked('Leaf '+id+' has no qualified type, corner or spacing recipe. Its exact renderer role could not be resolved.')
 const [a,b]=choose([...new Set(values)],(style as Record<string,unknown>)[key]),property=key==='fontSize'?'font size':key==='borderRadius'?'border radius':'padding'
 const ap=planDojoGraphEdit(site,[item],'Set it '+property+' to '+a,graph)?.plan,bp=planDojoGraphEdit(site,[item],'Set it '+property+' to '+b,graph)?.plan
 if(!ap||!bp)return blocked('Leaf '+id+' does not expose two independently writable '+property+' alternatives in this graph.')
 return {plan:{scope:{...scope,sectionLabel:item.label+' · '+page.name,allowedElementIds:[id]},a:{title:title(key,a),plan:ap},b:{title:title(key,b),plan:bp}}}
}
export async function runGraphPair(site:Site,plan:GraphPairPlan,projectId:string,revision:number,owner:string|null,signal?:AbortSignal){
 // Local Matrix grants one compute lease at a time. Both isolated Neo leaves
 // execute against the identical base; neither candidate is committed here.
 const a=await runDojoGraphEdit(site,plan.a.plan,projectId,revision,owner,signal)
 if(signal?.aborted)throw Error('A/B comparison cancelled. Your draft is unchanged.')
 const b=await runDojoGraphEdit(site,plan.b.plan,projectId,revision,owner,signal)
 if(a.execution.candidateDigest===b.execution.candidateDigest)throw Error('Two distinct graph candidates could not be verified.')
 const receipt:GraphPairReceipt={recipe:'ourstudio.dojo.graph-pair.v1',scope:plan.scope,a:a.execution,b:b.execution,learnedModel:false}
 return {receipt,a:{title:plan.a.title,summary:'Exact local Neo style candidate',site:a.site},b:{title:plan.b.title,summary:'Exact local Neo style candidate',site:b.site}}
}
export async function verifyGraphPair(base:Site,receipt:GraphPairReceipt,a:GraphPairOption,b:GraphPairOption,projectId:string,revision:number,owner:string|null){
 try{if(receipt.recipe!=='ourstudio.dojo.graph-pair.v1'||receipt.learnedModel!==false||receipt.scope.pageId!==getActivePage(base).id||receipt.a.candidateDigest===receipt.b.candidateDigest)return false
 const scope=await copyScope(base,projectId,revision,owner)
 const opts=[[receipt.a,a],[receipt.b,b]] as const
 for(const [e,option] of opts){if(e.recipe!=='ourstudio.dojo.graph-edit.v1'||!e.graphVerified||!e.rendererChecked||e.learnedModel!==false||JSON.stringify(e.scope)!==JSON.stringify(scope)||!['style','accent'].includes(e.plan.kind))return false; if(e.plan.kind==='style'&&(e.plan.shared||receipt.scope.allowedElementIds?.length!==1||receipt.scope.allowedElementIds[0]!==e.plan.id))return false;if(e.plan.kind==='accent'&&receipt.scope.allowedElementIds?.length)return false;const result={scope,plan:e.plan,candidate:option.site,candidateDigest:e.candidateDigest,resultDigest:e.resultDigest};if(!await verifyDojoGraphResult({scope,site:base,plan:e.plan},result)||!verifyDojoGraphRenderer(base,option.site,e.plan))return false}
 return receipt.a.plan.kind===receipt.b.plan.kind&&(receipt.a.plan.kind!=='style'||receipt.b.plan.kind==='style'&&receipt.a.plan.key===receipt.b.plan.key&&receipt.a.plan.id===receipt.b.plan.id)
 }catch{return false}
}
