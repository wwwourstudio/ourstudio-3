import {gitHash,allowedSystemSource,type SourceChange} from './protectedSystemProject'
export type DojoSourceReceipt={schema:'ourstudio.dojo-source-leaf.v1';id:string;dojoId:string;neoId:string;jobId:string;revision:string;tree:string;path:string;blob:string;beforeSha256:string;afterSha256:string;compiledSha256:string;compiler:'esbuild-module-transform';graph:{id:string;actor:string;status:'complete'|'unavailable'|'pending'}[];status:'checked-not-applied'}
const sha=(x:unknown)=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
export function readDojoSourceReceipt(raw:unknown,change:SourceChange):DojoSourceReceipt|null{
 if(!raw||typeof raw!=='object')return null;const x=raw as DojoSourceReceipt
 if(x.schema!=='ourstudio.dojo-source-leaf.v1'||!sha(x.id)||!/^dojo-[a-f0-9]{16}$/.test(x.dojoId)||!/^neo-[a-f0-9]{16}$/.test(x.neoId)||!sha(x.jobId)||!gitHash(x.revision)||!gitHash(x.tree)||!allowedSystemSource(x.path)||!gitHash(x.blob)||x.revision!==change.revision||x.tree!==change.tree||x.path!==change.path||x.blob!==change.blob||!sha(x.beforeSha256)||!sha(x.afterSha256)||!sha(x.compiledSha256)||x.compiler!=='esbuild-module-transform'||x.status!=='checked-not-applied'||!Array.isArray(x.graph)||x.graph.map(n=>[n.id,n.actor,n.status].join(':')).join('|')!=='dojo:plan:Dojo:complete|neo:source-leaf:Neo:complete|verify:literal-and-digest:Verifier:complete|check:module-transform:Compiler:complete|check:whole-project:Compiler:unavailable|owner:proposal:Owner:pending')return null
 return x
}
