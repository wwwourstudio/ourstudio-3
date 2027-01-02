import type {AdminDojoDispatchContext} from './dispatchTypes'
import {auth} from '../firebase'
import {matrixRequestOpening,sendOwnerMatrixRequest,parseOwnerMatrixRequest} from '../naturalGraphPlannerChat'
import {WORKFLOW_LIBRARY,parseWorkflowChatCommand,workflowTaskLabel} from '../workflowLibrary'
import {sourceProjectSelectionRequest} from '../sourceProjectGraph'
import {planSourceModuleClosure,sourceFunctionById,pathFromModuleId} from '../sourceModuleGraph'
import type {MatrixGraphCommand} from '../matrixGraphDraft'
/** Existing selection, graph, workflow and navigation admission; rewrite only known commands. */
export function planDispatch({ownerGraphUser,matrixGraphRevision,selectedSourceElement,onMatrixGraphCheck,onMatrixGraphCommand,graphReview,controller,mounted,setInput,setRows,setBusy,setMatrixWorking,onNavigateView,activeView,navPending,moduleGraph,onInspectSourceLeaf}:AdminDojoDispatchContext,text:string,displayQuestion:string,manifestCommand?:Extract<MatrixGraphCommand,{kind:'create-many'}>):string|null|Promise<null>{
  if(ownerGraphUser&&/^(?:dojo[,!:]\s*)?(?:browse glsl|select glsl)\b/i.test(text.trim())){
   return (async()=>{setInput('');setBusy(true);setMatrixWorking(true);const c=new AbortController();controller.current=c;const user=ownerGraphUser,current=()=>mounted.current&&!c.signal.aborted&&auth.currentUser===user&&user.emailVerified
    let store:Awaited<ReturnType<typeof import('../matrixGraphDraftStore').openMatrixDraftStore>>|undefined
    try{const [{checkOwnerAdminGraphAccess},{openMatrixDraftStore},{bindAxiomInstancePair},{parseGlslStudyCommand,runGlslStudyInquiry},{loadBundledGlslStudyIndex}]=await Promise.all([import('../firebaseOwnerAdminGraph'),import('../matrixGraphDraftStore'),import('../axiomSiteInstance'),import('../glslStudyIndex'),import('../glslStudyPageReader')])
     if(!current()||!await checkOwnerAdminGraphAccess(user)||!current()||!Number.isSafeInteger(matrixGraphRevision))throw Error('Current protected Matrix scope unavailable.')
     store=await openMatrixDraftStore(user.uid,current,true);const before=await store.read();if(before.revision!==matrixGraphRevision||!current())throw Error('Matrix scope changed. Retry your exact GLSL request.')
     const command=parseGlslStudyCommand(text);if(!command)throw Error('Choose a supported GLSL browse or selection command.')
     const pair=await bindAxiomInstancePair('site','private:'+user.uid,'system:ourstudio'),index=await loadBundledGlslStudyIndex(),result=await runGlslStudyInquiry(index,pair,command)
     if(!current()||JSON.stringify(await store.read())!==JSON.stringify(before)||!await checkOwnerAdminGraphAccess(user)||!current())throw Error('Protected Matrix scope changed. No GLSL selection retained.')
     setRows(old=>[...old,{question:displayQuestion,reply:result.reply,nodes:[]}])
    }catch(error){if(current())setRows(old=>[...old,{question:displayQuestion,reply:error instanceof Error?error.message:'GLSL reference unavailable.',nodes:[]}])}finally{store?.close();if(mounted.current&&controller.current===c){setBusy(false);setMatrixWorking(false)}}
    return null
   })()
  }
  const selectedEdit=ownerGraphUser?text.match(/^(?:change|replace|update) (?:this|the selected|selected) (text|label|className|CSS classes) to "([^"\r\n]+)"[.!?]?$/i):null
  if(selectedEdit){const element=selectedSourceElement,request=element&&sourceProjectSelectionRequest(element,selectedEdit[2]),wantsClass=/class/i.test(selectedEdit[1]);if(!request||wantsClass!==(request.kind==='className')){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:'This selected element does not have a qualified exact static '+(wantsClass?'class':'text')+' binding. Open Edit to see available controls. Nothing changed.',nodes:[]}]);return null}text='Change the '+(request.kind??'label')+' "'+request.before+'" to "'+request.after+'" in '+request.path}
  const inspectSelection=ownerGraphUser?text.match(/^Inspect selected element: \[data-el="([a-z0-9_-]+)"\]$/i):null
  if(inspectSelection){setInput('');const element=selectedSourceElement?.id===inspectSelection[1]?selectedSourceElement:null;setRows(old=>[...old,{question:displayQuestion,reply:element?'Selected '+element.label+'. '+(element.path==='Source binding not yet mapped'?'The rendered leaf is identified, but its source binding is unresolved.':'Source component: '+element.path+'.')+' The shared Edit inspector shows the qualified controls. Nothing has changed.':'The selected element changed. Select it again before preparing an edit.',nodes:[]}]);return null}
  const graphCheck=ownerGraphUser?text.trim().match(/^(?:compile|check|inspect) (?:matrix )?graph (.+)$/i):null
  if(graphCheck&&onMatrixGraphCheck){setInput('');try{const r=onMatrixGraphCheck(graphCheck[1]);setRows(old=>[...old,{question:displayQuestion,reply:'Graph record compilation passed (identities, ownership, containment, references and cycle checks) for '+r.label+' at draft revision '+r.revision+'. '+r.branches+' branches and '+r.leaves+' planned leaf targets in the dependency closure. Runtime qualification remains blocked until actual leaf contracts, workers, benchmarks and receipts pass. '+(r.missing.length?'First planned functions: '+r.missing.join('; ')+'.':''),nodes:[]}])}catch(e){setRows(old=>[...old,{question:displayQuestion,reply:e instanceof Error?e.message:'Graph check failed.',nodes:[]}])}return null}
  const matrixCommand=ownerGraphUser?(manifestCommand??parseOwnerMatrixRequest(text)):null
  if(matrixCommand){setInput('');if(!onMatrixGraphCommand){setRows(old=>[...old,{question:displayQuestion,reply:'Protected graph authoring is unavailable. No graph change confirmed.',nodes:[]}]);return null}if(matrixCommand.kind==='invalid'){setRows(old=>[...old,{question:displayQuestion,reply:matrixCommand.reason,nodes:[]}]);return null}
   return (async()=>{graphReview.close();const c=new AbortController();controller.current=c;setBusy(true);setMatrixWorking(true);setRows(old=>[...old,{question:displayQuestion,reply:matrixRequestOpening(matrixCommand),nodes:[]}]);try{await sendOwnerMatrixRequest(matrixCommand,onMatrixGraphCommand,c.signal,(reply,speaker,review)=>{if(mounted.current&&!c.signal.aborted&&auth.currentUser===ownerGraphUser){if(review)graphReview.open(review);setRows(old=>[...old,{question:'',speaker,reply,nodes:[],...(review?{graphReview:review}:{})}])}})}catch(e){if(mounted.current&&!c.signal.aborted)setRows(old=>[...old,{question:'',reply:'Graph change was not confirmed. '+(e instanceof Error?e.message:'Retry the exact graph command.'),nodes:[]}])}finally{if(mounted.current&&controller.current===c){setBusy(false);setMatrixWorking(false)}}return null})()
  }
  const workflowCommand=ownerGraphUser?parseWorkflowChatCommand(text):null
  if(workflowCommand){
   if(workflowCommand.kind==='list'){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:'Reusable workflow library · '+WORKFLOW_LIBRARY.length+' definitions\n'+WORKFLOW_LIBRARY.map(w=>w.id+'@v'+w.version+' — '+w.label+' · '+(w.command?'existing entry point':'requires qualified execution')+' · '+w.parameter).join('\n')+'\nUse Run workflow <id>, or Plan workflow <id>: <parameters> to retain an immutable task binding. Revise workflow creates a new binding and preserves earlier work.',nodes:[]}]);return null}
   if(workflowCommand.kind==='unknown'){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:'No exact saved workflow version matches. Use Show workflow library.',nodes:[]}]);return null}
   const {definition,parameter}=workflowCommand
   if(workflowCommand.kind==='run'&&definition.command){
    if(definition.id==='source-edit'||definition.id==='component-build'){if(!parameter){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:definition.id==='source-edit'?'Supply exact assigned source leaf IDs and replacement proposal JSON. No source changed.':'Supply a typed component graph JSON. No source changed.',nodes:[]}]);return null}text=definition.command+' '+parameter}
    else if(parameter){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:'This existing workflow operates on the current authorized project; extra parameters are not accepted.',nodes:[]}]);return null}
    else text=definition.command
   }else{
    const label=workflowTaskLabel(definition.id,parameter||definition.parameter,definition.version);if(!label){setInput('');setRows(old=>[...old,{question:displayQuestion,reply:'Provide valid workflow parameters (1–350 characters). No task changed.',nodes:[]}]);return null}
    text='Add task: '+label
   }
  }
  if(ownerGraphUser&&onNavigateView){
   const q=text.trim().replace(/^dojo[,!:]\s*/i,'')
   const nav=q.match(/^(?:open|show|go to|navigate to|switch to) (?:the )?(dependency map|dependency graph|map|to-do list|todo list|to-do|todo|code|source|source code|preview|visual editor|home)[.!]?$/i)
   if(nav){const target=nav[1].toLowerCase(),view:import('../workspaceRoute').SystemWorkspaceView=/^(?:dependency|map)/.test(target)?'dependencies':/^(?:to-do|todo)/.test(target)?'todo':/^(?:code|source)/.test(target)?'source':'preview';setInput('');if(activeView===view){setRows(old=>[...old,{question:displayQuestion,reply:'The '+view+' workspace is already open.',nodes:[]}]);return null}navPending.current={question:displayQuestion,view};setRows(old=>[...old,{question:displayQuestion,reply:'Navigating to '+view+' in the actual project workspace.',nodes:[]}]);onNavigateView(view);return null}
   const find=q.match(/^find (?:source |code )?leaf(?:s|es)? (.+)$/i)
   if(find){setInput('');if(!moduleGraph){setRows(old=>[...old,{question:displayQuestion,reply:'Audit source code first to load the exact project graph.',nodes:[]}]);return null}const term=find[1].toLowerCase(),hits=moduleGraph.files.flatMap(f=>[...(f.path.toLowerCase().includes(term)?[{id:'source-module:'+f.path,name:f.path}]:[]),...f.functions.filter(n=>n.name.toLowerCase().includes(term)||n.id.toLowerCase().includes(term)).map(n=>({id:n.id,name:f.path+' · '+n.name}))]).slice(0,25);setRows(old=>[...old,{question:displayQuestion,reply:hits.length?hits.map(h=>h.id+' — '+h.name).join('\n'):'No exact source graph leaf matched.',nodes:[]}]);return null}
   const leaf=q.match(/^open (?:code |source )?leaf (source-(?:function|module|region):[^\s]+)$/i)
   if(leaf){setInput('');const id=leaf[1],found=moduleGraph&&(sourceFunctionById(moduleGraph,id)||moduleGraph.files.some(f=>f.path===pathFromModuleId(id)));const opened=Boolean(found&&onInspectSourceLeaf?.(id));setRows(old=>[...old,{question:displayQuestion,reply:opened?'Opening the exact pinned source leaf in Code.':'That leaf is absent from the current source graph. Audit source code first.',nodes:[]}]);return null}
  }

  if(ownerGraphUser&&/^(?:plan|map) (?:the )?(?:entire |whole )?(?:code|source|module|component) (?:dependency )?graph[.!]?$/i.test(text.trim())){if(!moduleGraph){setRows(old=>[...old,{question:displayQuestion,reply:'Audit source code first so Dojo can plan the exact current module dependencies.',nodes:[]}]);setInput('');return null}const plan=planSourceModuleClosure(moduleGraph,moduleGraph.files.map(f=>f.path));setInput('');setRows(old=>[...old,{question:displayQuestion,reply:plan?'Dojo planned '+plan.modules+' actual project source modules in '+plan.nodes.length+' dependency groups. Each group waits for its prerequisite groups; cycles are grouped, not falsely certified. '+plan.unresolved.length+' modules have unresolved imports. No worker build or edit is claimed by the plan.':'Exact module graph unavailable.',nodes:[]}]);return null}
 return text
}
