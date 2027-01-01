import {useMemo} from 'react'
import {useGraphOperationProjection} from './useGraphOperationProjection'
import type {User} from 'firebase/auth'
import type {useSystemEditorScope} from './useSystemEditorScope'
import type {DepNode,DependencyCompileResult} from './dependencyMap'

// Never construct or expose the protected source graph before scope admission.
const unavailableRoot:DepNode={id:'protected-source-unavailable',label:'Protected source unavailable',sublabel:'Owner scope not admitted',kind:'site',status:'warning',ownStatus:'warning',issues:[],issueCount:0,errorCount:0,warningCount:0,children:[]}
const unavailable:DependencyCompileResult={root:unavailableRoot,nodeMap:{[unavailableRoot.id]:unavailableRoot},parentMap:{[unavailableRoot.id]:null},totalNodes:0,errorCount:0,warningCount:0,okCount:0,compiled:false}

/** Derive the exact owner-authorized graph view, candidate records and diagnostics. */
import {useEffect,useState} from 'react'
type GraphCompileIssue={id:string;reason:string;detail:string}
type GraphCompileReport={owner:string;revision:number;target:string;issues:GraphCompileIssue[];requiredIds:string[]}
function projectCompileIssues(root:DepNode,reports:GraphCompileReport[]):DepNode{
 const by=new Map<string,Map<string,import('./dependencyMap').DepIssue>>()
 for(const report of reports)for(const issue of report.issues){const row=by.get(issue.id)??new Map();row.set(issue.reason,{id:issue.id+':compile:'+issue.reason,severity:'error',code:'GRAPH_'+issue.reason.toUpperCase().replace(/-/g,'_'),message:issue.detail,fixLabel:'Inspect exact blocked leaf'});by.set(issue.id,row)}
 const walk=(n:DepNode):DepNode=>{const children=n.children.map(walk),extra=[...(by.get(n.id)?.values()??[])],delta=extra.length+children.reduce((sum,c,i)=>sum+c.errorCount-n.children[i].errorCount,0);if(!delta)return n;return {...n,children,issues:[...n.issues,...extra],ownStatus:extra.length?'error':n.ownStatus,status:'error',errorCount:n.errorCount+delta,issueCount:n.issueCount+delta}}
 return by.size?walk(root):root
}
export function useSystemGraphPresentation(systemUser:User|null,systemScope:ReturnType<typeof useSystemEditorScope>){
 const operationEvidence=useGraphOperationProjection(systemUser,systemScope.ready,systemScope.matrixDraft,systemScope.sourceDiagnostics?.moduleGraph)
 const runtime=systemUser&&systemScope.ready?systemScope.matrixRuntime:null
 const key=systemUser&&systemScope.ready?systemUser.uid+':'+systemScope.matrixDraft.revision:''
 const [compileState,setCompileState]=useState<{key:string;reports:GraphCompileReport[]}>({key:'',reports:[]})
 useEffect(()=>{if(!systemUser||!key)return;const owner=systemUser.uid,revision=systemScope.matrixDraft.revision;const receive=(event:Event)=>{const data=(event as CustomEvent<GraphCompileReport>).detail;if(!data||data.owner!==owner||data.revision!==revision||typeof data.target!=='string'||!Array.isArray(data.issues)||!Array.isArray(data.requiredIds)||data.issues.length>20000||!data.issues.every(i=>i&&typeof i.id==='string'&&typeof i.reason==='string'&&typeof i.detail==='string'))return;setCompileState(old=>{const prior=old.key===key?old.reports:[],checked=new Set(data.requiredIds);return {key,reports:[...prior.filter(r=>r.target!==data.target).map(r=>({...r,issues:r.issues.filter(i=>!checked.has(i.id))})).filter(r=>r.issues.length),data]}})};window.addEventListener('ourstudio-graph-compile-issues',receive);return ()=>window.removeEventListener('ourstudio-graph-compile-issues',receive)},[systemUser,key,systemScope.matrixDraft.revision])
 const currentReports=compileState.key===key?compileState.reports:[]
 const sourceProjectSite=useMemo(()=>{if(!runtime)return null;try{return runtime.sourceProjectMetadata()}catch{return null}},[runtime])
 const sourceModulesTree=useMemo(()=>runtime&&systemScope.showFullSourceGraph&&systemScope.sourceDiagnostics?.moduleGraph?runtime.sourceModulesAsDependencyTree(systemScope.sourceDiagnostics.moduleGraph):null,[runtime,systemScope.showFullSourceGraph,systemScope.sourceDiagnostics?.moduleGraph]);
 const sourceTree=useMemo(()=>{if(!runtime)return unavailable;const root=systemScope.renderedGraph?.root??runtime.sourceProjectDependencyRoot(),modules=sourceModulesTree;const candidates:import('./dependencyMap').DepNode[]=systemScope.generatedComponents.map(c=>({id:'draft-component:'+c.graph.component,label:c.graph.component,sublabel:'Neo-generated reusable source graph · pending project compilation',kind:'group',status:'warning',ownStatus:'warning',issues:[],issueCount:c.files.length,errorCount:0,warningCount:c.files.length,children:c.files.map(file=>({id:'generated-code:'+file.path,label:file.path.split('/').at(-1)??file.path,sublabel:file.path,kind:'leaf',elementId:'generated-code:'+file.path,requirementIds:(c.graph.leaves.find(n=>n.id===file.leafId)?.children??[]).flatMap(id=>{const dependency=c.files.find(f=>f.leafId===id);return dependency?['generated-code:'+dependency.path]:[]}),status:'warning',ownStatus:'warning',issues:[{id:'generated-code:'+file.path+':compile',severity:'warning',code:'SOURCE_COMPONENT_NOT_COMPILED',message:'Neo code generated and independently checked as a leaf; source project compilation and publication are pending.',fixLabel:'Review code'}],issueCount:1,errorCount:0,warningCount:1,children:[]}))}))
 const conversation=systemScope.conversationGraph,agentIds=new Set(['dojo-execution-map','neo-execution-map']),agents=conversation?.children.filter(n=>agentIds.has(n.id))??[],conversationOnly=conversation?{...conversation,children:conversation.children.filter(n=>!agentIds.has(n.id))}:null;
 const tasks=systemScope.queue?runtime.sourceProjectTaskGraph(systemScope.queue):null;const matrix=runtime.buildMatrixGraph({rendered:root.children,modules,agents,tasks,conversation:conversationOnly,candidates:[...candidates,...operationEvidence]},systemScope.matrixDraft);return runtime.sourceProjectCompileResult(projectCompileIssues(matrix,currentReports))},[systemUser,systemScope.renderedGraph,sourceModulesTree,systemScope.sourceDiagnostics?.diagnostics,systemScope.generatedComponents,systemScope.queue,systemScope.conversationGraph,systemScope.matrixDraft,systemScope.ready,systemScope.matrixRuntime,operationEvidence,currentReports])
 const sourceLogs=useMemo(()=>runtime?[...runtime.sourceProjectLogs(sourceTree.root,sourceTree),...(systemScope.sourceDiagnostics?.diagnostics??[]).map((d,i)=>({id:10000+i,level:'error' as const,source:'Local source compiler',message:d.path+':'+d.line+':'+d.column+' · TS'+d.code,time:'Current',depNodeId:systemScope.sourceDiagnostics?.moduleGraph?.files.some(f=>f.path===d.path)?'source-module:'+d.path:'design-393'})),...(systemScope.sourceStatus?[{id:20000,level:'info' as const,source:'Dojo / Neo',message:systemScope.sourceStatus.message,time:'Current'}]:[])]:[],[runtime,sourceTree,systemScope.sourceDiagnostics,systemScope.sourceStatus])
 return {sourceProjectSite,sourceTree,sourceLogs}
}
