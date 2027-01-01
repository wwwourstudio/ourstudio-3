export const SOURCE_ASSEMBLY_TARGET='matrix-v4-97' as const
export const SOURCE_ASSEMBLY_OPERATION='axiom.exact-source-assembly.v1' as const
export const SOURCE_ASSEMBLY_INPUT='ourstudio.source-assembly-input.v1' as const
export type SourceAssemblyIntent={schema:typeof SOURCE_ASSEMBLY_INPUT;children:{kind:'source-leaf';digest:string}[]}
export const MAX_ASSEMBLY_CHILDREN=48
const hex=(x:unknown):x is string=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
export function validSourceAssemblyIntent(raw:unknown):raw is SourceAssemblyIntent{
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='children,schema')return false
 const x=raw as SourceAssemblyIntent
 return x.schema===SOURCE_ASSEMBLY_INPUT&&Array.isArray(x.children)&&x.children.length>=2&&x.children.length<=MAX_ASSEMBLY_CHILDREN&&x.children.every(c=>c&&Object.keys(c).sort().join(',')==='digest,kind'&&c.kind==='source-leaf'&&hex(c.digest))&&new Set(x.children.map(c=>c.digest)).size===x.children.length
}
export const SOURCE_ASSEMBLY_DESCRIPTOR={lane:'source-assembly',id:SOURCE_ASSEMBLY_OPERATION,leaf:SOURCE_ASSEMBLY_TARGET,project:'system:ourstudio',label:'Assemble independently verified disjoint source candidates',input:'2–48 exact encrypted source-leaf candidate digests, same owner/Matrix/source tree',output:'One deterministic owner-bound multi-leaf candidate; explicit compilation required; no publication authority',inputSchema:SOURCE_ASSEMBLY_INPUT,outputSchema:'ourstudio.source-assembly-receipt.v1',verifierId:'axiom.exact-source-assembly-verifier.v1',state:'candidate-only',load:()=>import('./runGraphBoundSourceAssembly'),validate:validSourceAssemblyIntent} as const
