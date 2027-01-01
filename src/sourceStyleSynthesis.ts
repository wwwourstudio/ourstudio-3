import {uiSourcePath} from './dojoSourceLabelRequest'
export type SourceStyleIntent={path:string;attribute:'aria-label'|'data-el';value:string;fontSize:number}
export type SourceStyleQuery=SourceStyleIntent&{revision:string;tree:string}
export type SourceStyleReceipt={schema:'ourstudio.source-style-synthesis.v1';query:SourceStyleQuery;ownerScope:string;blob:string;openingStart:number;openingEnd:number;classStart:number;classEnd:number;before:string;after:string;sourceSha256:string;candidateSha256:string;sourceChanged:false}
const hash=(s:unknown,n:number)=>typeof s==='string'&&s.length===n&&/^[a-f0-9]+$/.test(s)
export function validSourceStyleQuery(x:unknown):x is SourceStyleQuery{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='attribute,fontSize,path,revision,tree,value')return false
 const q=x as SourceStyleQuery
 return uiSourcePath(q.path)&&q.path.startsWith('src/components/')&&!/auth|security|token|credential|password|account|permission|publish|adminlogin/i.test(q.path)&&['aria-label','data-el'].includes(q.attribute)&&typeof q.value==='string'&&/^[A-Za-z0-9][A-Za-z0-9 _-]{0,79}$/.test(q.value)&&Number.isInteger(q.fontSize)&&q.fontSize>=10&&q.fontSize<=48&&hash(q.revision,40)&&hash(q.tree,40)
}
export function parseSourceStyleIntent(text:string):SourceStyleIntent|null{
 const m=text.trim().replace(/^dojo[ ,!:]+/i,'').replace(/^please\s+/i,'').match(/^(?:set|change) (?:the )?font size of \[(aria-label|data-el)="([A-Za-z0-9][A-Za-z0-9 _-]{0,79})"\] to (\d{2})px in (src\/components\/[A-Za-z0-9_/-]+\.tsx)[.!?]?$/i)
 if(!m)return null
 const intent={path:m[4],attribute:m[1].toLowerCase() as SourceStyleIntent['attribute'],value:m[2],fontSize:Number(m[3])}
 return validSourceStyleQuery({...intent,revision:'0'.repeat(40),tree:'0'.repeat(40)})?intent:null
}
export function fontTokenDelta(before:string,px:number):string|null{
 if(!Number.isInteger(px)||px<10||px>48||before.length>400||!/^[A-Za-z0-9_!/:.#[\]%-]+(?: [A-Za-z0-9_!/:.#[\]%-]+)*$/.test(before))return null
 const tokens=before.split(' '),size=/^text-(?:xs|sm|base|lg|xl|[2-9]xl|\[\d{2}px\])$/,related=/(?:^|:|!)text-(?:xs|sm|base|lg|xl|[2-9]xl|\[)/,indices=tokens.flatMap((t,i)=>size.test(t)?[i]:[])
 if(indices.length!==1||tokens.some((t,i)=>i!==indices[0]&&related.test(t)))return null
 tokens[indices[0]]='text-['+px+'px]'
 const after=tokens.join(' ');return after===before?null:after
}
export function validSourceStyleReceipt(x:unknown,q:SourceStyleQuery):x is SourceStyleReceipt{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='after,before,blob,candidateSha256,classEnd,classStart,openingEnd,openingStart,ownerScope,query,schema,sourceChanged,sourceSha256')return false
 const r=x as SourceStyleReceipt
 return r.schema==='ourstudio.source-style-synthesis.v1'&&validSourceStyleQuery(r.query)&&Object.keys(q).every(k=>q[k as keyof SourceStyleQuery]===r.query[k as keyof SourceStyleQuery])&&hash(r.ownerScope,64)&&hash(r.blob,40)&&hash(r.sourceSha256,64)&&hash(r.candidateSha256,64)&&r.sourceChanged===false&&[r.openingStart,r.openingEnd,r.classStart,r.classEnd].every(Number.isSafeInteger)&&r.openingStart>=0&&r.openingStart<r.classStart&&r.classStart<r.classEnd&&r.classEnd<=r.openingEnd&&r.openingEnd<=512000&&typeof r.before==='string'&&typeof r.after==='string'&&fontTokenDelta(r.before,q.fontSize)===r.after
}
