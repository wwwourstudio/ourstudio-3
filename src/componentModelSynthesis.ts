import {newModulePath} from './sourceModuleCreationPath'

/** Typed, bounded Axiom vocabulary for compositional component view-model code.
 * No supplied source, executable expressions, imports, arbitrary selectors or templates. */
export type ComponentModelRow=
 |{kind:'text';id:string;label:string;field:string;fallback:string}
 |{kind:'count';id:string;label:string;field:string;fallback:string}
 |{kind:'state';id:string;label:string;field:string;whenTrue:string;whenFalse:string}
export type ComponentModelGoal={schema:'ourstudio.component-model-goal.v1';name:string;heading:string;rows:ComponentModelRow[]}
export type ComponentModelIntent={goal:ComponentModelGoal;importerId:string}
export type ComponentModelArtifact={path:string;content:string}
export type ComponentModelEvidence={schema:'ourstudio.component-model-synthesis.v1';goal:ComponentModelGoal;workerId:string;goalDigest:string;contentDigest:string;receiptDigest:string}
const obj=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const keys=(x:Record<string,unknown>,shape:string)=>Object.keys(x).sort().join(',')===shape
const id=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(x)&&!['constructor','prototype','__proto__'].includes(x)
const plain=(x:unknown,max=160):x is string=>typeof x==='string'&&x.length>0&&x.length<=max&&x.trim()===x&&!/[\x00-\x1f\x7f]/.test(x)
const kindType={text:'string',count:'number',state:'boolean'} as const
export const modelModulePath=(goal:ComponentModelGoal)=>'src/components/'+goal.name+'.ts'
export const componentModelPathOccupied=(path:string,occupied:(path:string)=>boolean)=>['.ts','.tsx','.js','.jsx','.mjs','.d.ts'].some(extension=>occupied(path.toLowerCase().slice(0,-3)+extension))
export const modelExportName=(goal:ComponentModelGoal)=>'build'+goal.name
export function validComponentModelGoal(raw:unknown):raw is ComponentModelGoal{
 if(!obj(raw)||!keys(raw,'heading,name,rows,schema')||raw.schema!=='ourstudio.component-model-goal.v1'||typeof raw.name!=='string'||! /^[A-Z][A-Za-z0-9]{0,39}$/.test(raw.name)||!newModulePath('src/components/'+raw.name+'.ts')||!plain(raw.heading)||!Array.isArray(raw.rows)||raw.rows.length<1||raw.rows.length>16)return false
 const fields=new Map<string,string>(),ids=new Set<string>()
 for(const row of raw.rows){
  if(!obj(row)||!['text','count','state'].includes(String(row.kind))||!id(row.id)||ids.has(row.id.toLowerCase())||!plain(row.label,100)||!id(row.field))return false
  if(row.kind==='state'){if(!keys(row,'field,id,kind,label,whenFalse,whenTrue')||!plain(row.whenTrue)||!plain(row.whenFalse))return false}
  else if(!keys(row,'fallback,field,id,kind,label')||!plain(row.fallback))return false
  const type=kindType[row.kind as keyof typeof kindType],prior=fields.get(row.field)
  if(prior&&prior!==type)return false
  fields.set(row.field,type);ids.add(row.id.toLowerCase())
 }
 return true
}
/** One importer identifier policy shared by review and execution. */
export function validComponentModelImporterId(value:unknown):value is string{
 return typeof value==='string'&&/^source-region:src\/components\/[A-Za-z0-9_-]+\.tsx?:0$/.test(value)&&!/(?:secret|credential|private|token|auth|security|password|provider|publish|account|key)/i.test(value.slice(29))
}
export function validComponentModelIntent(raw:unknown):raw is ComponentModelIntent{
 return obj(raw)&&keys(raw,'goal,importerId')&&validComponentModelGoal(raw.goal)&&validComponentModelImporterId(raw.importerId)
}
/** Main-thread verifier constructs its own exact source oracle. This is separate
 * from the worker emitter, and rejects any unrequested code, import, or prop. */
export function expectedComponentModel(goal:ComponentModelGoal):ComponentModelArtifact{
 if(!validComponentModelGoal(goal))throw Error('Component model goal not admitted.')
 const props=new Map(goal.rows.map(row=>[row.field,kindType[row.kind]])),q=JSON.stringify,input=goal.name+'Input'
 const model=goal.name+'Model'
 const lines=['export type '+input+' = {',...[...props].map(([field,type])=>'  '+q(field)+': '+type),'}','',`export type ${model} = {`,'  heading: string','  rows: { id: string; label: string; value: string; tone: "neutral" | "positive" | "warning" }[]','}','',`export function ${modelExportName(goal)}(input: ${input}): ${model} {`,`  return {`,`    heading: ${q(goal.heading)},`,`    rows: [`]
 for(const row of goal.rows){
  const field='input['+q(row.field)+']'
  let value:string,tone:string
  switch(row.kind){
   case 'text':value=`${field}.trim() || ${q(row.fallback)}`;tone='"neutral"';break
   case 'count':value=`Number.isSafeInteger(${field}) && ${field} >= 0 ? String(${field}) : ${q(row.fallback)}`;tone='"neutral"';break
   case 'state':value=`${field} ? ${q(row.whenTrue)} : ${q(row.whenFalse)}`;tone=`${field} ? "positive" : "warning"`;break
  }
  lines.push(`      { id: ${q(row.id)}, label: ${q(row.label)}, value: ${value}, tone: ${tone} },`)
 }
 lines.push('    ],','  }','}','')
 return {path:modelModulePath(goal),content:lines.join('\n')}
}
export function verifyComponentModelOutput(goal:ComponentModelGoal,artifact:unknown):artifact is ComponentModelArtifact{
 if(!validComponentModelGoal(goal)||!obj(artifact)||!keys(artifact,'content,path'))return false
 const expected=expectedComponentModel(goal)
 return artifact.path===expected.path&&artifact.content===expected.content&&new TextEncoder().encode(expected.content).length<=16000
}
