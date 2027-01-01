import {sha256} from '../releaseProtocol'
import type {Envelope} from './draftTypes'
const bytes=new TextEncoder()
export const MAX_LOCAL_BYTES=128_000_000
const boundedRead=async(stream:ReadableStream<Uint8Array>)=>{
 const reader=stream.getReader(),parts:Uint8Array[]=[];let size=0
 try{while(true){const item=await reader.read();if(item.done)break;size+=item.value.byteLength;if(size>MAX_LOCAL_BYTES)throw Error('Local encrypted backup exceeds device budget.');parts.push(item.value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 const out=new Uint8Array(size);let offset=0;for(const part of parts){out.set(part,offset);offset+=part.byteLength}return out
}
async function pack(plain:Uint8Array<ArrayBuffer>){if(plain.byteLength>MAX_LOCAL_BYTES)throw Error('Local encrypted backup exceeds device budget.');if(typeof CompressionStream==='undefined')return {codec:'raw-v1' as const,payload:plain};return {codec:'gzip-v1' as const,payload:await boundedRead(new Blob([plain]).stream().pipeThrough(new CompressionStream('gzip')))}}
async function unpack(codec:Envelope['codec'],plain:ArrayBuffer){if(codec==='gzip-v1'){if(typeof DecompressionStream==='undefined')throw Error('Compressed backup reader unavailable.');return boundedRead(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip')))}return new Uint8Array(plain)}

/** Non-extractable browser key is held inside this session cipher. Legacy AAD
 * compatibility and exact bounded codec/digest admission are preserved. */
export function createDraftCipher(key:CryptoKey,account:string,check:()=>void){
  const aad = (storeName:string,id:string,tag:string,codec?:Envelope['codec'],digest?:string) =>
    codec?bytes.encode(JSON.stringify([storeName,account,id,tag,codec,digest])):
    storeName === 'drafts'
      ? bytes.encode(JSON.stringify([account,id,tag]))
      : bytes.encode(JSON.stringify([storeName,account,id,tag]))
  async function seal(storeName:string, id:string, value:unknown):Promise<Envelope> {
    check()
    const tag = crypto.randomUUID(),iv=crypto.getRandomValues(new Uint8Array(12))
    const json=JSON.stringify(value),digest=await sha256(json),packed=await pack(bytes.encode(json))
    check()
    const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(storeName,id,tag,packed.codec,digest)},key,packed.payload)
    return {tag,iv,body,codec:packed.codec,digest}
  }
  async function unseal<T>(storeName:string, id:string, row:Envelope):Promise<T>{
    if(row.codec!==undefined&&row.codec!=='gzip-v1'&&row.codec!=='raw-v1')throw Error('Backup codec invalid.')
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:row.iv,additionalData:aad(storeName,id,row.tag,row.codec,row.digest)},key,row.body)
    const json=new TextDecoder().decode(await unpack(row.codec,plain));check()
    if(row.codec&&await sha256(json)!==row.digest)throw Error('Backup digest mismatch.')
    return JSON.parse(json) as T
  }

 return {seal,unseal}
}
