import {allowedSystemSource,applyScopedSourceChange,type SourceFile,type SourceChange} from './protectedSystemProject'
export type SourceLabelRequest={path:string;before:string;after:string}
const validLabel=(s:string)=>s.trim()===s&&s.length>0&&s.length<=100&&/^[\p{L}\p{N} .,!?:;()/+&–—-]+$/u.test(s)&&!/[<&]/.test(s)
export const sourceLabelHelp='Change UI label in src/components/Name.tsx from "Old label" to "New label"'
/** Deliberately small user-readable admission grammar. It never interprets
 * arbitrary commands or executable syntax as a source edit. */
export function parseSourceLabelRequest(input:string):SourceLabelRequest|null{
 const m=input.trim().replace(/^dojo[, :]+/i,'').replace(/^please\s+/i,'').match(/^(?:change|replace|rename)\s+(?:the\s+)?(?:UI\s+)?label\s+in\s+(src\/components\/[A-Za-z0-9_/-]+\.tsx)\s+from\s+"([^"\r\n]+)"\s+to\s+"([^"\r\n]+)"[.!]?$/i)
 if(!m||!allowedSystemSource(m[1])||!validLabel(m[2])||!validLabel(m[3])||m[2]===m[3])return null
 return {path:m[1],before:m[2],after:m[3]}
}
export function resemblesSourceLabelRequest(text:string){return /\b(?:change|replace|rename)\s+(?:the\s+)?(?:UI\s+)?label\s+in\s+src\//i.test(text)}
/** Reuse the verified literal-change contract, requiring one exact JSX text
 * or static accessibility/title attribute, never a JS expression or code token. */
export function bindSourceLabelRequest(file:SourceFile,request:SourceLabelRequest):SourceChange|null{
 if(file.path!==request.path||!validLabel(request.before)||!validLabel(request.after))return null
 const candidates=[['>'+request.before+'<','>'+request.after+'<'],['aria-label="'+request.before+'"','aria-label="'+request.after+'"'],['title="'+request.before+'"','title="'+request.after+'"']]
 const matches=candidates.flatMap(([before,after])=>{const change={revision:file.revision,tree:file.tree,path:file.path,blob:file.blob,before,after};return applyScopedSourceChange(file.text,change)===null?[]:[change]})
 // Reject duplicate recognized occurrences, even if one expression would match once.
 const count=candidates.reduce((n,[before])=>n+file.text.split(before).length-1,0)
 return count===1&&matches.length===1?matches[0]:null
}
