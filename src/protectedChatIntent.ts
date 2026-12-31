// Protected conversational turns are not dependency tasks. Only explicit,
// independently recognizable work requests may append a planned task.
export type ProtectedChatIntent={kind:'local';reply:string}|{kind:'status'}|{kind:'task'}
const greet='Hi! I’m Dojo. What would you like to work on in OurStudio?'
const capabilities='I can review the private dependency graph, show verified progress, and add a clearly requested improvement. Source changes only run through a verified, authorized workflow.'
const unclear='I haven’t added anything to the to-do list. Tell me what you would like to change in OurStudio, or ask for its current status.'
export function protectedChatIntent(text:string):ProtectedChatIntent{
 const raw=text.trim().replace(/\s+/g,' ').replace(/[?!.]+$/,'').trim()
 if(/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?:[ ,]+(?:dojo|there))?(?:[ ,]+how are you)?$/i.test(raw))return {kind:'local',reply:greet}
 if(/^(?:thanks(?: you)?|thank you|okay|ok|got it|cool|great|yes|no|sounds good)(?:[ ,]+dojo)?$/i.test(raw))return {kind:'local',reply:'Understood. Let me know what you would like to work on next.'}
 const q=raw.replace(/^(?:(?:hey|hi|hello)\s+)?dojo[ ,!:]+/i,'').replace(/^(?:(?:please|(?:can|could|would|will) you|i (?:want|need) you to)\s+){1,2}/i,'').trim()
 if(/^(?:how are you|how is it going|how do you feel|are you there|are you ready|who are you|what are you|what can you do|what do you do|help|help me|tell me what you can do)$/i.test(q))return {kind:'local',reply:/^(?:how are you|how is it going|how do you feel|are you there|are you ready)$/i.test(q)?'I’m here and ready to work on OurStudio.':capabilities}
 const stateWords=/\b(?:status|queue|to-do|todo|tasks?|improve(?:ments?)?|ourstudio|graph|dependencies|working|doing|complete|completed|done|errors?|progress|compiler|hosting|release|platform|service connections|runtime|attention)\b/i
 if(/^(?:status|(?:platform|compiler|release|hosting|graph|task|queue|editor|planner|history|dojo runtime) status|service connections)$/i.test(q)||/^(?:what|how|where|why|when|which|who|show|list|tell|give|read|review|check|inspect|is|are|do|does|did|has|have)\b/i.test(q)&&stateWords.test(q))return {kind:'status'}
 if(/^(?:what|how|why|when|where|who|which|is|are|do|does|did|has|have|tell me|show me|explain)\b/i.test(q))return {kind:'local',reply:'I can answer questions about the current OurStudio dependency graph and verified platform progress. I don’t have a verified answer to that question yet.'}
 const action=/^(?:fix|repair|audit|improve|build|add|update|check|make|create|change|wire|connect|implement|test|teach|inspect|remove|train|learn|refactor|rename|move|sort|redesign|simplify|polish|review)\s+(.+)$/i.exec(q)
 if(action&&!/^(?:(?:the|this|that|a|an)\s+)?(?:it|this|that|everything|anything|something|all|please|now|more|stuff|thing|things|what|yes|no)$/i.test(action[1])&&!/^(?:it|this|that)(?: (?:now|please|better|good|great|work|working|right|again|look good|look better))?$/i.test(action[1])&&!/^(?:the |a |an )?(?:problem|issue|task|improvement)$/i.test(action[1])&&!/^(?:me )?(?:laugh|smile|a joke|a sandwich|coffee)$/i.test(action[1])&&action[1].length>=2)return {kind:'task'}
 return {kind:'local',reply:unclear}
}
