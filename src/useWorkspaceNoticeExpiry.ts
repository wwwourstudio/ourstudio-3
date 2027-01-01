import {useEffect} from 'react'
import type {Set} from './workspaceComparisonTypes'

export function useWorkspaceNoticeExpiry(notice:string,noticeUndoIndex:number|null,setNotice:Set<string>,setNoticeUndoIndex:Set<number|null>){
  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => {
      setNotice('')
      setNoticeUndoIndex(null)
    }, noticeUndoIndex !== null ? 6000 : 3500)
    return () => window.clearTimeout(timer)
  }, [notice, noticeUndoIndex])

}
