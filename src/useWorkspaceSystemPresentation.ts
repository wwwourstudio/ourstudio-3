import {useState} from 'react'
import type {User} from 'firebase/auth'
import type {LogEntry,LogFilter,SelectedElement} from './builderData'
import type {ContextMenuTab} from './PreviewContextMenu'
import type {DepNode} from './dependencyMap'
import type {GraphLeafValue} from './components/GraphParameters'
import type {useSystemEditorScope} from './useSystemEditorScope'
import {useSystemGraphPresentation} from './useSystemGraphPresentation'
import {protectedGraphCommand} from './protectedGraphCommand'

type SystemScope=ReturnType<typeof useSystemEditorScope>
type Ports={setMobilePanel:(panel:'chat'|'preview')=>void;setNotice:(message:string)=>void}
/** Owner presentation only. Matrix/source authority and worker dispatch remain
 * in the existing system scope and its fail-closed protected graph command. */
export function useWorkspaceSystemPresentation(systemUser:User|null,systemScope:SystemScope,{setMobilePanel,setNotice}:Ports){
 const {sourceProjectSite,sourceTree,sourceLogs}=useSystemGraphPresentation(systemUser,systemScope)
 const [sourceDrawerOpen,setSourceDrawerOpen]=useState(false),[sourceLogFilter,setSourceLogFilter]=useState<LogFilter>('all'),[sourceMapFocusKey,setSourceMapFocusKey]=useState(0),[focusedMatrixGraph,setFocusedMatrixGraph]=useState<string|null>(null)
 function editSourceGraphLeaf(node:DepNode):GraphLeafValue|null{
  if(!systemScope.ready||!systemScope.matrixRuntime)return null
  const element=systemScope.renderedGraph?.elements.find(e=>e.id===(node.elementId??node.id));if(!element)return null
  const kind=element.kind==='className'||!element.textValue?'className':'label',initial=kind==='className'?element.classValue:element.textValue
  if(!initial)return null
  return {value:initial,label:kind==='className'?'CSS classes':'Text',actionLabel:'Prepare change with Dojo',onCommit:value=>{const prompt=systemScope.matrixRuntime?.sourceProjectEditPrompt(element,value,kind);if(!prompt)return false;systemScope.askDojo(prompt);setMobilePanel('chat');return true}}
 }
 function openSystemLogComponent(entry:LogEntry){
  const id=entry.depNodeId;if(!id||!sourceTree.nodeMap[id]){const runtime=systemScope.matrixRuntime,path=id&&runtime?.pathFromModuleId(id);if(path&&systemScope.sourceDiagnostics?.moduleGraph?.files.some(f=>f.path===path)){systemScope.inspectSourceFile(path);setSourceDrawerOpen(false);setMobilePanel('preview');return}setNotice('This diagnostic has no exact mapped component yet. Audit the source graph first.');return}
  systemScope.selectElement(id);systemScope.navigate('dependencies');setSourceMapFocusKey(v=>v+1);setSourceDrawerOpen(false);setMobilePanel('preview')
 }
 function inspectCompilerDiagnostic(id:string){
  if(sourceTree.nodeMap[id]){systemScope.selectElement(id);systemScope.navigate('dependencies');setSourceMapFocusKey(n=>n+1);setMobilePanel('preview')}
  else {const runtime=systemScope.matrixRuntime,path=runtime?.pathFromModuleId(id);if(path&&systemScope.sourceDiagnostics?.moduleGraph?.files.some(f=>f.path===path)){systemScope.inspectSourceFile(path);setMobilePanel('preview')}else setNotice('This compiler diagnostic has no exact mapped component yet. Audit source first.')}
 }
 function inspectGraphElement(id:string){
  if(id.startsWith('generated-code:')){systemScope.inspectGenerated(id.slice(15));setMobilePanel('preview');return}
  const runtime=systemScope.matrixRuntime;if(!systemScope.ready||!runtime)return
  const fn=systemScope.sourceDiagnostics?.moduleGraph?runtime.sourceFunctionById(systemScope.sourceDiagnostics.moduleGraph,id):null,path=fn?.path??runtime.pathFromModuleId(id)
  if(path){systemScope.inspectSourceFile(path,fn??undefined);setMobilePanel('preview')}else{systemScope.inspectElement(id);setMobilePanel('chat')}
 }
 function authorGraph(prompt:string){if(systemScope.requestedDojo){setNotice('Wait for the current Dojo request.');return}systemScope.askDojo(prompt)}
 function graphCommand(mode:'audit'|'repair',id:string){systemScope.askDojo(protectedGraphCommand(mode,id,sourceTree.nodeMap[id],systemScope.faultElement));setMobilePanel('chat')}
 function selectCanvasElement(id:string,visual?:SelectedElement){systemScope.selectElement(id,visual);if(id)setMobilePanel('chat')}
 function openCanvasGraphLeaf(id:string){systemScope.selectElement(id);systemScope.navigate('dependencies');setMobilePanel('preview')}
 function editCanvasLeaf(id:string,tab:ContextMenuTab){systemScope.selectElement(id,systemScope.selectedVisual??undefined);systemScope.setSelectionTab(tab);systemScope.setSelectionInspectorOpen(true);setMobilePanel('chat')}
 return {sourceProjectSite,sourceTree,sourceLogs,sourceDrawerOpen,setSourceDrawerOpen,sourceLogFilter,setSourceLogFilter,sourceMapFocusKey,
  focusedGraphName:focusedMatrixGraph??sourceTree.root.label,setFocusedMatrixGraph,editSourceGraphLeaf,openSystemLogComponent,inspectCompilerDiagnostic,inspectGraphElement,authorGraph,graphCommand,selectCanvasElement,openCanvasGraphLeaf,editCanvasLeaf}
}
export type WorkspaceSystemPresentation=ReturnType<typeof useWorkspaceSystemPresentation>
