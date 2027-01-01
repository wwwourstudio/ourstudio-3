import type {Dispatch,SetStateAction,RefObject} from 'react'
import {getActivePage,getElementLabel,getParentElementId,normalizeSite,reorderArray,defaultPricing,defaultTestimonials,defaultFaq,type Site,type SelectedElement,type SectionId,type LogLevel} from './builderData'
import type {ElementGraph} from './elementGraph'
import type {CapabilityBindings} from './capabilityInstallFlow'
import {getSelectedMoveMeta} from './editorSelectionOperations'
import {graphSelectionShape} from './selectedElementRole'

type Set<T>=Dispatch<SetStateAction<T>>
type Scope={
 site:Site;siteRef:RefObject<Site>;selected:SelectedElement|null;selectedRef:RefObject<SelectedElement|null>;selectedItemsRef:RefObject<SelectedElement[]>
 selectionGraph:ElementGraph|null;activePage:{id:string};iframeRef:RefObject<HTMLIFrameElement|null>;setSelectedItems:Set<SelectedElement[]>
 editMode:boolean;editDirty:boolean;current:number;liveManualPreviewSite:RefObject<Site|null>;setEditMode:Set<boolean>;setEditDirty:Set<boolean>;setWavePulse:Set<number>;setNotice:Set<string>
 commitSite:(next:Site,label:string,source?:string,message?:string,depNodeId?:string,capabilityBindings?:CapabilityBindings,keepLivePreview?:boolean)=>void
 addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
}

/** Exact ordinary canvas selection, hierarchy, reorder and edit-mode actions.
 * The workspace owns selection, live preview and project persistence. */
