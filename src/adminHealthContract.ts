/** Read-only platform facts. Never include customer records, endpoint addresses, secrets or arbitrary tool data. */
export const ADMIN_GRAPH_RECIPE='ourstudio.platform-health.v1' as const
export const ADMIN_NODES=[
 {id:'editor',label:'Studio editor',dependsOn:[]},
 {id:'planner',label:'Dojo planning',dependsOn:['editor']},
 {id:'compiler',label:'Graph compiler',dependsOn:['planner']},
 {id:'private-history',label:'Private history',dependsOn:['editor']},
 {id:'runtime',label:'Private AI runtime',dependsOn:['planner']},
 {id:'endpoint',label:'Service connections',dependsOn:['compiler']},
 {id:'release',label:'Release authority',dependsOn:['compiler','private-history','endpoint']},
 {id:'hosting',label:'Hosting',dependsOn:['release']},
] as const
export type AdminNodeId=typeof ADMIN_NODES[number]['id']
export type AdminStatus='unknown'|'unavailable'|'declared'|'verified-local'|'verified-runtime'
export type AdminEvidence={id:AdminNodeId;status:AdminStatus;receipt?:string}
export type AdminNode=AdminEvidence&{label:string;dependsOn:readonly string[]}
export type AdminManifest={recipe:typeof ADMIN_GRAPH_RECIPE;nodes:AdminNode[];mode:'fixture'|'runtime'}
const statuses:AdminStatus[]=['unknown','unavailable','declared','verified-local','verified-runtime']
const ids=new Set<string>(ADMIN_NODES.map(n=>n.id))
const digest=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
export function makeAdminManifest(raw:unknown,mode:'fixture'|'runtime'):AdminManifest{
 const rows=Array.isArray(raw)?raw:[]
 return {recipe:ADMIN_GRAPH_RECIPE,mode,nodes:ADMIN_NODES.map(n=>{
  const matches=rows.filter(r=>r?.id===n.id)
  const row=matches.length===1?matches[0]:null
  const status:AdminStatus=row&&statuses.includes(row.status)&&(!row.status.startsWith('verified')||digest(row.receipt))&&!(mode==='fixture'&&row.status==='verified-runtime')?row.status:'unknown'
  return {id:n.id,label:n.label,dependsOn:n.dependsOn,status,...(status.startsWith('verified')&&digest(row?.receipt)?{receipt:row.receipt}:{})}
 })}
}
export function readAdminManifest(raw:unknown):AdminManifest|null{
 if(!raw||typeof raw!=='object')return null
 const m=raw as AdminManifest
 if(m.recipe!==ADMIN_GRAPH_RECIPE||!['fixture','runtime'].includes(m.mode)||!Array.isArray(m.nodes)||m.nodes.length!==ADMIN_NODES.length||m.nodes.some(n=>!n||!ids.has(n.id)))return null
 return makeAdminManifest(m.nodes,m.mode)
}
export function adminQuestion(manifest:AdminManifest,text:string){
 const q=text.trim().toLowerCase().replace(/[?.!]+$/,'')
 const routes:Record<string,AdminNodeId|'all'>={'status':'all','platform status':'all','what needs attention':'all','how is ourstudio doing':'all','show dependency graph':'all','editor status':'editor','planner status':'planner','compiler status':'compiler','history status':'private-history','dojo runtime status':'runtime','service connections':'endpoint','release status':'release','hosting status':'hosting'}
 const target=routes[q]
 if(!target)return {reply:'I can report only the platform status and its saved evidence. I cannot make changes, access customer records, inspect credentials, or call external systems. Ask about the compiler, private history, runtime, service connections, release or hosting.',nodes:[] as AdminNode[]}
 const nodes=manifest.nodes.filter(n=>target==='all'||n.id===target)
 return {reply:manifest.mode==='fixture'?'Local test evidence only. This is not live platform health.':'Current allowlisted platform evidence only. Unknown means not verified.',nodes}
}
