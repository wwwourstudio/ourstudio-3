export type RecordType='NS'|'A'|'AAAA'|'CNAME'|'TXT'
const kinds:Record<RecordType,number>={NS:2,A:1,AAAA:28,CNAME:5,TXT:16}
export function validPublicHostname(x:unknown,record=false):x is string{
 const pattern=record?/^(?:[_a-z0-9](?:[_a-z0-9-]{0,61}[_a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/:/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/
 return typeof x==='string'&&x.length<=253&&pattern.test(x)&&!/(?:^|\.)(localhost|local|test|invalid|example|internal|onion)$/.test(x)
}
export async function lookupPublicDns(hostname:string,type:RecordType,fetcher:typeof fetch=fetch):Promise<string[]>{
 if(!validPublicHostname(hostname,type!=='NS')||!Object.hasOwn(kinds,type))throw Error('Invalid public DNS record')
 const endpoint=new URL('https://dns.google/resolve')
 endpoint.searchParams.set('name',hostname);endpoint.searchParams.set('type',String(kinds[type]));endpoint.searchParams.set('edns_client_subnet','0.0.0.0/0')
 const response=await fetcher(endpoint,{credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
 if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))return []
 const reader=response.body?.getReader();if(!reader)return []
 const decoder=new TextDecoder('utf-8',{fatal:true});let text='',total=0
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>65536){await reader.cancel();return []}text+=decoder.decode(value,{stream:true})}text+=decoder.decode()}finally{reader.releaseLock()}
 const data=JSON.parse(text),exactName=hostname+'.'
 if(!data||data.Status!==0||data.TC!==false||!Array.isArray(data.Question)||data.Question.length!==1||data.Question[0]?.name?.toLowerCase()!==exactName||data.Question[0]?.type!==kinds[type]||!Array.isArray(data.Answer)||data.Answer.length>100)return []
 const records:string[]=[]
 for(const row of data.Answer){
  if(row?.name?.toLowerCase()!==exactName||row?.type!==kinds[type]||typeof row.data!=='string'||row.data.length>4096)continue
  if(type==='TXT'){if(!/^(?:"[^"\\]*")(?:\s+"[^"\\]*")*$/.test(row.data))continue;records.push([...row.data.matchAll(/"([^"\\]*)"/g)].map(m=>m[1]).join(''))}
  else records.push(row.data)
 }
 return [...new Set(records)]
}
