import {WorkspaceNotice} from './WorkspaceNotice'
import {OnboardingTour} from './OnboardingTour'
import type {Set} from '../workspaceComparisonTypes'

export function WorkspaceOrdinaryNotifications({notice,noticeUndoIndex,rollbackToVersion,setNoticeUndoIndex,setNotice,tourOpen,setTourOpen}:{notice:string;noticeUndoIndex:number|null;rollbackToVersion:(index:number)=>void;setNoticeUndoIndex:Set<number|null>;setNotice:Set<string>;tourOpen:boolean;setTourOpen:Set<boolean>}){
 return <>
    <WorkspaceNotice notice={notice} noticeUndoIndex={noticeUndoIndex} onUndo={index=>{rollbackToVersion(index);setNoticeUndoIndex(null);setNotice('')}} onDismiss={()=>{setNotice('');setNoticeUndoIndex(null)}}/>
    <OnboardingTour open={tourOpen} onClose={() => setTourOpen(false)} />
 </>
}
