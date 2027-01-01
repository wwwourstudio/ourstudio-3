import {useEffect,useState} from 'react'
import {readTourPersistence} from './components/OnboardingTour'

export function useWorkspaceTourState(workspaceView:'home'|'builder'){
  const [tourOpen,setTourOpen]=useState(false)
  useEffect(()=>{
    if(workspaceView==='builder'&&!readTourPersistence().dismissed){
      setTourOpen(true)
    }
  },[workspaceView])

  return {tourOpen,setTourOpen}
}
