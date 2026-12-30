import type {BuilderDraftSuggestion} from './builderNextActions'
export type SuggestionRequest={scope:string;drafts:BuilderDraftSuggestion[]}
export function rankDojoSuggestions(action:SuggestionRequest){
 if(typeof action.scope!=='string'||!action.scope||!Array.isArray(action.drafts)||action.drafts.length>16)throw Error('Invalid suggestion scope')
 const keys=new Set<string>(),drafts=action.drafts.filter(d=>{if(!d.key||!d.label||!d.prompt||keys.has(d.key))return false;keys.add(d.key);return true})
 // Current graph supplies deterministic priorities; the catalog must be last.
 const ordinary=drafts.filter(d=>d.key!=='features:catalog'),ordered=ordinary.slice(0,4);const review=ordinary.find(d=>d.key==='quality:review');if(review&&!ordered.includes(review)&&!ordinary.some(d=>d.key.startsWith('selected:')))ordered.splice(3,1,review);return {scope:action.scope,keys:[...ordered,...drafts.filter(d=>d.key==='features:catalog')].map(d=>d.key)}
}
