import type {Dispatch,SetStateAction,RefObject} from 'react'
import {getElementLabel,normalizeSite,type Site,type SelectedElement,type ElementStyle,type ElementAnimation,type LogLevel} from './builderData'
import type {CapabilityBindings} from './capabilityInstallFlow'
import {materializeLegacyHeroRoles} from './previewHeroRoles'
import {compressImageDataUrl,formatBytes} from './imageCompression'
import {buildDependencyMap} from './dependencyMap'
import {GRAPH_RECIPE_VERSION} from './graphSiteCompiler'
import {auth} from './firebase'

type Set<T>=Dispatch<SetStateAction<T>>
type Scope={
 siteRef:RefObject<Site>;selectedItemsRef:RefObject<SelectedElement[]>;activeProjectIdRef:RefObject<string>;editModeRef:RefObject<boolean>;hoverPreviewSite:Site|null
 iframeRef:RefObject<HTMLIFrameElement|null>;setEditDirty:Set<boolean>;setNotice:Set<string>
 commitSite:(next:Site,label:string,source?:string,message?:string,depNodeId?:string,capabilityBindings?:CapabilityBindings,keepLivePreview?:boolean)=>void
 addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
 patchSelectedItem:(id:string,updater:(item:SelectedElement)=>SelectedElement)=>void
}
/** Exact local property edits and renderer preview operations. Existing
 * project/owner checks and shared commit entrypoint are unchanged. */
