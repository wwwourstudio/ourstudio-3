import type {SourceProjectElement} from './sourceProjectGraph'
import type {SourceStyleIntent,SourceStyleQuery,SourceStyleReceipt} from './sourceStyleSynthesis'
import {validSourceStyleQuery} from './sourceStyleSynthesis'
import {parseSourceStyleValue} from './sourceStyleRegistry'
import {digestSource} from './browserSystemSource'
import type {SourceFile} from './protectedSystemProject'
export type SelectedStyleReview={nonce:string;owner:string;matrixRevision:number;selection:SelectedStyleTarget;query:SourceStyleQuery;receipt:SourceStyleReceipt;leafId:string;digest:string}
export type SelectedStyleTarget={id:string;path:string;tag:string;classValue:string}
const sha=(s:string)=>digestSource('SHA-256',new TextEncoder().encode(s))
export function selectedStyleTarget(element:SourceProjectElement|undefined):SelectedStyleTarget|null{
 if(!element||element.authoredDataEl!==element.id||!element.previewTag||!element.classValue||!/^[a-z][a-z0-9]*$/.test(element.previewTag)||!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,79}$/.test(element.id))return null
 return {id:element.id,path:element.path,tag:element.previewTag,classValue:element.classValue}
}
export const sameSelectedStyleTarget=(a:SelectedStyleTarget|null,b:SelectedStyleTarget)=>Boolean(a&&a.id===b.id&&a.path===b.path&&a.tag===b.tag&&a.classValue===b.classValue)
const clean=(s:string)=>s.trim().replace(/^dojo[ ,!:]+/i,'').replace(/^please\s+/i,'')
export function resemblesSelectedSourceStyle(text:string){return /^(?:make|set|change) (?:this|(?:the )?selected) (?:text|font|background|gap)\b/i.test(clean(text))}
export function parseSelectedSourceStyle(text:string,target:SelectedStyleTarget):SourceStyleIntent|null{
 const m=clean(text).match(/^(?:make|set|change) (?:this|(?:the )?selected) (font size|font|text colou?r|text|background colou?r|gap) (?:to )?(#[A-Fa-f0-9]{6}|(?:0|[1-9][0-9]?)px)[.!?]?$/i)
 if(!m)return null
 const phrase=m[1].toLowerCase(),parsed=parseSourceStyleValue(phrase==='font'||phrase==='text'?'font size':phrase,m[2]);if(!parsed)return null
 const base={path:target.path,attribute:'data-el' as const,value:target.id},intent:SourceStyleIntent=parsed.property==='fontSize'?{...base,fontSize:parsed.value as number}:{...base,property:parsed.property,styleValue:parsed.value}
 return validSourceStyleQuery({...intent,revision:'0'.repeat(40),tree:'0'.repeat(40)})?intent:null
}
/** Rendered data-el was observed before synthetic graph IDs. Match current native opening and entire original class literal. */
export function selectionMatchesSource(target:SelectedStyleTarget,file:SourceFile,receipt:SourceStyleReceipt){const opening=file.text.slice(receipt.openingStart,receipt.openingEnd);return receipt.query.attribute==='data-el'&&receipt.query.value===target.id&&receipt.query.path===target.path&&receipt.before===target.classValue&&new RegExp('^<'+target.tag+'(?:\\s|/?>)').test(opening)}
export async function selectedStyleReviewDigest(review:Omit<SelectedStyleReview,'digest'>){return sha(JSON.stringify(['ourstudio.selected-style-review.v1',review.nonce,review.owner,review.matrixRevision,review.selection,review.query,review.receipt.sourceSha256,review.receipt.candidateSha256,review.leafId]))}
export function selectedStyleConfirmation(text:string){const m=clean(text).match(/^confirm selected style change: ([a-f0-9]{64})$/i);return m?.[1].toLowerCase()??null}
