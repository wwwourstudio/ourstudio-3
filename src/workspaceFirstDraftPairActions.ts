import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {ProjectRecord} from './projectStorage'
import {auth} from './firebase'
import {runLocalInitialPreview} from './localCompute'
import {projectNameAfterBuild} from './projectDisplayName'
import {requestedHeroTraceInBrief} from './neoTechniqueClient'
import {followUpForScope} from './generalDojoIntent'
import type {ComparisonMutationScope,Set} from './workspaceComparisonTypes'

type Scope=Pick<ComparisonMutationScope,'siteRef'|'activeProjectIdRef'|'currentRef'|'localBuildLock'|'setLocalBuildBusy'|'setMessages'|'setPrompt'|'setMobilePanel'|'setNotice'|'commitSite'>&{
 authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;setProjects:Set<ProjectRecord[]>
}
/** Exact first-draft pair generation, scoped to the current owner and draft. */
export function workspaceFirstDraftPairActions({siteRef,activeProjectIdRef,currentRef,localBuildLock,setLocalBuildBusy,setMessages,setPrompt,setMobilePanel,setNotice,commitSite,authUser,verifiedAccountReady,cloudHydratedRef,setProjects}:Scope){
  function startFirstDraftPair(text:string,projectId:string,owner:string|null){
    const ownerUser=auth.currentUser
    if(localBuildLock.current||activeProjectIdRef.current!==projectId||(ownerUser?.uid??null)!==owner||(authUser?.uid??null)!==owner||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))){setPrompt(text);setNotice('Wait for your current private workspace before preparing the draft.');return}
        // User submission authorizes only a local draft, not release or external
        // tools. Retain current owner/revision while the bounded Neo returns.
        const baseVersion=currentRef.current,baseSite=JSON.stringify(siteRef.current)
        localBuildLock.current=true;setLocalBuildBusy(true);setPrompt('')
        void (async()=>{
          try{
            const run=await runLocalInitialPreview(text,projectId,baseVersion)
            if(activeProjectIdRef.current!==projectId||currentRef.current!==baseVersion||JSON.stringify(siteRef.current)!==baseSite||auth.currentUser!==ownerUser||(owner!==null&&!cloudHydratedRef.current))return
            if(!run)throw Error('No qualified provisional preview for this request.')
            const preview=run.result.a,alternate=run.result.b
            commitSite(preview.site,'Initial local preview A','Dojo / Neo','Two independently checked draft compositions. Missing owner inputs and connections remain unresolved.')
            if(preview.intent.name)setProjects(prev=>prev.map(p=>p.id===projectId?{...p,name:projectNameAfterBuild(p.name,preview.intent.name)}:p))
            const isApp = preview.site.dojoIntent?.kind === 'app'
            const reply = [
              isApp ? 'Compare two layout drafts. The app features still need to be built and tested.' : 'Compare two complete draft layouts before deciding. Neither has been published.',
              'Choose A or B, then we can fill the remaining public details.',
              requestedHeroTraceInBrief(text)?'After you choose, Dojo will run the verified original Neo ghost-trail technique on that composition.':'',
              preview.intent.visual?.status === 'owner-input' ? 'Your colors still need review.' : '',
              preview.site.dojoIntent ? followUpForScope(preview.site.dojoIntent) : '',
            ].filter(Boolean).join(' ')
            const option=(draft:typeof preview)=>({title:draft.site.previewArt?.composition==='stacked'?'Artwork-first stacked composition':'Split artwork and copy',summary:'Same brief and page roles; original vector art, not a photo.',site:draft.site})
            setMessages([{prompt:text,reply,versionIndex:currentRef.current,localPreviewExecution:run.execution,abChoices:{kind:'local-preview',selected:'A',locked:false,a:option(preview),b:option(alternate)}}])
            // No factual questionnaire runs until the exact current direction is chosen.
            setMobilePanel('chat')

          }catch(e){
            if(activeProjectIdRef.current===projectId&&currentRef.current===baseVersion&&auth.currentUser===ownerUser&&(owner===null||cloudHydratedRef.current)){setPrompt(text);setNotice(e instanceof Error?e.message:'Local preview unavailable; your brief is preserved.')}
          }finally{localBuildLock.current=false;setLocalBuildBusy(false)}
        })()
  }

  return {startFirstDraftPair}
}