export function workspaceElementMutationActions({siteRef,selectedItemsRef,activeProjectIdRef,editModeRef,hoverPreviewSite,iframeRef,setEditDirty,setNotice,commitSite,addLog,patchSelectedItem}:Scope){
  function updateElementStyle(id: string, patch: Partial<ElementStyle>, label: string) {
    const currentSite = siteRef.current
    const heroRole=currentSite.sourceKind==='axiom.local-preview.v2'&&['section-hero','hero-kicker','hero-subtitle','hero-title'].includes(id)
    const styles=heroRole?materializeLegacyHeroRoles(currentSite):currentSite.styles
    const nextStyle: ElementStyle = { ...(styles[id] ?? {}), ...patch, ...(heroRole&&patch.color!==undefined?{colorSource:'owner' as const}:{}) }
    const geometryOnly=Object.keys(patch).length>0&&Object.keys(patch).every(key=>['width','height','transform'].includes(key))
    const keepLive=geometryOnly&&editModeRef.current&&!hoverPreviewSite&&Boolean(iframeRef.current?.contentWindow)
    if(keepLive)previewElementStyle(id,patch)
    commitSite(
      { ...currentSite, styles: { ...styles, [id]: nextStyle } },
      `Styled ${label}`,
      'Style',
      `Updated style on ${label}.`, undefined, undefined, keepLive,
    )
    if (selectedItemsRef.current.some(item => item.id === id)) {
      patchSelectedItem(id, prev => ({
        ...prev,
        color: patch.color ?? prev.color,
        backgroundColor: patch.backgroundColor ?? prev.backgroundColor,
      }))
    }
  }

  function updateElementText(id: string, text: string) {
    const currentSite = siteRef.current
    const nextOverrides = { ...currentSite.textOverrides }
    let nextTitle = currentSite.title
    let nextSubtitle = currentSite.subtitle
    if (id === 'hero-title') {
      nextTitle = text
      delete nextOverrides[id]
    } else if (id === 'hero-subtitle') {
      nextSubtitle = text
      delete nextOverrides[id]
    } else {
      nextOverrides[id] = text
    }
    const label = getElementLabel(id)
    const nextSite={ ...currentSite, title: nextTitle, subtitle: nextSubtitle, textOverrides: nextOverrides }
    if(JSON.stringify(nextSite)===JSON.stringify(currentSite))return
    // The text preview already updates the exact live node. Keep its document
    // intact through intermediate commits; full renderer still runs on exit,
    // structural edits, project changes and other normal render boundaries.
    const keepLive=editModeRef.current&&!hoverPreviewSite&&Boolean(iframeRef.current?.contentWindow)&&text.trim().length>0&&!['brand','footer-brand'].includes(id)
    if(keepLive)previewElementText(id,text)
    commitSite(
      nextSite,
      `Edited ${label}`,
      'Editor',
      `Updated text for ${label}.`, undefined, undefined, keepLive,
    )
    if (selectedItemsRef.current.some(item => item.id === id)) {
      patchSelectedItem(id, prev => ({ ...prev, text }))
    }
    if(currentSite.sourceKind===GRAPH_RECIPE_VERSION&&(id==='about-body'||id==='footer-tagline')&&!text.trim()){
      const next=buildDependencyMap(siteRef.current),node=Object.values(next.nodeMap).find(n=>n.elementId===id&&n.issues.some(i=>i.code==='EMPTY_COPY'))
      if(node)addLog('error','Dojo dependency','Required owner-backed text is missing. Restore its approved value or provide a new answer.',node.id)
    }
  }

  function updateElementLink(id: string, linkValue: string | undefined) {
    const currentSite = normalizeSite(siteRef.current)
    const nextLinks = { ...(currentSite.linkOverrides ?? {}) }
    const trimmed = (linkValue ?? '').trim()
    if (trimmed) {
      nextLinks[id] = trimmed
    } else {
      delete nextLinks[id]
    }
    const label = getElementLabel(id)
    commitSite(
      { ...currentSite, linkOverrides: nextLinks },
      trimmed ? `Linked ${label}` : `Reset ${label} link`,
      'Editor',
      trimmed ? `Set link destination on ${label} to ${trimmed}.` : `Reset link destination on ${label}.`,
    )
  }

  function applyMediaFile(id: string, file: File) {
    const scopedProject = activeProjectIdRef.current
    const scopedOwner = auth.currentUser?.uid ?? null
    const isVideo = file.type.startsWith('video/')
    const isImage = file.type.startsWith('image/')
    if (!isVideo && !isImage) {
      setNotice('Choose an image or video file.')
      addLog('warning', 'Media', `Unsupported file type: ${file.type || file.name}.`)
      return
    }
    const label = getElementLabel(id)
    const applySrc = (src: string) => {
      if (activeProjectIdRef.current !== scopedProject || (auth.currentUser?.uid ?? null) !== scopedOwner) return
      const currentSite = siteRef.current
      commitSite(
        {
          ...currentSite,
          mediaOverrides: {
            ...currentSite.mediaOverrides,
            [id]: { src, kind: isVideo ? 'video' : 'image' },
          },
        },
        `Updated ${label}`,
        'Media',
        `Replaced ${label} with ${file.name}.`,
      )
      if (selectedItemsRef.current.some(item => item.id === id)) {
        patchSelectedItem(id, prev => ({ ...prev, src, mediaKind: isVideo ? 'video' : 'image' }))
      }
    }
    if (isVideo) {
      applySrc(URL.createObjectURL(file))
    } else {
      const reader = new FileReader()
      reader.onload = () => {
        const rawUrl = String(reader.result || '')
        if (!rawUrl) return
        void (async () => {
          const result = await compressImageDataUrl(rawUrl, {
            maxDimension: 1440,
            targetBytes: 240_000,
          })
          applySrc(result.dataUrl)
          if (result.changed) {
            const saved = result.originalBytes - result.compressedBytes
            const msg = `Compressed ${file.name} (${formatBytes(result.originalBytes)} → ${formatBytes(result.compressedBytes)}, saved ${formatBytes(saved)}).`
            setNotice(msg)
            addLog('info', 'Media', msg)
          }
        })()
      }
      reader.onerror = () => addLog('error', 'Media', `Could not read ${file.name}.`)
      reader.readAsDataURL(file)
    }
  }

  function previewElementStyle(id: string, patch: Partial<ElementStyle>) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-preview-style', id, patch }, '*')
    if (editModeRef.current) setEditDirty(true)
  }

  function previewElementAnimation(id: string, anim: ElementAnimation) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-preview-anim', id, anim }, '*')
    if (editModeRef.current) setEditDirty(true)
  }

  function replayElementAnimation(id: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-replay-anim', id }, '*')
  }

  function previewElementText(id: string, text: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-preview-text', id, text }, '*')
    if (editModeRef.current) setEditDirty(true)
  }

  function applyMediaUrl(id: string, rawUrl: string) {
    const trimmed = rawUrl.trim()
    if (!trimmed) return
    const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(trimmed)
    const label = getElementLabel(id)
    const currentSite = siteRef.current
    commitSite(
      {
        ...currentSite,
        mediaOverrides: {
          ...currentSite.mediaOverrides,
          [id]: { src: trimmed, kind: isVideo ? 'video' : 'image' },
        },
      },
      `Updated ${label}`,
      'Media',
      `Set ${label} media URL.`,
    )
    if (selectedItemsRef.current.some(item => item.id === id)) {
      patchSelectedItem(id, prev => ({ ...prev, src: trimmed, mediaKind: isVideo ? 'video' : 'image' }))
    }
  }

  function resetElementOverrides(id: string) {
    const currentSite = siteRef.current
    const nextStyles = { ...currentSite.styles }
    const nextText = { ...currentSite.textOverrides }
    const nextMedia = { ...currentSite.mediaOverrides }
    const nextLinks = { ...(currentSite.linkOverrides ?? {}) }
    delete nextStyles[id]
    delete nextText[id]
    delete nextMedia[id]
    delete nextLinks[id]
    const label = getElementLabel(id)
    commitSite(
      { ...currentSite, styles: nextStyles, textOverrides: nextText, mediaOverrides: nextMedia, linkOverrides: nextLinks },
      `Reset ${label}`,
      'Style',
      `Cleared custom overrides for ${label}.`,
    )
  }

  return {updateElementStyle,updateElementText,updateElementLink,applyMediaFile,previewElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,applyMediaUrl,resetElementOverrides}
}
