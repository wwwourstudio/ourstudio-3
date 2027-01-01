import type {RefObject} from 'react'
import {auth} from './firebase'
import {canonicalJson} from './releaseProtocol'
import {resolveBuilderEditBrief,type BuilderEditBrief} from './builderEditBrief'
import {normalizeDojoAddress} from './dojoEvidenceQuestion'
import type {SelectedElement} from './builderData'
import type {PromptScope} from './workspace-prompt/types'
import {routeSpecialPrompt} from './workspace-prompt/routeSpecialPrompt'
import {routeEvidencePrompt} from './workspace-prompt/routeEvidencePrompt'
import {routeRequirementPrompt} from './workspace-prompt/routeRequirementPrompt'
import {routeExactEditPrompt} from './workspace-prompt/routeExactEditPrompt'
import {routeFeaturePrompt} from './workspace-prompt/routeFeaturePrompt'
type Scope=PromptScope & {enhancedBuilderDraft:RefObject<{brief:BuilderEditBrief;owner:string|null;projectId:string;version:number;site:string}|null>;activeRunMetaRef:RefObject<unknown>;mediaTurnRef:RefObject<unknown>}
export function workspacePromptDispatcher(scope:Scope){
  const {enhancedBuilderDraft,siteRef,selectedItems,activeProjectIdRef,currentRef,setNotice,activeRun,localBuildBusy,activeRunMetaRef,localBuildLock,mediaTurnRef}=scope
  function runPrompt(rawText: string, overrideItems?: SelectedElement[], options?: { autoApply?: boolean }) {
    const incoming=rawText.trim()
    const enhanced=enhancedBuilderDraft.current
    const normalized=resolveBuilderEditBrief(incoming,siteRef.current,overrideItems??selectedItems,enhanced?.brief,Boolean(enhanced&&enhanced.owner===(auth.currentUser?.uid??null)&&enhanced.projectId===activeProjectIdRef.current&&enhanced.version===currentRef.current&&enhanced.site===canonicalJson(siteRef.current)))
    if(normalized.reason){setNotice(normalized.reason);return}
    const text=normalizeDojoAddress(normalized.text??incoming)
    if (!text) return
    if(activeRun||localBuildBusy||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the current request to finish. Your draft is unchanged.');return}
    const request={incoming,text,overrideItems}
    if(routeSpecialPrompt(scope,request))return
    if(routeEvidencePrompt(scope,request))return
    const snapshot=routeRequirementPrompt(scope,request)
    if(!snapshot)return
    if(routeExactEditPrompt(scope,request,snapshot))return
    routeFeaturePrompt(scope,request,snapshot)

  }

  return {runPrompt}
}
