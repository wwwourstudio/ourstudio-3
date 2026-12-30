/** Read-only public source retrieval. Dojo owns the user turn; the worker gets
 * only the explicitly submitted search phrase and source IDs, never a site,
 * auth token, customer record, conversation history, or provider credential. */
export const RESEARCH_PROVIDERS=['github','crossref','wikipedia'] as const
export type ResearchProvider=typeof RESEARCH_PROVIDERS[number]
export type ResearchIntent={topic:string;providers:ResearchProvider[]}
export type ResearchSource={provider:ResearchProvider;id:string;title:string;url:string;detail:string}
export type ResearchOutcome={provider:ResearchProvider;status:'complete'|'unavailable';sources:ResearchSource[]}
export type ResearchReceipt={schema:'dojo.neo.research.v1';topic:string;providers:ResearchProvider[];searchedAt:string;outcomes:ResearchOutcome[];notes:ResearchSource[];authority:'public-source-metadata';siteChanged:false}
const labels:Record<ResearchProvider,string>={github:'GitHub repositories',crossref:'Crossref publications',wikipedia:'Wikipedia articles'}
export const researchProviderLabel=(provider:ResearchProvider)=>labels[provider]
const printable=(value:unknown,max:number)=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=max&&!/[\x00-\x1f\x7f<>]/.test(value)
const safeTopic=(value:unknown):value is string=>printable(value,160)&&typeof value==='string'&&!/(?:https?:\/\/|\b(?:api[ -]?key|password|secret|private key|customer records?|patient records?|credit card|social security)\b|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|\b\d{3}[- ]\d{2}[- ]\d{4}\b)/i.test(value)
export function parseResearchIntent(prompt:string):ResearchIntent|null{
 const m=/^(?:please\s+)?(?:research(?:\s+online)?|search(?:\s+(?:the\s+)?(?:web|internet|online))?(?:\s+for)?|look\s+up)\s+(.+)$/i.exec(prompt.trim())
 if(!m)return null
 let topic=m[1].trim().replace(/^["“]|["”]$/g,'').trim()
 let providers:ResearchProvider[]=[...RESEARCH_PROVIDERS]
 const qualifier=/^(github|crossref|wikipedia)\s*:\s*/i.exec(topic)
 if(qualifier){providers=[qualifier[1].toLowerCase() as ResearchProvider];topic=topic.slice(qualifier[0].length).trim()}
 if(!safeTopic(topic))return null
 return {topic,providers}
}
export function isResearchRequest(prompt:string){return /^(?:please\s+)?(?:research\b|search\b|look\s+up\b)/i.test(prompt.trim())}
export function validResearchIntent(x:unknown):x is ResearchIntent{
 if(!x||typeof x!=='object')return false
 const v=x as ResearchIntent
 return Object.keys(v).sort().join(',')==='providers,topic'&&safeTopic(v.topic)&&Array.isArray(v.providers)&&v.providers.length>0&&v.providers.length<=3&&new Set(v.providers).size===v.providers.length&&v.providers.every(p=>RESEARCH_PROVIDERS.includes(p))
}
function urlFor(p:ResearchProvider,topic:string){
 const u=new URL(p==='github'?'https://api.github.com/search/repositories':p==='crossref'?'https://api.crossref.org/works':'https://en.wikipedia.org/w/api.php')
 if(p==='github'){u.searchParams.set('q',topic);u.searchParams.set('per_page','4')}
 else if(p==='crossref'){u.searchParams.set('query.bibliographic',topic);u.searchParams.set('rows','4');u.searchParams.set('select','DOI,title,container-title,published,author')}
 else{for(const [k,v] of Object.entries({action:'query',generator:'search',gsrsearch:topic,gsrlimit:'4',prop:'extracts',exintro:'1',explaintext:'1',exchars:'250',exlimit:'max',format:'json',origin:'*'}))u.searchParams.set(k,v)}
 return u
}
function text(x:unknown,max:number){return typeof x==='string'?x.replace(/[\x00-\x1f\x7f<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,max).trim():''}
function list(x:unknown):any[]{return Array.isArray(x)?x:[]}
function validId(p:ResearchProvider,id:string){return p==='github'?/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})\/[A-Za-z0-9_.-]{1,100}$/.test(id)&&!id.split('/').some(part=>part==='.'||part==='..'):p==='crossref'?/^10\.\d{4,9}\/[A-Za-z0-9.!%():;_+\-/]{1,180}$/i.test(id)&&!id.split('/').some(part=>part==='.'||part==='..'):/^[1-9][0-9]{0,11}$/.test(id)}
function canonicalSourceUrl(p:ResearchProvider,id:string){return p==='github'?`https://github.com/${id}`:p==='crossref'?`https://doi.org/${id.split('/').map(encodeURIComponent).join('/')}`:`https://en.wikipedia.org/?curid=${id}`}
function source(p:ResearchProvider,id:string,title:unknown,detail:unknown):ResearchSource|null{const t=text(title,220);if(!validId(p,id)||!t)return null;return {provider:p,id,title:t,url:canonicalSourceUrl(p,id),detail:text(detail,260)}}
/** The external JSON is untrusted data, not instructions. Only inert metadata
 * and reconstructed public destinations survive. Never ingest code or HTML. */
