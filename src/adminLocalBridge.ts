const APEX='https://ourstudio.world',LOCAL='http://127.0.0.1:8795'
let paired:{id:string;expiresAt:number}|null=null
const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(b instanceof Uint8Array?b:new Uint8Array(b)).map(n=>n.toString(16).padStart(2,'0')).join('')
export const localBridgeAvailable=()=>typeof location!=='undefined'&&location.origin===APEX
export const localBridgeConnected=()=>localBridgeAvailable()&&Boolean(paired&&paired.expiresAt>Date.now())
export function disconnectLocalAdmin(){paired=null;if(typeof window!=='undefined')window.dispatchEvent(new Event('ourstudio-local-admin-paired'))}
async function hmac(code:string,text:string){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(code),{name:'HMAC',hash:'SHA-256'},false,['sign']);return hex(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(text)))}
/** Explicit owner pairing. No Firebase token is sent until the local service
 * demonstrates possession of the manually supplied private code. */
export async function pairLocalAdmin(code:string){if(!localBridgeAvailable()||!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error('Enter the code shown by your local OurStudio runner.');const nonce=hex(crypto.getRandomValues(new Uint8Array(32))),proof=await hmac(code,'client|'+APEX+'|'+nonce);const response=await fetch(LOCAL+'/api/admin-local/pair',{method:'POST',mode:'cors',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({nonce,proof})});if(!response.ok)throw Error('Local connection was not authorized.');const r=await response.json();if(!/^[a-f0-9]{64}$/.test(r.id)||!/^[a-f0-9]{64}$/.test(r.challenge)||!Number.isSafeInteger(r.expiresAt)||r.expiresAt<=Date.now()||r.expiresAt>Date.now()+16*60_000||r.proof!==await hmac(code,'server|'+APEX+'|'+nonce+'|'+r.id+'|'+r.challenge+'|'+r.expiresAt))throw Error('Local runner could not be authenticated.');paired={id:r.id,expiresAt:r.expiresAt};window.dispatchEvent(new Event('ourstudio-local-admin-paired'))}
/** Existing relative admin paths only. Never accepts arbitrary destinations. */
export function adminFetch(path:string,init:RequestInit={}):Promise<Response>{if(!/^\/api\/admin(?:\/|\?|$)/.test(path)||path.includes('\\')||!/^\/api\/admin(?:\/|$)/.test(new URL(path,LOCAL).pathname))throw Error('Invalid private admin path.');if(!localBridgeConnected())return fetch(path,init);const headers=new Headers(init.headers);headers.set('X-OurStudio-Local-Session',paired!.id);return fetch(LOCAL+path,{...init,headers,mode:'cors',cache:'no-store'})}

/** Transcript material is never routed through the generic fallback fetch. Only
 * the pinned owner-local origin and its explicitly paired service are allowed. */
export function localChatRollupFetch(path:'/api/admin/native-chat-rollup/status'|'/api/admin/native-chat-rollup',init:RequestInit={}):Promise<Response>{
 if(path!=='/api/admin/native-chat-rollup/status'&&path!=='/api/admin/native-chat-rollup'||init.method!==(path.endsWith('/status')?'GET':'POST'))return Promise.reject(Error('Invalid local chat rollup operation.'))
 const same=typeof location!=='undefined'&&location.origin===LOCAL;if(!same&&!localBridgeConnected())return Promise.reject(Error('Local chat rollup connection unavailable.'))
 const headers=new Headers(init.headers);if(!same)headers.set('X-OurStudio-Local-Session',paired!.id)
 return fetch(LOCAL+path,{...init,headers,mode:same?'same-origin':'cors',credentials:'omit',redirect:'error',cache:'no-store'})
}
export const localChatRollupConnected=()=>typeof location!=='undefined'&&(location.origin===LOCAL||localBridgeConnected())
