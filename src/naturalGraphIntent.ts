/** Scope-neutral natural request grammar; no protected Matrix seed. */
export type NaturalGraphIntent={goal:string;parent:string;reuse?:string;inputs:string[];outputs:string[];checks:string[]}
export type NaturalGraphRequest={kind:'natural-plan';intent:NaturalGraphIntent}|{kind:'natural-approve';digest:string}|{kind:'natural-cancel';digest:string}|{kind:'natural-help'}|{kind:'natural-site-suggestion';feature:string;site:string}
const clean=(s:string)=>s.trim().replace(/^["“]|["”]$/g,'').trim()
export const safeNaturalGraphText=(s:string,max:number)=>s.length>0&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s)
export function parseNaturalGraphRequest(text:string):NaturalGraphRequest|null{
 const s=text.trim().replace(/^(?:hey )?dojo[,!: ]+/i,'')
 const cancellation=s.match(/^cancel graph plan\s+([a-f0-9]{64})$/i)
 if(cancellation)return {kind:'natural-cancel',digest:cancellation[1].toLowerCase()}
 if(/^cancel graph plan\b/i.test(s))return {kind:'natural-help'}
 const approval=s.match(/^approve graph plan\s+([a-f0-9]{64})$/i)
 if(approval)return {kind:'natural-approve',digest:approval[1].toLowerCase()}
 if(/^approve graph plan\b/i.test(s))return {kind:'natural-help'}
 // Narrow opt-in language: graph/workflow planning, explicit placement. Never
 // intercept ordinary build requests, exact JSON, or existing graph commands.
 const lead=/^(?:please\s+)?(?:plan|design|propose|build|create)\s+(?:a\s+|an\s+|new\s+|a new\s+)?(?:dependency\s+)?(?:graph|workflow)\s+(?:for|called|named)\s+/i.exec(s)
 if(!lead){
  // Ordinary feature request, no special command prefix. This is a suggestion
  // only because a customer project is not selected in Super Admin.
  const addition=/^(?:please\s+)?(?:(?:i want to|i would like to|i need to|can you|could you)\s+)?(?:add|include|install|enable|connect)\s+(.+?)\s+(?:to|in|on)\s+(?:my|the|our)\s+(.+?\b(?:website|web site|site|web app|app|application|portal|dashboard))\s*[.!?]?$/i.exec(s)
  if(!addition)return null
  const feature=clean(addition[1]),site=clean(addition[2])
  return safeNaturalGraphText(feature,160)&&safeNaturalGraphText(site,160)?{kind:'natural-site-suggestion',feature,site}:{kind:'natural-help'}
 }
 const body=s.slice(lead[0].length),chunks=body.split(';')
 const main=chunks.shift()??'',place=/\s+(?:under|inside|beneath)\s+/i.exec(main)
 if(!place)return {kind:'natural-help'}
 const goal=clean(main.slice(0,place.index)),tail=main.slice(place.index+place[0].length),withRef=/\s+(?:using|reusing)\s+/i.exec(tail)
 const parent=clean(withRef?tail.slice(0,withRef.index):tail),reuse=withRef?clean(tail.slice(withRef.index+withRef[0].length)):undefined
 if(!safeNaturalGraphText(goal,160)||!safeNaturalGraphText(parent,400)||reuse!==undefined&&!safeNaturalGraphText(reuse,400))return {kind:'natural-help'}
 const lists={inputs:[] as string[],outputs:[] as string[],checks:[] as string[]}
 for(const clause of chunks){const m=/^\s*(input|output|check)s?\s*[: ]\s*(.+)$/i.exec(clause);if(!m)return {kind:'natural-help'}
  const key=(m[1].toLowerCase()+'s') as keyof typeof lists,value=clean(m[2])
  if(!safeNaturalGraphText(value,160)||lists[key].includes(value)||lists[key].length>=8)return {kind:'natural-help'};lists[key].push(value)}
 return {kind:'natural-plan',intent:{goal,parent,...(reuse?{reuse}:{}),...lists}}
}
