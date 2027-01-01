import {useEffect,type RefObject,type Dispatch,type SetStateAction} from 'react'
import {getElementLabel,getActivePage,normalizeSite,reorderArray,sectionLabels,type Site,type SectionId,type HeroBlockId,type SelectedElement,type ElementStyle} from './builderData'
import {isSystemGraphLocation} from './workspaceRoute'

type PreviewEventScope={
 iframeRef:RefObject<HTMLIFrameElement|null>
 input:RefObject<HTMLTextAreaElement|null>
 siteRef:RefObject<Site>
 editModeRef:RefObject<boolean>
 lastScrollYRef:RefObject<number>
 expanded:boolean
 setExpanded:(value:boolean)=>void
 setContextMenu:(value:{x:number;y:number;elementId:string}|null)=>void
 setSelectedItems:Dispatch<SetStateAction<SelectedElement[]>>
 setHoverPreviewSite:(site:Site|null)=>void
 setMobilePanel:(panel:'chat'|'preview')=>void
 setEditMode:(value:boolean)=>void
 setEditDirty:(value:boolean)=>void
 updateElementText:(id:string,text:string)=>void
 updateElementStyle:(id:string,patch:Partial<ElementStyle>,label:string)=>void
 switchSitePage:(pageId:string)=>void
 commitSite:(next:Site,label:string,source:string,logMessage?:string)=>void
}

