import {validComponentModelGoal,type ComponentModelGoal,type ComponentModelArtifact} from './componentModelSynthesis'

/** Neo composes source from approved typed primitives. No raw user code is accepted. */
function produce(goal:ComponentModelGoal):ComponentModelArtifact{
 if(!validComponentModelGoal(goal))throw Error('Goal not admitted.')
 const types={text:'string',count:'number',state:'boolean'},literal=(s:string)=>JSON.stringify(s)
 const fields=new Set<string>(),params:string[]=[],expressions:string[]=[]
 for(const row of goal.rows){
  if(!fields.has(row.field)){fields.add(row.field);params.push('  '+literal(row.field)+': '+types[row.kind])}
  const prop='input['+literal(row.field)+']',label=literal(row.label),id=literal(row.id)
  let expression:string
  if(row.kind==='text')expression=prop+'.trim() || '+literal(row.fallback)+', tone: "neutral"'
  else if(row.kind==='count')expression='Number.isSafeInteger('+prop+') && '+prop+' >= 0 ? String('+prop+') : '+literal(row.fallback)+', tone: "neutral"'
  else expression=prop+' ? '+literal(row.whenTrue)+' : '+literal(row.whenFalse)+', tone: '+prop+' ? "positive" : "warning"'
  expressions.push('      { id: '+id+', label: '+label+', value: '+expression+' },')
 }
 const input=goal.name+'Input',model=goal.name+'Model',code='export type '+input+' = {\n'+params.join('\n')+'\n}\n\nexport type '+model+' = {\n  heading: string\n  rows: { id: string; label: string; value: string; tone: "neutral" | "positive" | "warning" }[]\n}\n\nexport function build'+goal.name+'(input: '+input+'): '+model+' {\n  return {\n    heading: '+literal(goal.heading)+',\n    rows: [\n'+expressions.join('\n')+'\n    ],\n  }\n}\n'
 return {path:'src/components/'+goal.name+'.ts',content:code}
}
self.onmessage=(event:MessageEvent<{requestId:string;goal:ComponentModelGoal}>)=>{
 const port=event.ports[0];if(!port)return
 try{if(!validComponentModelGoal(event.data.goal))throw Error('Goal not admitted.');port.postMessage({requestId:event.data.requestId,progress:{phase:'started'}});port.postMessage({requestId:event.data.requestId,result:produce(event.data.goal)})}
 catch{port.postMessage({requestId:event.data.requestId,blocked:true})}finally{port.close()}
}
