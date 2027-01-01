import type {RefObject} from 'react'
import type {User} from 'firebase/auth'
import type {Site,Message,Version,SelectedElement,LogEntry,LogLevel} from './builderData'
import type {Set,ComparisonMutationScope} from './workspaceComparisonTypes'
import {auth} from './firebase'
import {buildDependencyMap} from './dependencyMap'
import {RESPONSIVE_LEAF_ID,type ResponsiveEvidence} from './responsiveVerification'
import {responsiveGeometryCandidates,verifyGeometryRepair} from './responsiveGeometryRepair'

type Scope=Pick<ComparisonMutationScope,'activeRunMetaRef'|'localBuildLock'|'mediaTurnRef'|'siteRef'|'activeProjectIdRef'|'currentRef'|'setNotice'|'commitSite'>&{responsiveRepairLock:RefObject<boolean>;editModeRef:RefObject<boolean>;hoverPreviewSite:Site|null;responsiveEvidenceRef:RefObject<ResponsiveEvidence|null>;authUser:User|null;verifiedAccountReady:boolean;cloudHydratedRef:RefObject<boolean>;guest:boolean;imageUrls:string[];commitVerifiedLocalRepair:(base:Site,next:Site,label:string,nodeIds:string[],layoutEvidence?:ResponsiveEvidence)=>boolean;setResponsiveEvidence:Set<ResponsiveEvidence|null>}
export function workspaceResponsiveRepairActions({responsiveRepairLock,activeRunMetaRef,localBuildLock,mediaTurnRef,editModeRef,hoverPreviewSite,siteRef,activeProjectIdRef,currentRef,responsiveEvidenceRef,authUser,verifiedAccountReady,cloudHydratedRef,guest,setNotice,imageUrls,commitSite,commitVerifiedLocalRepair,setResponsiveEvidence}:Scope){
  async function repairExactResponsiveLayout(){
    if(responsiveRepairLock.current||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||editModeRef.current||hoverPreviewSite)return
    const base=siteRef.current,project=activeProjectIdRef.current,revision=currentRef.current,ownerUser=auth.currentUser,owner=ownerUser?.uid??null,proof=responsiveEvidenceRef.current
    if(owner!==(authUser?.uid??null)||(owner!==null&&(!verifiedAccountReady||!cloudHydratedRef.current))||(!owner&&!guest)||!responsiveGeometryCandidates(base,proof).length){setNotice('No qualified exact layout repair for these diagnostics. No geometry changed.');return}
    const original=JSON.stringify(base),abort=new AbortController();responsiveRepairLock.current=true
    setNotice('Checking only the affected geometry against all required browser widths…')
    try{const result=await verifyGeometryRepair(base,imageUrls,proof,abort.signal)
      if(!result){setNotice('No candidate passed every rendered layout check. Original geometry retained.');return}
      if(activeProjectIdRef.current!==project||currentRef.current!==revision||JSON.stringify(siteRef.current)!==original||auth.currentUser!==ownerUser||activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current||editModeRef.current)return
      const old=buildDependencyMap(base),after=buildDependencyMap(result.site),oldIssues=new Set(Object.values(old.nodeMap).flatMap(n=>n.issues.map(i=>n.id+':'+i.id+':'+i.code)))
      if(Object.values(after.nodeMap).some(n=>n.issues.some(i=>!oldIssues.has(n.id+':'+i.id+':'+i.code)))){setNotice('Candidate introduced another dependency issue; original retained.');return}
      if(owner){if(!cloudHydratedRef.current||auth.currentUser?.uid!==owner)return;commitSite(result.site,'Repaired verified about-text layout','Layout','All required rendered widths passed. Owner draft sync remains separate.',RESPONSIVE_LEAF_ID)}
      else if(!commitVerifiedLocalRepair(base,result.site,'Repaired verified about-text layout',[RESPONSIVE_LEAF_ID],result.evidence))return
      setResponsiveEvidence(result.evidence)
    }finally{responsiveRepairLock.current=false}
  }

  return {repairExactResponsiveLayout}
}
