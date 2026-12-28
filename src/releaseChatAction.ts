/** Exact local chat shortcuts open a review card, never perform a release or purchase. */
export type ReleaseChatActionKind='publish'|'domain'|'setup'
export type ReleaseChatAction={kind:ReleaseChatActionKind;projectId:string;versionIndex:number}
export function detectReleaseChatAction(raw:string,selected:boolean):ReleaseChatActionKind|null{
 if(selected)return null
 const text=raw.trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?]+$/,'').replace(/^please /,'')
 if(/^(?:publish|publish (?:this|my|the) (?:site|website|app)|open publish|publish this project)$/.test(text))return 'publish'
 if(/^(?:(?:connect|add|set up|buy|register) (?:a|my|the|this) domain|domain options|custom domain)$/.test(text))return 'domain'
 if(/^(?:(?:set up|connect) (?:my|the) (?:hosting|database|repository|github)|one.click setup|setup publishing|set up publishing)$/.test(text))return 'setup'
 return null
}
export function validReleaseChatAction(action:unknown,projectId:string,versionIndex:number):action is ReleaseChatAction{
 if(!action||typeof action!=='object')return false
 const value=action as ReleaseChatAction
 return ['publish','domain','setup'].includes(value.kind)&&value.projectId===projectId&&value.versionIndex===versionIndex
}
