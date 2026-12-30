import {sha256} from './releaseProtocol'
export type TutorialReferenceReceipt={schema:'ourstudio.neo.reference.v1';url:string;cardId:string;title:string;sourceRead:false;rights:'unverified';policy:'metadata-only';receiptHash:string}
export async function normalizeTutorialReference(raw:string):Promise<TutorialReferenceReceipt>{
 const url=new URL(raw)
 if(url.protocol!=='https:'||url.hostname!=='tympanus.net'||!url.pathname.startsWith('/codrops/')||url.username||url.password||url.port||url.search||url.hash||url.href.length>500)throw Error('Explicit Codrops public article link required.')
 const title=url.pathname.split('/').filter(Boolean).at(-1)!.slice(0,180)
 if(!title||!/^[A-Za-z0-9_.%-]+$/.test(title))throw Error('Unsupported tutorial reference identity.')
 const body={schema:'ourstudio.neo.reference.v1' as const,url:url.href,cardId:await sha256(url.href),title,sourceRead:false as const,rights:'unverified' as const,policy:'metadata-only' as const}
 return {...body,receiptHash:await sha256(JSON.stringify(body))}
}
export async function verifyTutorialReference(raw:string,note:unknown){try{return JSON.stringify(await normalizeTutorialReference(raw))===JSON.stringify(note)}catch{return false}}
