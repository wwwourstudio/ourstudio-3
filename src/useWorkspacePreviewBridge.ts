import {useEffect,useRef,type RefObject} from 'react'
import {diffSiteChangedTargets,getActivePage,type Site,type SelectedElement} from './builderData'
import type {RouteEntrance} from './components/PortalTransition'
type PreviewFocus={projectId:string;version:number;pageId:string;elementId:string}
type Context={
 iframeRef:RefObject<HTMLIFrameElement|null>;mapPreviewFocusRef:RefObject<PreviewFocus|null>;siteRef:RefObject<Site>;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>
 selectedItemsRef:RefObject<SelectedElement[]>;editModeRef:RefObject<boolean>;editMode:boolean;selectedItems:SelectedElement[];setToolsOpen:(open:boolean)=>void
 routeLoading:RouteEntrance|null;setRoutePreviewReady:(id:number)=>void
}
/** Existing sandboxed preview presentation bridge: replay focus/edit state, AI
 * skeleton and wave messages only through the current workspace iframe. */
export function useWorkspacePreviewBridge({iframeRef,mapPreviewFocusRef,siteRef,activeProjectIdRef,currentRef,selectedItemsRef,editModeRef,editMode,selectedItems,setToolsOpen,routeLoading,setRoutePreviewReady}:Context){
  const waveSeqRef = useRef(0)
  const pendingWaveRef = useRef<{ ids: string[]; accent: string; key: number; at: number } | null>(null)
  const aiSkeletonRef = useRef<{ ids: string[]; accent: string } | null>(null)
  const lastScrollYRef = useRef(0)
  const liveManualPreviewSite=useRef<Site|null>(null)

  function setAiSkeleton(ids: string[], accent?: string) {
    const clean = Array.from(new Set(ids.filter(id => /^[a-z0-9_-]+$/i.test(id))))
    if (!clean.length) return
    const nextAccent = accent || siteRef.current.accent || '#e6f66a'
    aiSkeletonRef.current = { ids: clean, accent: nextAccent }
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'os-set-skeleton', ids: clean, accent: nextAccent },
      '*',
    )
  }

  function clearAiSkeleton() {
    if (!aiSkeletonRef.current) return
    aiSkeletonRef.current = null
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-clear-skeleton' }, '*')
  }

  function queuePixelWave(prevSite: Site, nextSite: Site) {
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){pendingWaveRef.current=null;clearAiSkeleton();return}
    const changedIds = diffSiteChangedTargets(prevSite, nextSite)
    if (!changedIds.length) {
      clearAiSkeleton()
      return
    }
    aiSkeletonRef.current = null
    pendingWaveRef.current = {
      ids: changedIds,
      accent: nextSite.accent || '#e6f66a',
      key: ++waveSeqRef.current,
      at: Date.now(),
    }
  }

  function handleIframeLoad() {
    if(routeLoading?.waitForPreview)setRoutePreviewReady(routeLoading.id)
    const win = iframeRef.current?.contentWindow
    if (!win) return
    win.postMessage(
      {
        type: 'os-set-edit-mode',
        enabled: editModeRef.current,
        selectedIds: selectedItemsRef.current.map(item => item.id),
      },
      '*',
    )
    const focus=mapPreviewFocusRef.current
    if(focus&&focus.projectId===activeProjectIdRef.current&&focus.version===currentRef.current&&focus.pageId===getActivePage(siteRef.current).id&&selectedItemsRef.current.some(item=>item.id===focus.elementId)){win.postMessage({type:'os-focus-element',id:focus.elementId},'*');mapPreviewFocusRef.current=null}
    const pending = pendingWaveRef.current
    if (pending && Date.now() - pending.at < 5000) {
      pendingWaveRef.current = null
      win.postMessage(
        { type: 'os-play-wave', ids: pending.ids, accent: pending.accent, key: pending.key },
        '*',
      )
      return
    }
    if (aiSkeletonRef.current && aiSkeletonRef.current.ids.length > 0) {
      win.postMessage(
        { type: 'os-set-skeleton', ids: aiSkeletonRef.current.ids, accent: aiSkeletonRef.current.accent },
        '*',
      )
    }
  }

  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(
      {
        type: 'os-set-edit-mode',
        enabled: editMode,
        selectedIds: selectedItemsRef.current.map(item => item.id),
      },
      '*',
    )
  }, [editMode])

  useEffect(() => {
    if (selectedItems.length !== 1) {
      setToolsOpen(false)
    }
    if (!editModeRef.current) return
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'os-set-selected', ids: selectedItems.map(item => item.id) },
      '*',
    )
  }, [selectedItems])

 return {waveSeqRef,pendingWaveRef,lastScrollYRef,liveManualPreviewSite,setAiSkeleton,clearAiSkeleton,queuePixelWave,handleIframeLoad}
}
