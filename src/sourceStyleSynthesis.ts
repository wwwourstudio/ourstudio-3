import {uiSourcePath} from './dojoSourceLabelRequest'
import {sourceStyleSpec,parseSourceStyleValue,makeSourceStyleDelta,verifySourceStyleDelta,type SourceStyleProperty,type SourceStyleValue} from './sourceStyleRegistry'
type SourceStyleTarget={path:string;attribute:'aria-label'|'data-el';value:string}
type SourceStyleModification={fontSize:number}|{property:Exclude<SourceStyleProperty,'fontSize'>;styleValue:SourceStyleValue}
export type SourceStyleIntent=SourceStyleTarget&SourceStyleModification
export type SourceStyleQuery=SourceStyleIntent&{revision:string;tree:string}
export type SourceStyleReceipt={schema:'ourstudio.source-style-synthesis.v1';query:SourceStyleQuery;ownerScope:string;blob:string;openingStart:number;openingEnd:number;classStart:number;classEnd:number;before:string;after:string;sourceSha256:string;candidateSha256:string;sourceChanged:false}
const hash=(s:unknown,n:number)=>typeof s==='string'&&s.length===n&&/^[a-f0-9]+$/.test(s)
export function sourceStyleModification(intent:SourceStyleIntent){return 'fontSize' in intent?{property:'fontSize' as const,value:intent.fontSize}:{property:intent.property,value:intent.styleValue}}
export function sourceStyleLabel(intent:SourceStyleIntent){return sourceStyleSpec(sourceStyleModification(intent).property)?.phrase??'style'}
export function validSourceStyleQuery(x:unknown):x is SourceStyleQuery{
 if(!x||typeof x!=='object'||Array.isArray(x))return false
 const keys=Object.keys(x).sort().join(','),legacy=keys==='attribute,fontSize,path,revision,tree,value'
 if(!legacy&&keys!=='attribute,path,property,revision,styleValue,tree,value')return false
 const q=x as SourceStyleQuery,m=sourceStyleModification(q),spec=sourceStyleSpec(m.property)
 return Boolean(spec&&spec.accept(m.value)&&(legacy||m.property!=='fontSize')&&uiSourcePath(q.path)&&q.path.startsWith('src/components/')&&!/auth|security|token|credential|password|account|permission|publish|adminlogin/i.test(q.path)&&['aria-label','data-el'].includes(q.attribute)&&typeof q.value==='string'&&/^[A-Za-z0-9][A-Za-z0-9 _-]{0,79}$/.test(q.value)&&hash(q.revision,40)&&hash(q.tree,40))
}
/** One typed property, one static selector, one named source path. No arbitrary CSS or code. */
export function parseSourceStyleIntent(text:string):SourceStyleIntent|null{
 const m=text.trim().replace(/^dojo[ ,!:]+/i,'').replace(/^please\s+/i,'').match(/^(?:set|change) (?:the )?(font size|text colou?r|background colou?r|gap) of \[(aria-label|data-el)="([A-Za-z0-9][A-Za-z0-9 _-]{0,79})"\] to (#[A-Fa-f0-9]{6}|(?:0|[1-9][0-9]?)px) in (src\/components\/[A-Za-z0-9_/-]+\.tsx)[.!?]?$/i)
 if(!m)return null
 const parsed=parseSourceStyleValue(m[1],m[4]);if(!parsed)return null
 const target={path:m[5],attribute:m[2].toLowerCase() as SourceStyleTarget['attribute'],value:m[3]}
 const intent:SourceStyleIntent=parsed.property==='fontSize'?{...target,fontSize:parsed.value as number}:{...target,property:parsed.property,styleValue:parsed.value}
 return validSourceStyleQuery({...intent,revision:'0'.repeat(40),tree:'0'.repeat(40)})?intent:null
}
export function fontTokenDelta(before:string,px:number):string|null{return makeSourceStyleDelta(before,'fontSize',px)}
export function sourceStyleDelta(before:string,intent:SourceStyleIntent){const m=sourceStyleModification(intent);return makeSourceStyleDelta(before,m.property,m.value)}
export function validSourceStyleReceipt(x:unknown,q:SourceStyleQuery):x is SourceStyleReceipt{
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).sort().join(',')!=='after,before,blob,candidateSha256,classEnd,classStart,openingEnd,openingStart,ownerScope,query,schema,sourceChanged,sourceSha256')return false
 if(!validSourceStyleQuery(q))return false
 const r=x as SourceStyleReceipt,m=sourceStyleModification(q)
 return r.schema==='ourstudio.source-style-synthesis.v1'&&validSourceStyleQuery(r.query)&&Object.keys(q).length===Object.keys(r.query).length&&Object.keys(q).every(k=>(q as Record<string,unknown>)[k]===(r.query as Record<string,unknown>)[k])&&hash(r.ownerScope,64)&&hash(r.blob,40)&&hash(r.sourceSha256,64)&&hash(r.candidateSha256,64)&&r.sourceChanged===false&&[r.openingStart,r.openingEnd,r.classStart,r.classEnd].every(Number.isSafeInteger)&&r.openingStart>=0&&r.openingStart<r.classStart&&r.classStart<r.classEnd&&r.classEnd<=r.openingEnd&&r.openingEnd<=512000&&typeof r.before==='string'&&typeof r.after==='string'&&verifySourceStyleDelta(r.before,r.after,m.property,m.value)
}
