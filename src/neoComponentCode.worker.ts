import type {ComponentCodeArtifact,ComponentCodeLeafInput} from './dojoComponentGraph'
import {COMPONENT_TAGS} from './dojoComponentGraph'
function emit(input:ComponentCodeLeafInput):ComponentCodeArtifact{
 const {component,leaf,root}=input,ident=(x:string)=>/^[A-Za-z][A-Za-z0-9]{0,45}$/.test(x)
 if(!ident(component)||!ident(leaf.id)||!ident(root)||!COMPONENT_TAGS.includes(leaf.tag)||leaf.children.some(x=>!ident(x)))throw Error('Unadmitted code leaf')
 const leafName=leaf.id===root?component:component+leaf.id
 const file=(id:string)=>id===root?component:component+id
 const imports=leaf.children.map(id=>'import { '+file(id)+' } from "./'+file(id)+'";').join('\n')
 const attrs=[leaf.className?['className',leaf.className]:null,leaf.ariaLabel?['aria-label',leaf.ariaLabel]:null,leaf.href?['href',leaf.href]:null,leaf.tag==='button'?['type','button']:null].filter(Boolean) as string[][]
 const attr=attrs.map(([k,v])=>' '+k+'={'+JSON.stringify(v)+'}').join('')
 const body=(leaf.text===undefined?'':'{'+JSON.stringify(leaf.text)+'}')+leaf.children.map(id=>'<'+file(id)+' />').join('')
 const jsx=leaf.tag==='input'?'<input'+attr+' />':'<'+leaf.tag+attr+'>'+body+'</'+leaf.tag+'>'
 return {path:'src/components/generated/'+component+'/'+leafName+'.tsx',leafId:leaf.id,code:(imports?imports+'\n':'')+'export function '+leafName+'() {\n  return ('+jsx+');\n}\n'}
}
self.onmessage=(event:MessageEvent<{requestId:string;input:ComponentCodeLeafInput}>)=>{const port=event.ports[0];if(!port)return;try{port.postMessage({requestId:event.data.requestId,result:emit(event.data.input)})}catch{port.postMessage({requestId:event.data.requestId,blocked:true})}finally{port.close()}}
