/** Curated, immutable public metadata. This module does not read or execute GLSL.
 * A verified page yields one bounded source-read plan, not a renderer permit.
 * Protected UI supplies its current pair; no provider or private-source authority. */
import type {AxiomInstancePair} from './axiomSiteInstance'
const INDEX_SHA256='863bba0dfd46c45d9eb53238b1ee9403b1a5fdb044dba3ec8100602eb7d8c520'
const REPOSITORY='gokayfem/glsl-studies',REVISION='7de1e268d0eafcf161465ae3f73ac4f68b3f028d',TREE='2425352c539595286d30e9683622beb2743fe31f'
const encoder=new TextEncoder(),hex=(bytes:ArrayBuffer)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
const digest=async(algorithm:'SHA-1'|'SHA-256',bytes:Uint8Array)=>hex(await crypto.subtle.digest(algorithm,new Uint8Array(bytes)))
const sha=(v:unknown,n:number)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v)
const groupPattern=/^(original|showcase):[a-z0-9_]+$/
const pathPattern=/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.glsl$/
const ownScope=(pair:AxiomInstancePair)=>pair.role==='site'&&pair.subjectId==='system:ourstudio'&&/^private:[a-zA-Z0-9_.:@/-]{1,192}$/.test(pair.ownerScope)
export type ExactGlslBlob={path:string;blob:string;size:number}
export type IndexedGlslStudy=ExactGlslBlob&{id:string;collection:string;kind:'original'|'showcase';title:string;dependencies:ExactGlslBlob[];license:'MIT';rights:'review-required';runtime:'standalone-review'|'multipass-review'}
type IndexProvenance={path:string;blob:string;size:number;sha256:string}
type PinnedIndex={schema:string;repository:string;revision:string;tree:string;sourceCount:number;originalCount:number;showcaseCount:number;originalCollections:number;showcaseCollections:number;maxPageRows:number;sourceRead:false;executable:false;provenance:IndexProvenance[];pages:PageDescriptor[]}
type PageDescriptor={group:string;label:string;offset:number;count:number;path:string;sha256:string;bytes:number}
export type GlslStudyReadPlan={schema:'ourstudio.glsl-study-source-plan.v1';repository:string;revision:string;tree:string;indexSha256:string;pageSha256:string;ownerScope:string;subjectId:string;study:IndexedGlslStudy;sourceUrl:string;provenance:IndexProvenance[];sourceRead:false;rightsVerified:false;executionAuthorized:false;publishAuthorized:false}
type PageReader=(path:string)=>Promise<string>
const plain=(x:unknown):x is Record<string,unknown>=>!!x&&typeof x==='object'&&!Array.isArray(x)
const keys=(x:Record<string,unknown>,fields:string)=>Object.keys(x).sort().join(',')===fields
const blobValid=(value:unknown):value is ExactGlslBlob=>{if(!plain(value)||!keys(value,'blob,path,size'))return false;return typeof value.path==='string'&&pathPattern.test(value.path)&&value.path.length<=180&&sha(value.blob,40)&&Number.isInteger(value.size)&&Number(value.size)>0&&Number(value.size)<=512000}
function rowValid(value:unknown,group:string):value is IndexedGlslStudy{
 if(!plain(value)||!keys(value,'blob,collection,dependencies,id,kind,license,path,rights,runtime,size,title'))return false
 const [kind,collection]=group.split(':')
 if(value.kind!==kind||value.collection!==collection||typeof value.title!=='string'||!value.title.trim()||value.title.length>180||/[\x00-\x1f<>]/.test(value.title)||!blobValid({path:value.path,blob:value.blob,size:value.size})||!Array.isArray(value.dependencies)||value.dependencies.length>1||!value.dependencies.every(blobValid)||value.license!=='MIT'||value.rights!=='review-required')return false
 const path=value.path as string,stem=path.split('/').at(-1)!.slice(0,-5)
 if(value.id!=='glsl-study:'+group+':'+stem||!path.startsWith(kind==='original'?collection+'/':'showcases/'+collection+'/'))return false
 const isJfa=path==='showcases/sdf2d/fn-121-jfaStep2D.glsl'
 if(isJfa?value.dependencies.length!==1||value.dependencies[0].path!=='showcases/sdf2d/fn-121-jfaStep2D-buffer-a.glsl':value.dependencies.length!==0)return false
 return value.runtime===(isJfa||collection==='multipass'||collection==='world'?'multipass-review':'standalone-review')
}
export async function createGlslStudyIndex(rawIndex:string,readPage:PageReader){
 if(typeof rawIndex!=='string'||encoder.encode(rawIndex).length>20000||await digest('SHA-256',encoder.encode(rawIndex))!==INDEX_SHA256)throw Error('GLSL catalog root integrity check failed.')
 const index=JSON.parse(rawIndex) as PinnedIndex
 if(index.schema!=='ourstudio.glsl-study-index.v1'||index.repository!==REPOSITORY||index.revision!==REVISION||index.tree!==TREE||index.sourceCount!==1000||index.originalCount!==653||index.showcaseCount!==347||index.originalCollections!==44||index.showcaseCollections!==28||index.maxPageRows!==25||index.sourceRead!==false||index.executable!==false||!Array.isArray(index.pages)||index.pages.length!==79||!Array.isArray(index.provenance)||index.provenance.length!==4)throw Error('GLSL catalog root identity changed.')
function getDescriptor(group:string,offset:number):PageDescriptor{
 if(!groupPattern.test(group)||!Number.isInteger(offset)||offset<0||offset%25!==0)throw Error('Choose an indexed GLSL study collection and page.')
 const matches=index.pages.filter(p=>p.group===group&&p.offset===offset)
 if(matches.length!==1)throw Error('Unknown GLSL study page.')
 return matches[0]
}
function listGlslStudyCollections(pair:AxiomInstancePair){
 if(!ownScope(pair))throw Error('OurStudio protected tutorial scope required.')
 const groups=new Map<string,{id:string;label:string;count:number;pages:number}>()
 for(const p of index.pages){const g=groups.get(p.group)??{id:p.group,label:p.label,count:0,pages:0};g.count+=p.count;g.pages++;groups.set(p.group,g)}
 return [...groups.values()]
}
async function readGlslStudyPage(pair:AxiomInstancePair,group:string,offset:number):Promise<IndexedGlslStudy[]>{
 if(!ownScope(pair))throw Error('OurStudio protected tutorial scope required.')
 const expected=getDescriptor(group,offset),raw=await readPage(expected.path)
 if(typeof raw!=='string'||encoder.encode(raw).length!==expected.bytes||await digest('SHA-256',encoder.encode(raw))!==expected.sha256)throw Error('GLSL metadata page integrity check failed.')
 const page:unknown=JSON.parse(raw)
 if(!plain(page)||!keys(page,'group,offset,repository,revision,rows,schema,tree')||page.schema!=='ourstudio.glsl-study-page.v1'||page.repository!==REPOSITORY||page.revision!==REVISION||page.tree!==TREE||page.group!==group||page.offset!==offset||!Array.isArray(page.rows)||page.rows.length!==expected.count||page.rows.length>25||!page.rows.every(row=>rowValid(row,group))||new Set(page.rows.map(row=>row.id)).size!==page.rows.length)throw Error('GLSL metadata page identity check failed.')
 return structuredClone(page.rows)
}
async function selectGlslStudy(pair:AxiomInstancePair,group:string,offset:number,studyId:string):Promise<GlslStudyReadPlan>{
 const rows=await readGlslStudyPage(pair,group,offset),matches=rows.filter(row=>row.id===studyId)
 if(matches.length!==1)throw Error('Choose an exact indexed GLSL study ID.')
 const study=matches[0]
 return {schema:'ourstudio.glsl-study-source-plan.v1',repository:REPOSITORY,revision:REVISION,tree:TREE,indexSha256:INDEX_SHA256,pageSha256:getDescriptor(group,offset).sha256,ownerScope:pair.ownerScope,subjectId:pair.subjectId,study,sourceUrl:'https://raw.githubusercontent.com/'+REPOSITORY+'/'+REVISION+'/'+study.path,provenance:structuredClone(index.provenance),sourceRead:false,rightsVerified:false,executionAuthorized:false,publishAuthorized:false}
}
/** Use only after independently reselecting the current exact study. Exact text
 * provenance is not a shader compile, rights grant, or qualified component. */
async function verifySelectedGlslSource(pair:AxiomInstancePair,plan:GlslStudyReadPlan,bytes:Uint8Array,offset:number){
 const exact=await selectGlslStudy(pair,plan.study.kind+':'+plan.study.collection,offset,plan.study.id)
 if(JSON.stringify(exact)!==JSON.stringify(plan)||bytes.byteLength!==exact.study.size)throw Error('GLSL selected blob identity changed.')
 const prefix=encoder.encode('blob '+bytes.byteLength+'\0'),git=new Uint8Array(prefix.length+bytes.length);git.set(prefix);git.set(bytes,prefix.length)
 if(await digest('SHA-1',git)!==exact.study.blob)throw Error('GLSL selected blob integrity check failed.')
 const source=new TextDecoder('utf-8',{fatal:true}).decode(bytes)
 if(source.includes('\0'))throw Error('GLSL source must be UTF-8 text.')
 return {schema:'ourstudio.glsl-study-source-observation.v1' as const,plan:exact,sourceSha256:await digest('SHA-256',bytes),sourceRead:true as const,rightsVerified:false as const,executionAuthorized:false as const,publishAuthorized:false as const,source}
}
 return {listGlslStudyCollections,readGlslStudyPage,selectGlslStudy,verifySelectedGlslSource}
}
export type GlslStudyIndex=Awaited<ReturnType<typeof createGlslStudyIndex>>
export type GlslStudyCommand={kind:'collections'}|{kind:'page';group:string;offset:number}|{kind:'select';group:string;offset:number;studyId:string}|{kind:'invalid'}
export function parseGlslStudyCommand(raw:string):GlslStudyCommand|null{
 const q=raw.trim().replace(/^dojo[,!:]\s*/i,'')
 if(/^browse glsl(?: studies)?[.!]?$/i.test(q))return {kind:'collections'}
 const page=q.match(/^browse glsl ((?:original|showcase):[a-z0-9_]+)(?: page ([1-9][0-9]{0,2}))?[.!]?$/i)
 if(page)return {kind:'page',group:page[1].toLowerCase(),offset:(Number(page[2]??1)-1)*25}
 const selection=q.match(/^select glsl study (glsl-study:((?:original|showcase):[a-z0-9_]+):[A-Za-z0-9_-]+)(?: page ([1-9][0-9]{0,2}))?[.!]?$/i)
 if(selection)return {kind:'select',group:selection[2].toLowerCase(),studyId:selection[1],offset:(Number(selection[3]??1)-1)*25}
 return /^(?:browse glsl|select glsl)\b/i.test(q)?{kind:'invalid'}:null
}
export async function runGlslStudyInquiry(index:GlslStudyIndex,pair:AxiomInstancePair,command:GlslStudyCommand){
 if(!ownScope(pair))throw Error('OurStudio protected tutorial scope required.')
 const collections=index.listGlslStudyCollections(pair)
 if(command.kind==='invalid')throw Error('Use Browse GLSL studies, Browse GLSL original:mechanical page 1, or Select GLSL study <exact ID> page 1.')
 if(command.kind==='collections')return {kind:'collections' as const,collections,reply:'The curated GLSL library has 1,000 exact study references: 44 original collections and 28 adapted showcase groups. Choose a collection in the tutorial library, or use Browse GLSL original:mechanical page 1. References are not executable.'}
 if(command.kind==='page'){const group=collections.find(g=>g.id===command.group);if(!group)throw Error('Unknown GLSL collection. Browse GLSL studies first.');const rows=await index.readGlslStudyPage(pair,command.group,command.offset);return {kind:'page' as const,rows,reply:group.label+' · page '+(command.offset/25+1)+' of '+group.pages+'\n'+rows.map(r=>r.title+' · '+r.id).join('\n')+'\nChoose an exact study ID. Its source and rights still need review.'}}
 const plan=await index.selectGlslStudy(pair,command.group,command.offset,command.studyId)
 return {kind:'selection' as const,plan,reply:'Selected '+plan.study.title+'. The exact shader reference and revision are pinned. '+(plan.study.runtime==='multipass-review'?'This study needs a separate multipass contract. ':'')+'Next, review the immutable source, applicable MIT notices and a qualified renderer. Nothing was executed or published.'}
}
