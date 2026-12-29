import type {Message,Site,Version} from './builderData'

/** Only append-time timestamps are recorded. Restore/replacement and prior messages never acquire invented times. */
export function timestampAppendedMessages(previous:Message[],next:Message[],now:number):Message[]{
  if(next.length<=previous.length)return next
  return next.map((message,index)=>index<previous.length||typeof message.recordedAtMs==='number'?message:{...message,recordedAtMs:now})
}

export function messageTiming(message:Message,now:number){
  const at=message.recordedAtMs,elapsed=message.processingElapsedMs
  let relative:string|undefined
  if(typeof at==='number'&&Number.isFinite(at)&&at>0&&at<=now){
    const seconds=Math.floor((now-at)/1000)
    relative=seconds<60?'Just now':seconds<3600?Math.floor(seconds/60)+'m ago':seconds<86400?Math.floor(seconds/3600)+'h ago':Math.floor(seconds/86400)+'d ago'
  }
  const processing=typeof elapsed==='number'&&Number.isFinite(elapsed)&&elapsed>=0?
    elapsed<1000?Math.round(elapsed)+' ms':(elapsed/1000).toFixed(1)+' s':undefined
  return {relative,processing}
}

export function assistantPlainText(message:Message){return message.reply.trim()}

/** Only visible recorded request/response, not model-generated content or speculative repairs. */
export function reuseMessagePrompt(message:Message){
  const excerpt=(text:string,limit:number)=>text.length<=limit?text:text.slice(0,limit).trimEnd()+'…'
  return ['Review this previous request and recorded response. Apply only relevant changes to the current site after checking its dependencies.',
    message.prompt.trim()?'Previous request: '+excerpt(message.prompt.trim(),1000):'',
    assistantPlainText(message)?'Recorded response: '+excerpt(assistantPlainText(message),1800):''].filter(Boolean).join('\n\n')
}

const sameSite=(a:Site,b:Site)=>a===b||JSON.stringify(a)===JSON.stringify(b)
export function exactRewindVersion(message:Message,versions:readonly Version[]):number|null{
  const i=message.versionIndex
  if(typeof i==='number'&&Number.isSafeInteger(i)&&i>=0&&i<versions.length&&(!message.siteSnapshot||sameSite(message.siteSnapshot,versions[i].site)))return i
  if(message.siteSnapshot){
    const matches=versions.flatMap((v,index)=>sameSite(message.siteSnapshot!,v.site)?[index]:[])
    if(matches.length===1)return matches[0]
  }
  return null
}
