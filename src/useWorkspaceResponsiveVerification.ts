import {useEffect,useMemo,useRef,useState} from 'react'
import type {Site,Version} from './builderData'
import type {RouteEntrance} from './components/PortalTransition'
import {responsiveKey,validResponsiveEvidence,verifyResponsiveSite,type ResponsiveEvidence} from './responsiveVerification'
import {workspaceResponsiveRepairActions} from './workspaceResponsiveRepairActions'

type Scope=Omit<Parameters<typeof workspaceResponsiveRepairActions>[0],'responsiveRepairLock'|'responsiveEvidenceRef'|'setResponsiveEvidence'>&{site:Site;versions:Version[];current:number;hasDraft:boolean;workspaceView:'home'|'builder';routeLoading:RouteEntrance|null}
export function useWorkspaceResponsiveVerification({site,versions,current,hasDraft,workspaceView,routeLoading,...scope}:Scope){
  const {siteRef,imageUrls}=scope
  const layoutKey = useMemo(() => responsiveKey(site), [versions, current])
  const [responsiveEvidence, setResponsiveEvidence] = useState<ResponsiveEvidence | null>(null)
  const [responsiveRecheck, setResponsiveRecheck] = useState(0)
  const responsiveEvidenceRef = useRef(responsiveEvidence)
  responsiveEvidenceRef.current = responsiveEvidence
  const layoutVerified = useMemo(() => validResponsiveEvidence(site, responsiveEvidence), [layoutKey, responsiveEvidence])
  const responsiveRepairLock=useRef(false)
  function workspaceResponsiveRepairActionsContext(){return workspaceResponsiveRepairActions({...scope,responsiveRepairLock,responsiveEvidenceRef,setResponsiveEvidence})}
  function repairExactResponsiveLayout(...args:Parameters<ReturnType<typeof workspaceResponsiveRepairActions>['repairExactResponsiveLayout']>){return workspaceResponsiveRepairActionsContext().repairExactResponsiveLayout(...args)}

  useEffect(() => {
    if (!hasDraft || workspaceView !== 'builder' || routeLoading !== null) return
    const abort = new AbortController()
    const timer = window.setTimeout(() => {
      void verifyResponsiveSite(siteRef.current, imageUrls, abort.signal).then(result => {
        if (!abort.signal.aborted && result.key === responsiveKey(siteRef.current)) setResponsiveEvidence(result)
      })
    }, 180)
    return () => { window.clearTimeout(timer); abort.abort() }
  }, [layoutKey, hasDraft, workspaceView, routeLoading, imageUrls, responsiveRecheck])
  return {layoutKey,responsiveEvidence,setResponsiveEvidence,responsiveRecheck,setResponsiveRecheck,responsiveEvidenceRef,layoutVerified,repairExactResponsiveLayout}
}
