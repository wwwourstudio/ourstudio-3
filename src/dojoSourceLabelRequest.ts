import {allowedSystemSource,applyScopedSourceChange,type SourceFile,type SourceChange} from './protectedSystemProject.ts'
export type SourceLabelRequest={path:string;before:string;after:string;kind?:'className'}
const validLabel=(s:unknown):s is string=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=100&&/^[\p{L}\p{N} .,!?:;()/+&–—-]+$/u.test(s)&&!/[<&]/.test(s)
const validClass=(s:unknown):s is string=>typeof s==='string'&&s.length>0&&s.length<=220&&s.trim()===s&&/^[A-Za-z0-9_!/:.#[\]%-]+(?: [A-Za-z0-9_!/:.#[\]%-]+)*$/.test(s)&&s.split(' ').every(t=>{let depth=0;for(const c of t){if(c==='['&&++depth!==1)return false;if(c===']'&&--depth!==0)return false}return depth===0})
export function validSourceLabelRequest(x:unknown):x is SourceLabelRequest{if(!x||typeof x!=='object'||Array.isArray(x))return false;const r=x as SourceLabelRequest,k=Object.keys(x).sort().join(',');if(k!==(r.kind==='className'?'after,before,kind,path':'after,before,path'))return false;return typeof r.path==='string'&&/^src\/(?:components\/[A-Za-z0-9_/-]+|[A-Za-z0-9_-]+)\.tsx$/.test(r.path)&&allowedSystemSource(r.path)&&(r.kind==='className'?validClass(r.before)&&validClass(r.after):validLabel(r.before)&&validLabel(r.after))&&r.before!==r.after}
export const sourceLabelHelp='Change the label "Old label" to "New label" in src/components/Name.tsx, or change the className "old-class" to "new-class" in that exact component.'
const sourceCommand=(text:string)=>text.trim().replace(/^(?:(?:hey|hi|hello)\s+)?dojo[ ,!:]+/i,'').replace(/^(?:(?:please|(?:can|could|would|will) you|i (?:want|need) you to)\s+){1,2}/i,'').replace(/[“”]/g,'"').trim()
/** Only bounded, quoted static label or className changes in a named component are admitted.
 * Both natural word orders identify the same exact path and literals. */
export function parseSourceLabelRequest(input:string):SourceLabelRequest|null{
 const text=sourceCommand(input),classFirst=text.match(/^(?:change|replace|update)\s+(?:the\s+)?(?:className|class(?:es)?|CSS class(?:es)?)\s+(?:from\s+)?"([^"\r\n]+)"\s+to\s+"([^"\r\n]+)"\s+in\s+(src\/(?:components\/[A-Za-z0-9_/-]+|[A-Za-z0-9_-]+)\.tsx)[.!?]?$/i),classPath=text.match(/^(?:change|replace|update)\s+(?:the\s+)?(?:className|class(?:es)?|CSS class(?:es)?)\s+in\s+(src\/(?:components\/[A-Za-z0-9_/-]+|[A-Za-z0-9_-]+)\.tsx)\s+from\s+"([^"\r\n]+)"\s+to\s+"([^"\r\n]+)"[.!?]?$/i);if(classFirst||classPath){const r={path:classFirst?classFirst[3]:classPath![1],before:classFirst?classFirst[1]:classPath![2],after:classFirst?classFirst[2]:classPath![3],kind:'className' as const};return validSourceLabelRequest(r)?r:null}
 const pathFirst=text.match(/^(?:change|replace|rename)\s+(?:the\s+)?(?:(?:UI|account menu|menu|button|heading|navigation|visible|accessibility|page|site)\s+)?label\s+in\s+(src\/(?:components\/[A-Za-z0-9_/-]+|[A-Za-z0-9_-]+)\.tsx)\s+from\s+"([^"\r\n]+)"\s+to\s+"([^"\r\n]+)"[.!?]?$/i),labelFirst=text.match(/^(?:change|replace|rename)\s+(?:the\s+)?(?:(?:UI|account menu|menu|button|heading|navigation|visible|accessibility|page|site)\s+)?label\s+(?:from\s+)?"([^"\r\n]+)"\s+to\s+"([^"\r\n]+)"\s+in\s+(src\/(?:components\/[A-Za-z0-9_/-]+|[A-Za-z0-9_-]+)\.tsx)[.!?]?$/i)
 const match=pathFirst?[pathFirst[1],pathFirst[2],pathFirst[3]]:labelFirst?[labelFirst[3],labelFirst[1],labelFirst[2]]:null
 if(!match||!allowedSystemSource(match[0])||!validLabel(match[1])||!validLabel(match[2])||match[1]===match[2])return null
 return {path:match[0],before:match[1],after:match[2]}
}
/** Planning source work is a separate explicit request, never inferred from a code-change command. */
export function explicitSourceTodoRequest(text:string){const q=sourceCommand(text);return /^(?:add|create|record|queue)\s+(?:(?:a|an|the|new)\s+)?(?:to[- ]?do(?:\s+list)?|task|planned task)(?:[ :,.]|$)/i.test(q)||/^(?:add|put|record|queue)\b[\s\S]*\b(?:to|on|in)\s+(?:the|my|our)?\s*(?:to[- ]?do list|task list)[.!?]?$/i.test(q)}
export function resemblesSourceLabelRequest(text:string){const q=sourceCommand(text);return /^(?:change|replace|rename|fix|repair|edit|rewrite|write|update|implement|modify|patch|remove|add|build|compile|push|deploy|publish|refactor|create|delete|wire|connect|enable|configure|review|inspect|diagnose|learn|train)\b/i.test(q)&&/\b(?:label|className|class(?:es)?|source(?: code| file)?|code|github|repository|git|branch|commit|patch|import|compiler|compile)\b|(?:^|\s)src\/|\.(?:tsx?|jsx?|mjs|css)\b/i.test(q)}
/** Reuse the verified literal-change contract, requiring one exact JSX text
 * or static accessibility/title/className attribute, never a JS expression or code token. */
export function bindSourceLabelRequest(file:SourceFile,request:SourceLabelRequest):SourceChange|null{
 if(file.path!==request.path||!validSourceLabelRequest(request))return null
 const candidates=request.kind==='className'?[["className=\""+request.before+"\"","className=\""+request.after+"\""]]:[['>'+request.before+'<','>'+request.after+'<'],['aria-label="'+request.before+'"','aria-label="'+request.after+'"'],['title="'+request.before+'"','title="'+request.after+'"']]
 const matches=candidates.flatMap(([before,after])=>{const change={revision:file.revision,tree:file.tree,path:file.path,blob:file.blob,before,after};return applyScopedSourceChange(file.text,change)===null?[]:[change]})
 // Reject duplicate recognized occurrences, even if one expression would match once.
 const count=candidates.reduce((n,[before])=>n+file.text.split(before).length-1,0)
 return count===1&&matches.length===1?matches[0]:null
}
