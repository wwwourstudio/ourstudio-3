import type {SourceProjectElement} from '../sourceProjectGraph'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import type {Row} from './AdminDojoPresentation'
/** Pure current-context composer suggestions. Pills only prefill input. */
export function protectedDojoSuggestions(ownerGraphUser:boolean,selectedSourceElement:SourceProjectElement|undefined,liveFault:string|undefined,moduleGraph:SourceModuleGraph|null,rows:Row[]){
 const nextPrompts:{label:string;prompt:string}[]=[]
 const suggest=(label:string,prompt=label)=>{if(!nextPrompts.some(p=>p.prompt===prompt))nextPrompts.push({label,prompt})}
 if(ownerGraphUser){
  const literal=selectedSourceElement?.textValue,classes=selectedSourceElement?.classValue
  if(literal&&literal.length<=100&&!/[\r\n"]/.test(literal))suggest('Edit selected text','Change the label "'+literal+'" to ""')
  if(classes&&classes.length<=220&&!/[\r\n"]/.test(classes))suggest('Edit selected style','Change the className "'+classes+'" to ""')
  if(liveFault)suggest('Repair broken leaf')
  if(!moduleGraph)suggest('Audit source code')
  else{
   suggest('Plan entire source graph');suggest('Open dependency map','Open the dependency map');suggest('Show to-do','Open the to-do list')
   const diagnostic=rows.slice().reverse().find(r=>r.sourceDiagnostics)?.sourceDiagnostics
   const missing=diagnostic?.diagnostics.find(d=>d.repair==='relative-import')
   if(missing)suggest('Repair unresolved import','Fix the unresolved import in '+missing.path)
   suggest('Audit source code')
  }
  suggest('Add graph branch','Add branch ');suggest('Create dependency graph','Create graph: ');suggest('Workflow library','Show workflow library');suggest('Audit dependency graph');suggest('Show engineering notes');suggest('Audit GitHub')
  suggest('Add New Features','Add task: ')
 }else{['Platform status','Compiler status','Release status','Hosting status'].forEach(q=>suggest(q))}
 return nextPrompts
}
