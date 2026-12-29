/** Private server authority may inject immutable, owner-provisioned bytes. Nothing is bundled. */
import {createHash} from 'node:crypto'
type Bytes=Uint8Array
type Pin={bytes:Bytes;sha256:string}
export type EngineeringReader={overview():unknown;module(index:number):unknown|null}
const hash=(s:unknown,len=40):s is string=>typeof s==='string'&&new RegExp('^[a-f0-9]{'+len+'}$').test(s)
function checked(pin:Pin){if(!hash(pin.sha256,64)||pin.bytes.byteLength>1500000||createHash('sha256').update(pin.bytes).digest('hex')!==pin.sha256)throw Error('Invalid engineering snapshot.');return JSON.parse(Buffer.from(pin.bytes).toString('utf8'))}
function text(x:unknown,max=4000){if(typeof x!=='string'||x.length>max)throw Error('Invalid engineering metadata.');return x}
function arr(x:unknown,max=3000):any[]{if(!Array.isArray(x)||x.length>max)throw Error('Invalid engineering metadata.');return x}
function id(x:unknown){const s=text(x,140);if(!/^[a-zA-Z0-9.:_-]+$/.test(s))throw Error('Invalid engineering identifier.');return s}
function sha(x:unknown){if(!hash(x)&&!hash(x,64))throw Error('Invalid engineering digest.');return x}
function path(x:unknown){const s=text(x,300);if(!/^[a-zA-Z0-9._@/-]+$/.test(s)||s.startsWith('/')||s.split('/').includes('..'))throw Error('Invalid source reference.');return s}
function ref(r:any){return {path:path(r.path),...(r.repository?{repository:path(r.repository)}:{}),...(r.gitBlob?{gitBlob:sha(r.gitBlob)}:{}),...(r.sha256?{sha256:sha(r.sha256)}:{}),...(r.commit?{commit:sha(r.commit)}:{}),...(r.sourceTree?{sourceTree:sha(r.sourceTree)}:{})}}
function projectLeaf(l:any,namespace=''){
 const status=text(l.status,80);if(!['source-declared','local-fixture-observed','doctrine-only','blocked','pending-owner-input','unconfigured'].includes(status))throw Error('Invalid historical status.')
 return {id:namespace+id(l.id),parent:namespace+id(l.parent),label:text(l.label,300),status,dependsOn:arr(l.dependsOn,150).map(d=>namespace+id(d)),sources:arr(l.sources,100).map(ref),checks:arr(l.checks,100).map(ref),observations:arr(l.observations,100).map(o=>({kind:text(o.kind,100),...(o.test?{test:path(o.test)}:{}),...(o.detail?{detail:text(o.detail)}:{}),...(o.reason?{reason:text(o.reason)}:{}),...(o.receiptSha256?{receiptSha256:sha(o.receiptSha256)}:{})})),...(l.reason?{reason:text(l.reason)}:{}),...(l.requiredQuestion?{requiredQuestion:text(l.requiredQuestion)}:{}),releaseEvidence:'unknown'}
}
function verifyTopology(groups:any[],leaves:any[]){const ids=new Set([...groups,...leaves].map(g=>g.id));if(ids.size!==groups.length+leaves.length)throw Error('Duplicate graph ID.');const by=new Map(leaves.map(l=>[l.id,l])),groupsBy=new Map(groups.map(g=>[g.id,g]));for(const g of groups){if(g.parent&&!groupsBy.has(g.parent)||g.children.some((s:string)=>!ids.has(s)))throw Error('Missing graph relation.');if(g.children.some((s:string)=>(by.get(s)||groupsBy.get(s))?.parent!==g.id))throw Error('Invalid graph containment.')};for(const l of leaves)if(!groupsBy.has(l.parent)||!groupsBy.get(l.parent).children.includes(l.id)||l.dependsOn.some((s:string)=>!by.has(s)))throw Error('Missing leaf relation.');const walk=(key:string,next:(key:string)=>string[],seen:Set<string>,active:Set<string>)=>{if(active.has(key))throw Error('Cyclic graph.');if(seen.has(key))return;active.add(key);next(key).forEach(k=>walk(k,next,seen,active));active.delete(key);seen.add(key)};let seen=new Set<string>();for(const l of leaves)walk(l.id,k=>by.get(k).dependsOn,seen,new Set());seen=new Set();for(const g of groups)walk(g.id,k=>groupsBy.get(k).children.filter((c:string)=>groupsBy.has(c)),seen,new Set())}
const count=(n:unknown)=>{if(!Number.isInteger(n)||Number(n)<0||Number(n)>100000)throw Error('Invalid inventory count.');return Number(n)}
function moduleView(m:any,index:number){
 return {index,path:path(m.path),blob:sha(m.blob),engineeringLeaves:arr(m.engineeringLeaves,100).map(id),symbols:arr(m.symbols).map(s=>({id:text(s.id,500),name:text(s.name,200),kind:text(s.kind,100),scope:text(s.scope,500),line:count(s.line),endLine:count(s.endLine),exported:s.exported===true})),imports:arr(m.imports).map(i=>({specifier:text(i.specifier,500),target:i.target?path(i.target):null,kind:text(i.kind,100),line:count(i.line)})),cssRules:arr(m.cssRules).map(r=>({selector:text(r.selector,3000),scope:text(r.scope,1000),line:count(r.line)})),tokens:arr(m.tokens).map(r=>({name:text(r.name,300),scope:text(r.scope,1000),line:count(r.line)})),jsxTags:arr(m.jsxTags).map(t=>text(t,300)),inlineStyleClassTokens:arr(m.inlineStyleClassTokens).map(t=>text(t,300))}
}
/** Only a verified dedicated host may create an instance; SHA binds separately supplied owner bytes.
 * Does not itself grant authority, read files, execute anything, or promote evidence. */
