import {useEffect,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {ProjectRecord} from './projectStorage'
import type {Version,Message,Site,SelectedElement} from './builderData'
import {auth} from './firebase'
import {homeRevisionKey,answerHomeContext} from './homeComposerContext'
import {startBlog} from './localBlog'
import {generalNewSiteScope} from './generalDojoIntent'
import {originalLocalPrompt} from './promptBrief'
import {projectNameAfterBuild} from './projectDisplayName'
import type {workspacePlanRunActions} from './workspacePlanRunActions'
type Setter<T>=Dispatch<SetStateAction<T>>
type Scope={
 homeHandoffRef:RefObject<{kind:'new'|'selected';projectId:string;owner:string|null;text:string;revisionKey:string}|null>;workspaceView:'home'|'builder';routeScene:'loading'|'entering'|'settled';activeRun:unknown;activeProjectId:string;projects:ProjectRecord[];versions:Version[];current:number;messages:Message[];setPrompt:Setter<string>;setNotice:Setter<string>;siteRef:RefObject<Site>;commitSite:(site:Site,label:string,source?:string)=>void;setProjects:Setter<ProjectRecord[]>;setMessages:Setter<Message[]>;currentRef:RefObject<number>;setMobilePanel:Setter<'chat'|'preview'>;startFirstDraftPair:(text:string,id:string,owner:string|null)=>unknown;runPlanFlow:ReturnType<typeof workspacePlanRunActions>['runPlanFlow'];runPrompt:(text:string,items?:SelectedElement[])=>void
}
export function useWorkspaceHomePromptHandoff({homeHandoffRef,workspaceView,routeScene,activeRun,activeProjectId,projects,versions,current,messages,setPrompt,setNotice,siteRef,commitSite,setProjects,setMessages,currentRef,setMobilePanel,startFirstDraftPair,runPlanFlow,runPrompt}:Scope){
  // Index prompts are consumed once, only after the exact owner/project editor is mounted.
  useEffect(()=>{
    const handoff=homeHandoffRef.current
    if(!handoff||workspaceView!=='builder'||routeScene!=='settled'||activeRun)return
    if(handoff.projectId!==activeProjectId||(auth.currentUser?.uid??null)!==handoff.owner){
      homeHandoffRef.current=null;return
    }
    homeHandoffRef.current=null
    const project=projects.find(p=>p.id===handoff.projectId)
    if(!project)return
    const scoped={...project,versions,current,messages}
    if(homeRevisionKey(scoped)!==handoff.revisionKey){setPrompt(handoff.text);setNotice('The selected revision changed. Review your prompt before sending.');return}
    if(handoff.kind==='new'){
      if(messages.length||siteRef.current.buildPhase!=='awaiting-clarification'){setPrompt(handoff.text);setNotice('The draft changed. Review your saved brief before sending.');return}
      const blog=startBlog(siteRef.current,handoff.text)
      if(blog){
        commitSite({...blog,dojoIntent:generalNewSiteScope(originalLocalPrompt(handoff.text))??{kind:'website',requested:['blog'],installed:[],reviewIntent:true}},'Created blog draft','Local editor')
        setProjects(prev=>prev.map(p=>p.id===project.id?{...p,name:projectNameAfterBuild(p.name,blog.title)}:p))
        setMessages([{prompt:handoff.text,reply:'Your blog draft is ready. Open Blog posts to write or edit articles. Search and the reader work in preview. Subscriptions and publishing are disconnected.',versionIndex:currentRef.current}])
        setMobilePanel('preview')
        return
      }
      if(generalNewSiteScope(originalLocalPrompt(handoff.text))){startFirstDraftPair(handoff.text,project.id,handoff.owner);return}
      runPlanFlow('auto','new-site',handoff.text);return
    }
    const reply=answerHomeContext(scoped,handoff.text)
    if(reply){
      setMessages(prev=>[...prev,{prompt:handoff.text,reply}]);return
    }
    // A follow-up must not replace the original required-input questionnaire.
    if(siteRef.current.buildPhase==='awaiting-clarification'&&messages.some(m=>m.clarifyingQuestions?.length&&!m.clarifySubmitted)){
      setPrompt(handoff.text);setNotice('Finish the existing required details before sending this follow-up.');return
    }
    runPrompt(handoff.text,[])
  },[workspaceView,activeProjectId,routeScene,activeRun])

}
