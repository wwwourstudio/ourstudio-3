import {useEffect,useRef,useState,useCallback} from 'react'
import {listPublishedSites,unpublishSiteFromCloud,type PublishedSiteSummary} from '../../cloudProjects'
import type {PublishModalProps} from './publishModalTypes'

/** Scoped published-link inventory and explicit release removal; provider calls and
 * stale list readback handling remain identical to the original release drawer. */
export function usePublishedLinks({authUser,open,onUnpublished,onRemoved,setNotice,setError}:Pick<PublishModalProps,'authUser'|'open'|'onUnpublished'>&{onRemoved:(slug:string,url:string|undefined)=>void;setNotice:(s:string)=>void;setError:(s:string)=>void}){
 const [copiedSlug,setCopiedSlug]=useState<string|null>(null)
  const listRequest=useRef(0)
  const [publishedList, setPublishedList] = useState<PublishedSiteSummary[]>([])
  const [listLoading, setListLoading] = useState(false)
  const [listError, setListError] = useState('')
  const [busySlug, setBusySlug] = useState<string | null>(null)

  const loadList = useCallback(async () => {
    const token=++listRequest.current
    if (!authUser) {
      setPublishedList([])
      setListError('')
      return
    }
    setListLoading(true)
    setListError('')
    try {
      const items = await listPublishedSites(authUser)
      if(token===listRequest.current)setPublishedList(items)
    } catch (err) {
      if(token===listRequest.current)setListError(err instanceof Error ? err.message : 'Could not load published sites.')
    } finally {
      if(token===listRequest.current)setListLoading(false)
    }
  }, [authUser])

  useEffect(()=>{listRequest.current++;setPublishedList([]);setListError('');setListLoading(false);return ()=>{listRequest.current++}},[open,authUser?.uid])

  const handleUnpublish = async (targetSlug: string) => {
    if (!authUser) return
    setBusySlug(targetSlug)
    setListError('')
    setNotice('')
    try {
      await unpublishSiteFromCloud(authUser, targetSlug)
      setPublishedList(prev => prev.filter(item => item.slug !== targetSlug))
      onRemoved(targetSlug,publishedList.find(item=>item.slug===targetSlug)?.url)
      setNotice(`Unpublished verified release ${targetSlug}.`)
      onUnpublished?.(targetSlug)
    } catch (err) {
      setListError(err instanceof Error ? err.message : 'Could not unpublish this link.')
    } finally {
      setBusySlug(null)
    }
  }

  const handleCopy = async (url: string, key: string) => {
    if (!url) return
    try {
      await navigator.clipboard.writeText(url)
      setCopiedSlug(key)
      window.setTimeout(() => setCopiedSlug(prev => (prev === key ? null : prev)), 1800)
    } catch {
      const msg = 'Could not copy automatically — select the URL directly.'
      setError(msg)
    }
  }

 return {publishedList,listLoading,listError,busySlug,setBusySlug,copiedSlug,setCopiedSlug,loadList,handleUnpublish,handleCopy}
}