export function createEngineeringReader(pins:{graph:Pin;inventory:Pin;axiom?:Pin}):EngineeringReader{
 const g=checked(pins.graph),i=checked(pins.inventory),a=pins.axiom?checked(pins.axiom):null
 if(g.schema!=='ourstudio.private-engineering-graph.v1'||i.schema!=='ourstudio.private-module-inventory.v1'||!hash(g.source?.commit)||!hash(g.source?.tree)||g.source.commit!==i.commit||g.source.tree!==i.tree)throw Error('Mismatched source provenance.')
 const source={commit:g.source.commit,tree:g.source.tree,qualification:text(g.source.qualification,500)}
 const groups=arr(g.groups,100).map(v=>({id:id(v.id),label:text(v.label,300),parent:null as string|null,children:arr(v.children,256).map(id)})),leaves=arr(g.leaves,500).map(l=>projectLeaf(l))
 let axiomProvenance:null|Record<string,string>=null
 if(a){if(a.schema!=='ourstudio.private-axiom-engineering-graph.v1'||a.productionAuthorized!==false||a.hostGraphAnchor!=='runtime'||!hash(a.source?.canonicalAxiom)||!hash(a.source?.ourstudioCandidate)||!hash(a.source?.ourstudioCandidateTree))throw Error('Invalid Axiom evidence.');const anchor=groups.find(v=>v.id==='runtime');if(!anchor)throw Error('Missing Axiom anchor.');const ag=arr(a.groups,100).map(v=>({id:'axiom:'+id(v.id),label:text(v.label,300),parent:v.parent?'axiom:'+id(v.parent):anchor.id,children:arr(v.children,256).map(c=>'axiom:'+id(c))}));const roots=ag.filter(x=>x.parent===anchor.id);if(roots.length!==1)throw Error('Invalid Axiom root.');anchor.children.push(roots[0].id);groups.push(...ag);leaves.push(...arr(a.leaves,500).map(l=>projectLeaf(l,'axiom:')));axiomProvenance={canonicalAxiom:a.source.canonicalAxiom,ourstudioCandidate:a.source.ourstudioCandidate,ourstudioCandidateTree:a.source.ourstudioCandidateTree,...(a.source.localRepinTree?{localRepinTree:sha(a.source.localRepinTree)}:{})}}
 verifyTopology(groups,leaves)
 // Prerequisites are execution dependencies, distinct from navigational containment.
 // Affected downstream nodes are only a read-only proposal, never an execution grant.
 const by=new Map(leaves.map(l=>[l.id,l])),order:string[]=[],seen=new Set<string>()
 const visit=(key:string)=>{if(seen.has(key))return;seen.add(key);by.get(key)!.dependsOn.forEach(visit);order.push(key)}
 leaves.forEach(l=>visit(l.id))
 const projectedLeaves=leaves.map(l=>{const affected=new Set([l.id]);for(const key of order){const node=by.get(key)!;if(node.dependsOn.some(d=>affected.has(d)))affected.add(key)}return {...l,affectedDependents:order.filter(key=>key!==l.id&&affected.has(key))}})
 const modules=arr(i.modules,1000).map(moduleView),summary=modules.map(m=>({index:m.index,path:m.path,blob:m.blob,engineeringLeaves:m.engineeringLeaves,symbolCount:m.symbols.length,importCount:m.imports.length,cssRuleCount:m.cssRules.length}));if(new Set(modules.map(m=>m.path)).size!==modules.length)throw Error('Duplicate module.')
 const overview={schema:'ourstudio.engineering-admin-view.v1',source,axiomProvenance,groups,leaves:projectedLeaves,verificationOrder:order,modules:summary,warning:'Private historical source evidence only. Not proof of current runtime, release, or authorization.',productionAuthorized:false}
 return {overview:()=>structuredClone(overview),module:(index:number)=>Number.isSafeInteger(index)&&index>=0&&index<modules.length?structuredClone({schema:'ourstudio.engineering-module-view.v1',source,index,module:modules[index]}):null}
}
