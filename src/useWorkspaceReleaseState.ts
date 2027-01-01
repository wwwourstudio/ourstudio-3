import {useEffect,useState} from 'react'
import {initialDomainDraft,type DomainFormDraft} from './components/DomainChoicePanel'
import type {Site} from './builderData'

/** Release review and domain drafts are scoped to the active owner, site and version. */
export function useWorkspaceReleaseState(ownerUid:string|null,activeProjectId:string,current:number){
  const [publishModalOpen, setPublishModalOpen] = useState(false)
  const [publishConnectionsOpen,setPublishConnectionsOpen]=useState(false)
  const [domainDraftRecord,setDomainDraftRecord]=useState<{scope:string;draft:DomainFormDraft}|null>(null)
  const domainScope=(index:number)=>JSON.stringify([ownerUid,activeProjectId,index])
  const domainDraftAt=(index:number)=>domainDraftRecord?.scope===domainScope(index)?domainDraftRecord.draft:initialDomainDraft()
  const updateDomainDraft=(index:number,draft:DomainFormDraft)=>setDomainDraftRecord({scope:domainScope(index),draft})
  useEffect(()=>setDomainDraftRecord(null),[ownerUid,activeProjectId,current])

  const [publishCompletion,setPublishCompletion]=useState(0)
  const [publishProgress, setPublishProgress] = useState<'idle' | 'publishing' | 'confirmed'>('idle')
  useEffect(() => { setPublishProgress('idle') }, [activeProjectId, current])
  const [publishTarget, setPublishTarget] = useState<{ site: Site; versionIndex: number } | null>(null)
  return {publishModalOpen,setPublishModalOpen,publishConnectionsOpen,setPublishConnectionsOpen,domainDraftAt,updateDomainDraft,publishCompletion,setPublishCompletion,publishProgress,setPublishProgress,publishTarget,setPublishTarget}
}
