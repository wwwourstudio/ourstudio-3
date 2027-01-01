import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Version,LogEntry,LogLevel} from '../builderData'
import type {ProjectRecord} from '../projectStorage'
import type {Set} from '../workspaceComparisonTypes'
import {PublishModal} from '../PublishModal'
import {capabilityReleaseBlockers} from '../capabilityInstallFlow'
import {buildDependencyMap,findFailingLeafPath,canRequestOwnerAnswer,fixDependencyNode} from '../dependencyMap'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from '../responsiveVerification'
import {normalizeSite} from '../builderData'
import type {DomainFormDraft} from './DomainChoicePanel'

type Props={publishModalOpen:boolean;privateAdminActive:boolean;publishConnectionsOpen:boolean;projectsRef:RefObject<HTMLDivElement|null>;activeProject:ProjectRecord;versions:Version[];publishTarget:{site:Site;versionIndex:number}|null;current:number;domainDraftAt:(index:number)=>DomainFormDraft;updateDomainDraft:(index:number,draft:DomainFormDraft)=>void;site:Site;responsiveEvidence:ResponsiveEvidence|null;authUser:User|null;exporting:boolean;setPublishModalOpen:Set<boolean>;setPublishConnectionsOpen:Set<boolean>;setAuthModalOpen:Set<boolean>;activeProjectIdRef:RefObject<string>;activeProjectId:string;currentRef:RefObject<number>;siteRef:RefObject<Site>;setNotice:Set<string>;setMobilePanel:Set<'chat'|'preview'>;setDrawerOpen:Set<boolean>;setDrawerView:Set<'logs'|'map'>;setResponsiveEvidence:Set<ResponsiveEvidence|null>;setResponsiveRecheck:Set<number>;openDepMapForNode:(entry?:Pick<LogEntry,'level'|'depNodeId'>)=>void;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;prefillOwnerRepair:(id:string)=>void;handleQuickFixFromLog:(entry:LogEntry,stayInChat?:boolean)=>Promise<void>;formatTime:()=>string;exportSite:(site:Site,versionIndex:number)=>Promise<void>;setPublishProgress:Set<'idle'|'publishing'|'confirmed'>;setPublishCompletion:Set<number>;setVersions:Set<Version[]>;addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void}
export function WorkspaceSitePublishReview({publishModalOpen,privateAdminActive,publishConnectionsOpen,projectsRef,activeProject,versions,publishTarget,current,domainDraftAt,updateDomainDraft,site,responsiveEvidence,authUser,exporting,setPublishModalOpen,setPublishConnectionsOpen,setAuthModalOpen,activeProjectIdRef,activeProjectId,currentRef,siteRef,setNotice,setMobilePanel,setDrawerOpen,setDrawerView,setResponsiveEvidence,setResponsiveRecheck,openDepMapForNode,responsiveEvidenceRef,prefillOwnerRepair,handleQuickFixFromLog,formatTime,exportSite,setPublishProgress,setPublishCompletion,setVersions,addLog}:Props){
  return <PublishModal
      open={publishModalOpen&&!privateAdminActive}
      startInConnections={publishConnectionsOpen}
      returnFocus={()=>projectsRef.current?.querySelector<HTMLElement>('button[aria-label$="site switcher"]')??null}
      projectName={activeProject.name}
      projectId={activeProject.id}
      hasPublishedRevision={versions.some(v=>v.published===true)}
      versionIndex={publishTarget?.versionIndex ?? current}
      versionLabel={`V${(publishTarget?.versionIndex ?? current) + 1}`}
      versionSnapshot={versions[publishTarget?.versionIndex??current]}
      domainDraft={domainDraftAt(publishTarget?.versionIndex??current)}
      onDomainDraftChange={draft=>updateDomainDraft(publishTarget?.versionIndex??current,draft)}

      site={publishTarget?.site ?? site}
      responsiveEvidence={responsiveEvidence}
      capabilityBlockedReason={capabilityReleaseBlockers(versions[publishTarget?.versionIndex??current]?.capabilityBindings,publishTarget?.site??site)[0]}
      authUser={authUser}
      exporting={exporting}
      onClose={() => {setPublishModalOpen(false);setPublishConnectionsOpen(false)}}
      onSignIn={async () => {
        setAuthModalOpen(true)
      }}
      onFixLocal={kind=>{
        const target=publishTarget?.site??site,idx=publishTarget?.versionIndex??current
        if(activeProjectIdRef.current!==activeProjectId||currentRef.current!==idx||JSON.stringify(siteRef.current)!==JSON.stringify(target)){
          setNotice('That release revision changed. Open Publish again for the current version.');return
        }
        if(kind==='plan'){setMobilePanel('chat');setDrawerOpen(false);setDrawerView('logs');setNotice('Complete the required plan questions or approval in chat.');return}
        if(kind==='revision'){setNotice('The exact saved revision is unavailable. Review the saved project before reopening Publish.');return}
        if(kind==='responsive'){setResponsiveEvidence(null);setResponsiveRecheck(n=>n+1);openDepMapForNode({level:'error',depNodeId:RESPONSIVE_LEAF_ID});return}
        const compiled=buildDependencyMap(siteRef.current,undefined,responsiveEvidenceRef.current)
        const path=findFailingLeafPath(compiled.root,false)
        const node=path?compiled.nodeMap[path[path.length-1]]:undefined
        if(!node||node.id===RESPONSIVE_LEAF_ID){openDepMapForNode({level:'error',depNodeId:node?.id??'site-root'});setNotice('Review the remaining connection and dependency checks. No release requested.');return}
        if(canRequestOwnerAnswer(node)){prefillOwnerRepair(node.id);return}
        if(fixDependencyNode(siteRef.current,node).site!==siteRef.current){
          void handleQuickFixFromLog({id:0,level:'error',source:'Publish',message:'Fix exact blocked dependency',time:formatTime(),depNodeId:node.id});return
        }
        openDepMapForNode({level:'error',depNodeId:node.id})
        setNotice('This dependency needs separate verification. No release requested.')
      }}
      onDownloadHtml={() => exportSite(publishTarget?.site ?? site, publishTarget?.versionIndex ?? current)}
      onProgress={(phase,completion=0) => {
        if (activeProjectIdRef.current !== activeProjectId || currentRef.current !== (publishTarget?.versionIndex ?? current)) return
        if (phase === 'confirmed' && JSON.stringify(normalizeSite(siteRef.current)) !== JSON.stringify(normalizeSite(publishTarget?.site ?? site))) { setPublishProgress('idle'); return }
        setPublishCompletion(completion)
        setPublishProgress(phase)
      }}
      onPublished={(slug, url) => {
        if (activeProjectIdRef.current !== activeProjectId) return
        const idx = publishTarget?.versionIndex ?? current
        const target = JSON.stringify(normalizeSite(publishTarget?.site ?? site))
        setVersions(prev => prev.map((v, vi) => (vi === idx && JSON.stringify(normalizeSite(v.site)) === target ? { ...v, published: true } : v)))
        setNotice(`Published verified HTTPS link: ${url}`)
        addLog('info', 'Publish', `Published verified release link: ${url}`)
      }}
      onUnpublished={slug => {
        setNotice(`Unpublished verified release: ${slug}`)
        addLog('info', 'Publish', `Unpublished verified release: ${slug}`)
      }}
    />
}