export function workspaceElementSelectionActions({site,siteRef,selected,selectedRef,selectedItemsRef,selectionGraph,activePage,iframeRef,setSelectedItems,editMode,editDirty,current,liveManualPreviewSite,setEditMode,setEditDirty,setWavePulse,setNotice,commitSite,addLog}:Scope){
  function setSelectedSingle(next: SelectedElement | null) {
    const items = next ? [next] : []
    setSelectedItems(items)
    iframeRef.current?.contentWindow?.postMessage({ type: 'os-set-selected', ids: items.map(item => item.id) }, '*')
  }

  function patchSelectedItem(id: string, updater: (item: SelectedElement) => SelectedElement) {
    setSelectedItems(prev => prev.map(item => (item.id === id ? updater(item) : item)))
  }

  function removeSelectedItem(id: string) {
    setSelectedItems(prev => {
      const next = prev.filter(item => item.id !== id)
      iframeRef.current?.contentWindow?.postMessage({ type: 'os-set-selected', ids: next.map(item => item.id) }, '*')
      return next
    })
  }

  function focusSelectedItem(id: string) {
    setSelectedItems(prev => {
      const match = prev.find(item => item.id === id)
      if (!match) return prev
      const next = [...prev.filter(item => item.id !== id), match]
      return next
    })
  }

  function clearSelection() {
    setSelectedSingle(null)
  }

  function toggleAboutSection() {
    const currentSite = siteRef.current
    const show = !currentSite.about
    const nextSections: SectionId[] = show
      ? (currentSite.sections.includes('about') ? currentSite.sections : [...currentSite.sections, 'about'])
      : currentSite.sections.filter(id => id !== 'about')
    commitSite(
      { ...currentSite, about: show, sections: nextSections },
      show ? 'Added Our story section' : 'Removed Our story section',
      'Layout',
    )
    if (!show) {
      const remaining = selectedItemsRef.current.filter(item => !item.id.includes('about'))
      setSelectedItems(remaining)
      iframeRef.current?.contentWindow?.postMessage({ type: 'os-set-selected', ids: remaining.map(item => item.id) }, '*')
    }
  }

  function selectParentElement() {
    if (!selectedRef.current) return
    const parentId = getParentElementId(selectedRef.current.id)
    if (!parentId) return
    const isContainer =
      parentId === 'body' ||
      parentId === 'main' ||
      parentId === 'header' ||
      parentId === 'header-nav' ||
      parentId === 'hero-copy' ||
      parentId === 'journeys-head' ||
      parentId === 'footer' ||
      parentId === 'journeys-grid' ||
      parentId.startsWith('section-') ||
      /^card-[a-z0-9-]+$/.test(parentId)
    const parentTag =
      parentId === 'header-nav'
        ? 'nav'
        : parentId === 'hero-copy' || parentId === 'journeys-head' || parentId === 'journeys-grid'
          ? 'div'
          : parentId.startsWith('section-')
            ? 'section'
            : parentId.startsWith('card-')
              ? 'details'
              : parentId
    const actualParent=graphSelectionShape(selectionGraph,parentId,activePage.id)
    const parentEl: SelectedElement = {
      id: parentId,
      tag: actualParent?.tag??parentTag,
      label: getElementLabel(parentId),
      kind:actualParent?.kind??(isContainer?'container':'text'),
      mediaKind:actualParent?.mediaKind,
      text: '',
      color: siteRef.current.styles[parentId]?.color || '',
      backgroundColor: siteRef.current.styles[parentId]?.backgroundColor || '',
    }
    setSelectedSingle(parentEl)
  }

  function moveSelectedElement(delta: -1 | 1) {
    const meta = getSelectedMoveMeta(site,selected)
    if (!meta.kind || meta.index === -1) return
    const toIndex = meta.index + delta
    const currentSite = normalizeSite(siteRef.current)
    if (meta.kind === 'section') {
      const page = getActivePage(currentSite)
      const active = page.sections
      const next = reorderArray(active, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      const nextPages = (currentSite.pages ?? []).map(p => (p.id === page.id ? { ...p, sections: next } : p))
      commitSite({ ...currentSite, pages: nextPages, sections: next }, `Moved section ${delta < 0 ? 'up' : 'down'}`, 'Layout')
    } else if (meta.kind === 'card') {
      const next = reorderArray(currentSite.journeys, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, journeys: next }, `Moved card ${delta < 0 ? 'earlier' : 'later'}`, 'Layout')
    } else if (meta.kind === 'plan') {
      const plans = currentSite.pricing ?? defaultPricing
      const next = reorderArray(plans, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, pricing: next }, `Moved pricing tier ${delta < 0 ? 'earlier' : 'later'}`, 'Layout')
    } else if (meta.kind === 'testimonial') {
      const quotes = currentSite.testimonials ?? defaultTestimonials
      const next = reorderArray(quotes, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, testimonials: next }, `Moved testimonial ${delta < 0 ? 'earlier' : 'later'}`, 'Layout')
    } else if (meta.kind === 'faq-item') {
      const faqs = currentSite.faq ?? defaultFaq
      const next = reorderArray(faqs, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, faq: next }, `Moved FAQ item ${delta < 0 ? 'up' : 'down'}`, 'Layout')
    } else if (meta.kind === 'hero-row') {
      const next = reorderArray(currentSite.heroOrder, meta.index, toIndex, delta > 0 ? 'after' : 'before')
      commitSite({ ...currentSite, heroOrder: next }, `Moved hero row ${delta < 0 ? 'up' : 'down'}`, 'Layout')
    }
  }

  function toggleEditMode() {
    if (siteRef.current.buildPhase === 'awaiting-clarification') return
    if (editMode) {
      liveManualPreviewSite.current=null
      setEditMode(false)
      setSelectedItems([])
      if (editDirty) {
        const versionNumber = current + 1
        const message = `Saved changes (V${versionNumber}).`
        setEditDirty(false)
        setWavePulse(p => p + 1)
        setNotice(message)
        addLog('info', 'Editor', message)
      }
      return
    }
    setEditDirty(false)
    setEditMode(true)
    setNotice('Edit mode on — click to select, Shift+click to add multiple, or drag to reorder.')
    addLog('info', 'Editor', 'Enabled canvas edit mode (drag, select & Shift+click).')
  }

  return {setSelectedSingle,patchSelectedItem,removeSelectedItem,focusSelectedItem,clearSelection,toggleAboutSection,selectParentElement,moveSelectedElement,toggleEditMode}
}
