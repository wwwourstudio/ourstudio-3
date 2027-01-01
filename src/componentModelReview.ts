import {GRAPH_OPERATION_CATALOG,type GraphOperationRequest} from './graphOperationCatalog'
import {modelModulePath,componentModelPathOccupied,validComponentModelGoal,validComponentModelImporterId,validComponentModelIntent,type ComponentModelGoal,type ComponentModelRow} from './componentModelSynthesis'
import {validSourceModuleGraph,type SourceModuleGraph} from './sourceModuleGraph'
import {newModulePath} from './sourceModuleCreationPath'

export type ComponentModelRowDraft={key:number;kind:ComponentModelRow['kind'];id:string;label:string;field:string;fallback:string;whenTrue:string;whenFalse:string}
export type ComponentModelDraft={name:string;heading:string;rows:ComponentModelRowDraft[];importerId:string}
export type ComponentModelImporter={id:string;path:string;start:0;end:number}
export type ComponentModelImporterInventory={revision:string;tree:string;options:ComponentModelImporter[];occupied:ReadonlySet<string>}
export type ComponentModelRunRequest=Extract<GraphOperationRequest,{kind:'graph-operation-run'}>
export type ComponentModelReviewBinding={scopeKey:string;sourceRevision:string;sourceTree:string}
export type ComponentModelReview={binding:ComponentModelReviewBinding;request:ComponentModelRunRequest;goal:ComponentModelGoal;importer:ComponentModelImporter;creationPath:string}

export const blankComponentModelRow=(key:number):ComponentModelRowDraft=>({key,kind:'text',id:'',label:'',field:'',fallback:'',whenTrue:'',whenFalse:''})
export const blankComponentModelDraft=():ComponentModelDraft=>({name:'',heading:'',rows:[blankComponentModelRow(0)],importerId:''})

/** Exact authorized graph only. The picker never accepts a free-form source
 * path, guesses an importer or grants permission to read/edit its source. */
export function componentModelImporters(graph:SourceModuleGraph|null):ComponentModelImporterInventory|null{
 if(!validSourceModuleGraph(graph))return null
 const options:ComponentModelImporter[]=[]
 for(const file of graph.files){
  if(file.syntax!=='parsed'||!file.regions?.length||file.regions[0].start!==0)continue
  const id='source-region:'+file.path+':0'
  if(!validComponentModelImporterId(id))continue
  const first=file.regions[0]
  // The validated graph guarantees unique paths and a contiguous partition.
  // Read its first range directly rather than rescanning every graph function.
  if(first.end<=0)continue
  options.push({id,path:file.path,start:0,end:first.end})
 }
 options.sort((a,b)=>a.path.localeCompare(b.path))
 return {revision:graph.revision,tree:graph.tree,options,occupied:new Set([...graph.files,...(graph.inventory??[])].map(f=>f.path.toLowerCase()))}
}

const identifier=(s:string)=>/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(s)&&!['constructor','prototype','__proto__'].includes(s)
const plain=(s:string,max=160)=>s.length>0&&s.length<=max&&s.trim()===s&&!/[\x00-\x1f\x7f]/.test(s)

/** Form validation describes missing inputs in plain language. The real typed
 * synthesis validator is the final gate; display helpers cannot broaden it. */
export function componentModelDraftReview(draft:ComponentModelDraft,inventory:ComponentModelImporterInventory|null,scopeKey:string):{errors:string[];review:ComponentModelReview|null}{
 const errors:string[]=[]
 if(!/^[A-Z][A-Za-z0-9]{0,39}$/.test(draft.name)||!newModulePath('src/components/'+draft.name+'.ts'))errors.push('Enter a new component name (starts with a capital letter; letters and numbers only, up to 40).')
 if(!plain(draft.heading))errors.push('Enter the heading (1–160 characters, one line).')
 if(draft.rows.length<1||draft.rows.length>16)errors.push('Add between 1 and 16 rows.')
 const ids=new Set<string>(),fields=new Map<string,ComponentModelRow['kind']>()
 for(const [index,row] of draft.rows.entries()){
  const prefix='Row '+(index+1)+': '
  if(!['text','count','state'].includes(row.kind))errors.push(prefix+'select a valid row type.')
  if(!identifier(row.id))errors.push(prefix+'enter a short row ID (letters, numbers or underscores, begins with a letter).')
  else if(ids.has(row.id.toLowerCase()))errors.push(prefix+'row ID must be unique.')
  if(!plain(row.label,100))errors.push(prefix+'enter a label (1–100 characters).')
  if(!identifier(row.field))errors.push(prefix+'enter a valid data field name.')
  else if(fields.has(row.field)&&fields.get(row.field)!==row.kind)errors.push(prefix+'that data field already uses a different type.')
  if(row.kind==='state'){if(!plain(row.whenTrue)||!plain(row.whenFalse))errors.push(prefix+'enter both true and false display labels.')}
  else if(!plain(row.fallback))errors.push(prefix+'enter the fallback display text.')
  ids.add(row.id.toLowerCase());fields.set(row.field,row.kind)
 }
 const goal:ComponentModelGoal={schema:'ourstudio.component-model-goal.v1',name:draft.name,heading:draft.heading,rows:draft.rows.map(({kind,id,label,field,fallback,whenTrue,whenFalse})=>kind==='state'?{kind,id,label,field,whenTrue,whenFalse}:{kind,id,label,field,fallback})}
 const creationPath=modelModulePath(goal)
 if(!scopeKey)errors.push('The protected owner scope is unavailable.')
 if(!inventory)errors.push('Audit source code to load the exact importer graph.')
 else{
  if(!inventory.options.length)errors.push('No eligible first source range is available in the current graph.')
  // A new .ts file must not shadow an existing extensionless component import.
  if(componentModelPathOccupied(creationPath,path=>inventory.occupied.has(path)))errors.push('That component name already exists. Choose a new name.')
 }
 const importer=inventory?.options.find(item=>item.id===draft.importerId)
 if(!importer)errors.push('Select an exact importing component from the current graph.')
 if(importer?.path.toLowerCase()===creationPath.toLowerCase())errors.push('The importer and new module must be different.')
 if(errors.length||!inventory||!importer)return {errors,review:null}
 const intent={goal,importerId:importer.id}
 const descriptor=GRAPH_OPERATION_CATALOG.find(o=>o.id==='axiom.component-model-candidate.v1')
 if(!validComponentModelGoal(goal)||!validComponentModelIntent(intent)||!descriptor?.validate(intent))return {errors:['The current details do not satisfy the qualified component-model contract.'],review:null}
 const binding={scopeKey,sourceRevision:inventory.revision,sourceTree:inventory.tree}
 return {errors:[],review:{binding,request:{kind:'graph-operation-run',leaf:descriptor.leaf,input:structuredClone(intent)},goal:structuredClone(goal),importer:{...importer},creationPath}}
}

/** Confirm on the current graph again (including current bytes identity and
 * importer range). The caller still needs its independent owner admission. */
export function confirmComponentModelReview(review:ComponentModelReview,draft:ComponentModelDraft,graph:SourceModuleGraph|null,scopeKey:string):ComponentModelReview|null{
 const fresh=componentModelDraftReview(draft,componentModelImporters(graph),scopeKey).review
 return fresh&&JSON.stringify(fresh)===JSON.stringify(review)?fresh:null
}
