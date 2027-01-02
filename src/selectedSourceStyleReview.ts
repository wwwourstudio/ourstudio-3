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

import {bindSourceLabelRequest,sourceLocatorIdentity,validSourceLabelRequest,validSourceLocatorResult,type SourceLabelRequest,type SourceLocatorResult} from './dojoSourceLabelRequest'
import {gitSourceBlob} from './browserSystemSource'
import {bindOwnerLeafPlan,leafCandidateIdentity} from './dojoSourceLeafPlan'
import type {SourceModuleGraph} from './sourceModuleGraph'
export type SelectedTextTarget={id:string;path:string;tag:string;before:string}
export type SelectedTextReview={kind:'text';nonce:string;owner:string;matrixRevision:number;matrixDigest:string;selection:SelectedTextTarget;request:SourceLabelRequest;revision:string;tree:string;receipt:SourceLocatorResult;leafId:string;candidateDigest:string;digest:string}
export type SelectedSourceReview=SelectedStyleReview|SelectedTextReview
export function selectedTextTarget(element:SourceProjectElement|undefined):SelectedTextTarget|null{
 if(!element||element.authoredDataEl!==element.id||!element.previewTag||!element.textValue||!/^[a-z][a-z0-9]*$/.test(element.previewTag)||!/^[a-zA-Z0-9_-]{1,80}$/.test(element.id))return null
 return {id:element.id,path:element.path,tag:element.previewTag,before:element.textValue}
}
export const sameSelectedTextTarget=(a:SelectedTextTarget|null,b:SelectedTextTarget)=>Boolean(a&&a.id===b.id&&a.path===b.path&&a.tag===b.tag&&a.before===b.before)
const textPrompt=(s:string)=>clean(s).replace(/^(?:can|could|would) you\s+/i,'').replace(/[“”]/g,'"')
export const resemblesSelectedSourceText=(s:string)=>/^(?:change|replace|set|rename|make|edit) (?:this|(?:the )?selected) (?:text|label|button|heading|title|wordmark)\b/i.test(textPrompt(s))&&!/\b(?:text colou?r|text size)\b/i.test(textPrompt(s))&&!/(?:#[A-Fa-f0-9]{6}|\d+px)[.!?]?$/i.test(textPrompt(s))
export function parseSelectedSourceText(s:string,target:SelectedTextTarget):SourceLabelRequest|null{
 const m=textPrompt(s).match(/^(?:change|replace|set|rename|make) (?:this|(?:the )?selected) (?:text|label|button|heading|title|wordmark)\s+(?:to|say|read)\s+"([^"\r\n]+)"[.!?]?$/i),request=m?{path:target.path,before:target.before,after:m[1]}:null
 return validSourceLabelRequest(request)?request:null
}
export const selectedTextConfirmation=(s:string)=>clean(s).match(/^confirm selected text change: ([a-f0-9]{64})$/i)?.[1].toLowerCase()??null
export async function selectedTextReviewDigest(r:Omit<SelectedTextReview,'digest'>){return sha(JSON.stringify(['ourstudio.selected-text-review.v1',r.nonce,r.owner,r.matrixRevision,r.matrixDigest,r.selection,r.request,r.revision,r.tree,r.receipt,r.leafId,r.candidateDigest]))}
/** Native locator proves one static JSX occurrence. Independently constrain that
 * occurrence to the exact selected authored marker and one audited native region.
 * Complex or dynamic opening attributes fail closed; never guess the target. */
export async function bindSelectedSourceText(target:SelectedTextTarget,request:SourceLabelRequest,raw:unknown,file:SourceFile,graph:SourceModuleGraph,owner:string){
 if(!owner||request.kind||request.path!==target.path||request.before!==target.before||!validSourceLabelRequest(request)||!validSourceLocatorResult(raw)||raw.status!=='unique'||raw.total!==1||raw.hits[0].path!==target.path||raw.revision!==graph.revision||raw.tree!==graph.tree||raw.requestId!==await sha(sourceLocatorIdentity(request))||file.path!==target.path||file.revision!==graph.revision||file.tree!==graph.tree||await gitSourceBlob(file.text)!==file.blob)return null
 const change=bindSourceLabelRequest(file,request);if(!change)return null
 const marker='data-el="'+target.id+'"';if(file.text.split(marker).length!==2)return null
 const mark=file.text.indexOf(marker),start=file.text.lastIndexOf('<',mark),end=file.text.indexOf('>',mark)+1
 if(start<0||end<=mark)return null
 const opening=file.text.slice(start,end),staticOpening=/^<[a-z][a-z0-9]*(?:\s+[a-zA-Z_:][a-zA-Z0-9_:-]*(?:\s*=\s*(?:"[^"<>\r\n]*"|'[^'<>\r\n]*'))?)*\s*\/?>$/
 // Match only statically quoted opening attributes, no braces or JS expressions.
 if(opening.includes('{')||opening.includes('}')||!staticOpening.test(opening)||!opening.startsWith('<'+target.tag+' '))return null
 const attrs=[...opening.matchAll(/\s+([a-zA-Z_:][a-zA-Z0-9_:-]*)(?:\s*=\s*("[^"<>\r\n]*"|'[^'<>\r\n]*'))?/g)]
 const markers=attrs.filter(a=>a[1]==='data-el');if(markers.length!==1||markers[0][2]!=='"'+target.id+'"')return null
 const at=file.text.indexOf(change.before),replacementStart=at+change.before.indexOf(request.before)
 const exactText=change.before==='>'+request.before+'<'&&at===end-1&&file.text.slice(end+request.before.length,end+request.before.length+target.tag.length+3)==='</'+target.tag+'>' 
 const exactAria=change.before==='aria-label="'+request.before+'"'&&attrs.filter(a=>a[1]==='aria-label'&&a[2]==='"'+request.before+'"'&&start+(a.index??-1)+a[0].indexOf('aria-label')===at).length===1
 if(!exactText&&!exactAria)return null
 const source=graph.files.find(f=>f.path===file.path&&f.blob===file.blob),ranges=source?.regions?.filter(r=>r.start<=replacementStart&&r.end>=replacementStart+request.before.length)
 if(ranges?.length!==1)return null
 const r=ranges[0],before=file.text.slice(r.start,r.end),offset=replacementStart-r.start
 if(await sha(before)!==r.sha256||before.slice(offset,offset+request.before.length)!==request.before)return null
 const code=before.slice(0,offset)+request.after+before.slice(offset+request.before.length),id='source-region:'+file.path+':'+r.start
 if(file.text.slice(0,r.start)+code+file.text.slice(r.end)!==file.text.replace(change.before,change.after))return null
 const candidate=bindOwnerLeafPlan(graph,[{id,code}],await sha(owner));if(!candidate)return null
 return {id,code,candidateDigest:await sha(leafCandidateIdentity(candidate))}
}
