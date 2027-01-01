import {useRef,useState} from 'react'
import type {Site} from './builderData'
import type {ProjectRecord} from './projectStorage'
import type {GraphNodeProgress} from './graphSiteCompiler'
import type {NeoDagMapRun,NeoDagExecution} from './neoDagPresentation'
import type {GoalPassReceipt} from './localGoalPass'
import type {RepairQuestionBinding} from './repairQuestion'
export function useWorkspaceRequestState(activeProject:ProjectRecord){
  const localBuildLock = useRef(false)
  const [localBuildBusy,setLocalBuildBusy] = useState(false)
  const [neoDagMapRun,setNeoDagMapRun]=useState<NeoDagMapRun|null>(null)
  const neoDagUndo=useRef<{before:Site;execution:NeoDagExecution;projectId:string;version:number;owner:string|null}|null>(null)
  const goalUndo=useRef<{before:Site;receipt:GoalPassReceipt;projectId:string;version:number;owner:string|null}|null>(null)
  const [localBuildError,setLocalBuildError] = useState('')
  const [planningProgress,setPlanningProgress]=useState<{projectId:string;revision:number;seal:string;nodes:GraphNodeProgress[]}|null>(null)
  const [prompt, setPrompt] = useState(() => activeProject.messages.length === 0 ? activeProject.initialPrompt ?? '' : '')
  const repairDraftRef=useRef<RepairQuestionBinding|null>(null)
  const brandKitReviewSerial=useRef(0)
  const brandKitApprovalLock=useRef(false)
  const attemptedAutomaticRepairs=useRef(new Set<string>())
  const [requestedTodo,setRequestedTodo]=useState<{projectId:string;revision:number;owner:string|null}|null>(null)
  const [automaticRepairBlocked,setAutomaticRepairBlocked]=useState<{projectId:string;revision:number;ids:string[]}|null>(null)
  return {localBuildLock,localBuildBusy,setLocalBuildBusy,neoDagMapRun,setNeoDagMapRun,neoDagUndo,goalUndo,localBuildError,setLocalBuildError,planningProgress,setPlanningProgress,prompt,setPrompt,repairDraftRef,brandKitReviewSerial,brandKitApprovalLock,attemptedAutomaticRepairs,requestedTodo,setRequestedTodo,automaticRepairBlocked,setAutomaticRepairBlocked}
}