/** Sole ordinary-site iframe event bridge; isolated source workspace messages are denied. */
export function useWorkspacePreviewEvents({iframeRef,input,siteRef,editModeRef,lastScrollYRef,expanded,setExpanded,setContextMenu,setSelectedItems,setHoverPreviewSite,setMobilePanel,setEditMode,setEditDirty,updateElementText,updateElementStyle,switchSitePage,commitSite}:PreviewEventScope){
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (isSystemGraphLocation(window.location)||event.source !== iframeRef.current?.contentWindow) return
      const data = event.data
      if (!data || typeof data !== 'object') return

      if (data.type === 'os-deselect') {
        setContextMenu(null)
        setSelectedItems([])
        return
      }

      if (data.type === 'os-select' && typeof data.id === 'string') {
        setContextMenu(null)
        setHoverPreviewSite(null)
        const el: SelectedElement = {
          id: data.id,
          tag: String(data.tag || 'div'),
          label: getElementLabel(data.id),
          kind: data.kind === 'media' || data.kind === 'container' ? data.kind : 'text',
          text: String(data.text || ''),
          color: String(data.color || ''),
          backgroundColor: String(data.backgroundColor || ''),
          src: data.src ? String(data.src) : undefined,
          mediaKind: data.mediaKind === 'video' ? 'video' : data.mediaKind === 'image' ? 'image' : undefined,
        }
        if (data.shiftKey) {
          setSelectedItems(prev => {
            const exists = prev.some(item => item.id === el.id)
            if (exists) return data.keepFocus ? prev : prev.filter(item => item.id !== el.id)
            if (data.keepFocus && prev.length > 0) {
              return [el, ...prev]
            }
            return [...prev, el]
          })
        } else {
          setSelectedItems([el])
        }
        if (expanded) setExpanded(false)
        if (!data.keepFocus) {
          setMobilePanel('chat')
          requestAnimationFrame(() => input.current?.focus())
        }
        return
      }

      if (data.type === 'os-context-menu' && data.element && typeof data.element.id === 'string') {
        const raw = data.element
        const el: SelectedElement = {
          id: raw.id,
          tag: String(raw.tag || 'div'),
          label: getElementLabel(raw.id),
          kind: raw.kind === 'media' || raw.kind === 'container' ? raw.kind : 'text',
          text: String(raw.text || ''),
          color: String(raw.color || ''),
          backgroundColor: String(raw.backgroundColor || ''),
          src: raw.src ? String(raw.src) : undefined,
          mediaKind: raw.mediaKind === 'video' ? 'video' : raw.mediaKind === 'image' ? 'image' : undefined,
        }
        setSelectedItems([el])
        if (expanded) setExpanded(false)
        const rect = iframeRef.current?.getBoundingClientRect()
        setContextMenu({
          x: (rect?.left ?? 0) + Number(data.clientX || 0),
          y: (rect?.top ?? 0) + Number(data.clientY || 0),
          elementId: el.id,
        })
        return
      }

      if (data.type === 'os-context-menu-browse' && typeof data.id === 'string') {
        const el: SelectedElement = {
          id: data.id,
          tag: String(data.tag || 'div'),
          label: getElementLabel(data.id),
          kind: data.kind === 'media' || data.kind === 'container' ? data.kind : 'text',
          text: String(data.text || ''),
          color: '',
          backgroundColor: '',
          src: data.src ? String(data.src) : undefined,
          mediaKind: data.mediaKind === 'video' ? 'video' : data.mediaKind === 'image' ? 'image' : undefined,
        }
        setEditMode(true)
        setSelectedItems([el])
        if (expanded) setExpanded(false)
        const rect = iframeRef.current?.getBoundingClientRect()
        setContextMenu({
          x: (rect?.left ?? 0) + Number(data.clientX || 0),
          y: (rect?.top ?? 0) + Number(data.clientY || 0),
          elementId: el.id,
        })
        return
      }

      if (data.type === 'os-scroll-y' && typeof data.y === 'number') {
        lastScrollYRef.current = Math.max(0, Math.round(data.y))
        return
      }

      if (data.type === 'os-dirty-edit') {
        if (editModeRef.current) setEditDirty(true)
        return
      }

      if (data.type === 'os-update-text' && typeof data.id === 'string' && typeof data.text === 'string') {
        updateElementText(data.id, data.text)
        return
      }

      if (data.type === 'os-update-geometry' && typeof data.id === 'string') {
        const patch: Partial<ElementStyle> = {}
        if (typeof data.transform === 'string') patch.transform = data.transform
        if (typeof data.width === 'string') patch.width = data.width
        if (typeof data.height === 'string') patch.height = data.height
        if (Object.keys(patch).length > 0) {
          const actionLabel = data.mode === 'move' ? 'Moved' : 'Resized'
          updateElementStyle(data.id, patch, `${actionLabel} #${data.id}`)
        }
        return
      }

      if (data.type === 'os-navigate-page' && typeof data.pageId === 'string') {
        switchSitePage(data.pageId)
        return
      }

      if (data.type === 'os-navigate-page-slug' && typeof data.slug === 'string') {
        const currentSite = normalizeSite(siteRef.current)
        const target = (currentSite.pages ?? []).find(p => p.slug === data.slug)
        if (target) switchSitePage(target.id)
        return
      }

      if (data.type === 'os-navigate-section' && typeof data.sectionId === 'string') {
        const sectionAlias: Record<string, SectionId> = {
          top: 'hero',
          hero: 'hero',
          journeys: 'journeys',
          'trip-list': 'journeys',
          about: 'about',
          pricing: 'pricing',
          testimonials: 'testimonials',
          faq: 'faq',
        }
        const wanted = sectionAlias[data.sectionId] ?? (data.sectionId as SectionId)
        const currentSite = normalizeSite(siteRef.current)
        const targetPage = (currentSite.pages ?? []).find(p => p.sections.includes(wanted))
        if (targetPage) {
          switchSitePage(targetPage.id)
        }
        return
      }

      if (data.type === 'os-reorder-sections') {
        const currentSite = normalizeSite(siteRef.current)
        const page = getActivePage(currentSite)
        const active = page.sections
        const fromIndex = active.indexOf(data.fromId as SectionId)
        const toIndex = active.indexOf(data.toId as SectionId)
        if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
          const next = reorderArray(active, fromIndex, toIndex, data.position === 'after' ? 'after' : 'before')
          const nextPages = (currentSite.pages ?? []).map(p => (p.id === page.id ? { ...p, sections: next } : p))
          commitSite(
            { ...currentSite, pages: nextPages, sections: next },
            `Reordered sections: ${next.map(id => sectionLabels[id]).join(', ')}`,
            'Layout',
          )
        }
        return
      }

      if (data.type === 'os-reorder-cards') {
        const currentSite = siteRef.current
        const fromIndex = Number(data.fromIndex)
        const toIndex = Number(data.toIndex)
        if (fromIndex !== toIndex) {
          const next = reorderArray(currentSite.journeys, fromIndex, toIndex, data.position === 'after' ? 'after' : 'before')
          commitSite(
            { ...currentSite, journeys: next },
            `Reordered cards: ${next.map(t => t.name).join(', ')}`,
            'Layout',
          )
        }
        return
      }

      if (data.type === 'os-reorder-hero-rows') {
        const currentSite = siteRef.current
        const fromIndex = currentSite.heroOrder.indexOf(data.fromId as HeroBlockId)
        const toIndex = currentSite.heroOrder.indexOf(data.toId as HeroBlockId)
        if (fromIndex !== -1 && toIndex !== -1 && fromIndex !== toIndex) {
          const next = reorderArray(currentSite.heroOrder, fromIndex, toIndex, data.position === 'after' ? 'after' : 'before')
          commitSite(
            { ...currentSite, heroOrder: next },
            `Reordered hero rows`,
            'Layout',
            `Reordered hero rows: ${next.join(', ')}.`,
          )
        }
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [expanded])

}