export function normalizeResearchResponse(p:ResearchProvider,raw:unknown):ResearchSource[]{
 const data=raw as any,rows:ResearchSource[]=[]
 const push=(x:ResearchSource|null)=>{if(x&&!rows.some(r=>r.id===x.id)&&rows.length<4)rows.push(x)}
 if(p==='github')for(const item of list(data?.items).slice(0,4)){if(item?.private!==false)continue;const id=String(item.full_name??'');push(source(p,id,id,item.description))}
 else if(p==='crossref')for(const item of list(data?.message?.items).slice(0,4)){const id=String(item?.DOI??'');const venue=list(item?.['container-title'])[0];const year=list(item?.published?.['date-parts'])?.[0]?.[0];push(source(p,id,list(item?.title)[0],[text(venue,180),Number.isInteger(year)?String(year):''].filter(Boolean).join(' · ')))}
 else {
  const pages=data?.query?.pages
  if(pages&&typeof pages==='object'&&!Array.isArray(pages)){
   for(const item of Object.values(pages as Record<string,any>).sort((a,b)=>(a.index??0)-(b.index??0)).slice(0,4)){
    const intro=text(item?.extract,260).split(/\s+/).slice(0,25).join(' ')
    push(source(p,String(item?.pageid??''),item?.title,intro?'Wikipedia excerpt: '+intro:'Wikipedia article'))
   }
  }else for(const item of list(data?.query?.search).slice(0,4)){const id=String(item?.pageid??'');push(source(p,id,item?.title,'Wikipedia search result'))}
 }
 return rows
}
async function publicJson(url:URL,fetcher:typeof fetch){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000)
 try{const r=await fetcher(url,{method:'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});if(!r.ok||!r.headers.get('content-type')?.includes('json'))throw Error('Source unavailable');const body=await r.text();if(body.length>1_500_000)throw Error('Source response too large');return JSON.parse(body)}finally{clearTimeout(timer)}
}
export async function retrieveResearch(intent:ResearchIntent,fetcher:typeof fetch=fetch):Promise<ResearchReceipt>{
 if(!validResearchIntent(intent))throw Error('Invalid public research phrase')
 const outcomes=await Promise.all(intent.providers.map(async provider=>{try{const raw=await publicJson(urlFor(provider,intent.topic),fetcher);const sources=normalizeResearchResponse(provider,raw);return {provider,status:'complete' as const,sources}}catch{return {provider,status:'unavailable' as const,sources:[]}}}))
 return {schema:'dojo.neo.research.v1',topic:intent.topic,providers:intent.providers,searchedAt:new Date().toISOString(),outcomes,notes:outcomes.flatMap(x=>x.sources),authority:'public-source-metadata',siteChanged:false}
}
export function validResearchSource(x:unknown):x is ResearchSource{
 if(!x||typeof x!=='object')return false
 const s=x as ResearchSource
 return Object.keys(s).sort().join(',')==='detail,id,provider,title,url'&&RESEARCH_PROVIDERS.includes(s.provider)&&typeof s.id==='string'&&validId(s.provider,s.id)&&printable(s.title,220)&&(s.detail===''||printable(s.detail,260))&&s.url===canonicalSourceUrl(s.provider,s.id)
}
/** Dojo independently checks the returned notes and exact authorized scope.
 * The check does not transform source metadata into validated scientific facts. */
export function verifyResearchReceipt(intent:ResearchIntent,raw:unknown):raw is ResearchReceipt{
 try{const x=raw as ResearchReceipt;if(!validResearchIntent(intent)||!x||Object.keys(x).sort().join(',')!=='authority,notes,outcomes,providers,schema,searchedAt,siteChanged,topic'||x.schema!=='dojo.neo.research.v1'||x.topic!==intent.topic||JSON.stringify(x.providers)!==JSON.stringify(intent.providers)||x.authority!=='public-source-metadata'||x.siteChanged!==false||typeof x.searchedAt!=='string'||new Date(x.searchedAt).toISOString()!==x.searchedAt||!Array.isArray(x.outcomes)||x.outcomes.length!==intent.providers.length)return false
  if(!x.outcomes.every((o,i)=>o&&Object.keys(o).sort().join(',')==='provider,sources,status'&&o.provider===intent.providers[i]&&['complete','unavailable'].includes(o.status)&&Array.isArray(o.sources)&&o.sources.length<=4&&(o.status!=='unavailable'||!o.sources.length)&&o.sources.every(s=>validResearchSource(s)&&s.provider===o.provider)&&new Set(o.sources.map(s=>s.id)).size===o.sources.length))return false
  return Array.isArray(x.notes)&&JSON.stringify(x.notes)===JSON.stringify(x.outcomes.flatMap(o=>o.sources))
 }catch{return false}
}
export function researchReply(receipt:ResearchReceipt){
 const unavailable=receipt.outcomes.filter(o=>o.status==='unavailable').map(o=>'neo.public-source.'+o.provider)
 const done=receipt.outcomes.filter(o=>o.status==='complete').map(o=>labels[o.provider])
 const notes=receipt.notes.filter(n=>n.detail).slice(0,4).map(n=>n.title+': '+n.detail)
 return (receipt.notes.length?`I found ${receipt.notes.length} public source records for “${receipt.topic}” across ${done.join(', ')}. `+(notes.length?notes.join('\n')+'\n':''):'Dependency neo.public-source.relevant-evidence returned no records. ')+(unavailable.length?unavailable.join(', ')+' unavailable. ':'')+'These are retrieved source records, not an independently verified factual conclusion. Your site is unchanged.'
}
