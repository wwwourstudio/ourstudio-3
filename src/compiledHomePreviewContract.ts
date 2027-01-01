import {validCompiledHomeStylesheet,type CompiledHomeStylesheet} from './compiledHomeStylesheet'
import {canonicalJson,sha256} from './releaseProtocol'
import {validLeafCandidate,validLeafCompileReceipt,leafCandidateIdentity,type LeafCandidate,type LeafCompileReceipt} from './dojoSourceLeafPlan'
import {verifySourceLeafGraphBinding,type SourceLeafGraphBinding} from './sourceLeafGraphOperationReceipt'
export const MAX_COMPILED_HOME_MARKUP=200_000
export const COMPILED_HOME_PATHS=['src/components/StudioHome.tsx','src/components/BrandLogo.tsx'] as const
export type CompiledHomePreviewRequest={schema:'ourstudio.compiled-home-preview-request.v1';explicit:true;candidate:LeafCandidate;before:Record<string,string>;binding:SourceLeafGraphBinding;receipt:LeafCompileReceipt}
export type CompiledHomePreview={schema:'ourstudio.compiled-home-preview.v2';ownerScope:string;candidateDigest:string;sourceRevision:string;sourceTree:string;matrixRevision:number;matrixDigest:string;graphReceiptDigest:string;compilerOutputDigest:string;path:string;bundler:string;baselineMarkupDigest:string;markupDigest:string;markup:string;stylesheet:CompiledHomeStylesheet;cssDigest:string;baselineCssDigest:string;scope:'isolated-owner-local-home-static-ssr';sourceChanged:false;productionAuthorized:false;previewDigest:string}
const hex=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const obj=(s:unknown):s is Record<string,unknown>=>Boolean(s&&typeof s==='object'&&!Array.isArray(s))
const utf8=(s:string)=>new TextEncoder().encode(s).length
export async function validCompiledHomeRequest(owner:string,raw:unknown):Promise<boolean>{
 if(!owner||!obj(raw)||Object.keys(raw).sort().join(',')!=='before,binding,candidate,explicit,receipt,schema'||raw.schema!=='ourstudio.compiled-home-preview-request.v1'||raw.explicit!==true||!validLeafCandidate(raw.candidate)||raw.candidate.edits.length!==1||!obj(raw.before)||!validLeafCompileReceipt(raw.receipt)||raw.receipt.status!=='clean'||!obj(raw.binding))return false
 const c=raw.candidate,r=raw.receipt,e=c.edits[0],digest=await sha256(leafCandidateIdentity(c));if(!COMPILED_HOME_PATHS.some(p=>p===e.path)||c.schema==='ourstudio.source-leaf-candidate.v2'&&c.ownerScope!==await sha256(owner)||Object.keys(raw.before).length!==1||typeof raw.before[e.id]!=='string'||utf8(raw.before[e.id] as string)>512000||r.revision!==c.revision||r.tree!==c.tree||r.candidateDigest!==digest)return false
 return await verifySourceLeafGraphBinding(owner,{candidate:c,before:raw.before as Record<string,string>},raw.binding)
}
export async function sealCompiledHomePreview(request:CompiledHomePreviewRequest,markup:string,baselineMarkupDigest:string,bundler:string,stylesheet:CompiledHomeStylesheet,baselineCssDigest:string):Promise<CompiledHomePreview>{
 const b=request.binding,markupDigest=await sha256(markup)
 if(!markup.includes('data-system-home-preview')||!markup.trim()||utf8(markup)>MAX_COMPILED_HOME_MARKUP||!hex(baselineMarkupDigest)||baselineMarkupDigest===markupDigest||!validCompiledHomeStylesheet(stylesheet)||stylesheet.markupDigest!==markupDigest||!hex(baselineCssDigest)||!/^\d+\.\d+\.\d+$/.test(bundler))throw Error('No qualified Home visual change.')
 const body:Omit<CompiledHomePreview,'previewDigest'>={schema:'ourstudio.compiled-home-preview.v2',ownerScope:b.ownerScope,candidateDigest:b.candidateDigest,sourceRevision:b.sourceRevision,sourceTree:b.sourceTree,matrixRevision:b.matrixRevision,matrixDigest:b.matrixDigest,graphReceiptDigest:b.receiptDigest,compilerOutputDigest:request.receipt.outputDigest,path:request.candidate.edits[0].path,bundler,baselineMarkupDigest,markupDigest,markup,stylesheet,cssDigest:await sha256(stylesheet.css),baselineCssDigest,scope:'isolated-owner-local-home-static-ssr',sourceChanged:false,productionAuthorized:false}
 return {...body,previewDigest:await sha256(canonicalJson(body))}
}
export async function readCompiledHomePreview(raw:unknown,request:CompiledHomePreviewRequest):Promise<CompiledHomePreview|null>{
 if(!obj(raw)||typeof raw.markup!=='string'||utf8(raw.markup)>MAX_COMPILED_HOME_MARKUP||!hex(raw.baselineMarkupDigest)||typeof raw.bundler!=='string'||!validCompiledHomeStylesheet(raw.stylesheet)||!hex(raw.baselineCssDigest))return null
 try{const expected=await sealCompiledHomePreview(request,raw.markup,raw.baselineMarkupDigest,raw.bundler,raw.stylesheet,raw.baselineCssDigest);return canonicalJson(expected)===canonicalJson(raw)?expected:null}catch{return null}
}
