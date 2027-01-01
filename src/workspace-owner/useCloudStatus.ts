import {useRef,useState} from 'react'
import {cloudFailureFor,currentCloudFailures,settleCloudFailure,type CloudFailure,type CloudFailures,type CloudSyncPhase} from '../cloudSyncRecovery'
export function useCloudStatus(guest:boolean){
  const [cloudStatus, setCloudStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(guest ? 'idle' : 'syncing')
  const [cloudFailures,setCloudFailures]=useState<CloudFailures>({})
  const cloudFailuresRef=useRef<CloudFailures>({})
  const cloudRetryInFlight=useRef(false)
  function settleCloudPhase(phase:CloudSyncPhase,failure?:CloudFailure,projectId?:string){
    const next=settleCloudFailure(cloudFailuresRef.current,phase,failure,projectId)
    cloudFailuresRef.current=next;setCloudFailures(next)
    setCloudStatus(currentCloudFailures(next).length?'error':'synced')
  }
  function recordCloudFailure(phase:CloudSyncPhase,error:unknown,projectId?:string){
    const failure=cloudFailureFor(phase,error,projectId);settleCloudPhase(phase,failure);return failure.reason
  }
  return {cloudStatus,setCloudStatus,cloudFailures,cloudFailuresRef,cloudRetryInFlight,settleCloudPhase,recordCloudFailure}
}
