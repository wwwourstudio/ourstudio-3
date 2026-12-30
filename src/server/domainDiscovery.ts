/** A read-only adapter boundary. No provider credentials, network calls or
 * purchases are made here. GoDaddy availability is indicative, not a quote.
 * An unavailable name may be reserved or premium; only affirmative registration
 * evidence allows a "registered" result. */
export type DomainDiscovery =
 | {status:'unknown'|'unavailable'|'registered';hostname:string}
 | {status:'available';hostname:string;registrationMinor:number;renewalMinor:number|null;currency:string}
const hostnamePattern=/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const record=(value:unknown):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)
const amount=(value:unknown):value is number=>Number.isSafeInteger(value)&&Number(value)>=0
const price=(value:unknown)=>record(value)&&typeof value.currencyCode==='string'&&/^[A-Z]{3}$/.test(value.currencyCode)&&amount(value.value)?{currency:value.currencyCode,minor:value.value}:null
export function parseGoDaddyAvailability(hostname:string,response:unknown,registeredEvidence=false):DomainDiscovery{
 const unknown={status:'unknown',hostname} as const
 if(hostname.length>253||!hostnamePattern.test(hostname)||/^\d+(?:\.\d+)+$/.test(hostname))return unknown
 if(!record(response)||response.domain!==hostname||typeof response.available!=='boolean'||response.definitive!==true)return unknown
 if(response.available===false)return {status:registeredEvidence?'registered':'unavailable',hostname}
 // A conflict between independent registration evidence and availability is
 // expressly not safe to offer. Exclude unsupported inventory/premium fees.
 if(registeredEvidence||response.inventory!=='REGISTRY'||!Array.isArray(response.prices))return unknown
 const annual=response.prices.filter(p=>record(p)&&p.term==='YEAR'&&p.period===1)
 if(annual.length!==1||!record(annual[0]))return unknown
 const entry=annual[0]
 if(entry.fees!==undefined||entry.firstTermPrice!==undefined)return unknown
 const first=price(entry.price),renewal=price(entry.renewalPrice)
 if(!first||(entry.renewalPrice!==undefined&&(!renewal||renewal.currency!==first.currency)))return unknown
 // An omitted renewal price is unknown, not silently the registration price.
 return {status:'available',hostname,registrationMinor:first.minor,renewalMinor:renewal?.minor??null,currency:first.currency}
}

/** Read-only exact-host transport; callers must supply a server-held approved
 * secret, enforce owner authorization/rate limits, and never expose this secret
 * or upstream payload to clients. No automatic retry (especially on 429).
 * This adapter is not mounted as a production route. */
export async function discoverGoDaddyAvailability(hostname:string,token:string,fetcher:typeof fetch=fetch):Promise<DomainDiscovery>{
 const unknown={status:'unknown',hostname} as const
 if(hostname.length>253||!hostnamePattern.test(hostname)||/^\d+(?:\.\d+)+$/.test(hostname)||!token||/\s/.test(token))return unknown
 const endpoint=new URL('https://api.godaddy.com/v3/domains/check-availability')
 endpoint.searchParams.set('domain',hostname);endpoint.searchParams.set('optimizeFor','ACCURACY')
 try{
  const response=await fetcher(endpoint,{method:'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(8000)})
  if(!response.ok||!response.headers.get('content-type')?.toLowerCase().includes('application/json'))return unknown
  const reader=response.body?.getReader()
  if(!reader)return unknown
  const decoder=new TextDecoder('utf-8',{fatal:true})
  let total=0,payload=''
  try{
   for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>65536){await reader.cancel();return unknown}payload+=decoder.decode(value,{stream:true})}
   payload+=decoder.decode()
  }finally{reader.releaseLock()}
  return parseGoDaddyAvailability(hostname,JSON.parse(payload))
 }catch{return unknown}
}
