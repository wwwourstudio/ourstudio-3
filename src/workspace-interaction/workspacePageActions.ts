import type {Dispatch,SetStateAction,RefObject} from 'react'
import {normalizeSite,type Site,type Version,type Message,type SelectedElement,type LogLevel,type SectionId} from '../builderData'
type Setter<T>=Dispatch<SetStateAction<T>>
import {slugifyPage} from '../aiClient'
type Scope={
 hoverPreviewSite:Site|null;messages:Message[];currentRef:RefObject<number>;siteRef:RefObject<Site>;versionsRef:RefObject<Version[]>;setHoverPreviewSite:Setter<Site|null>;setPagesOpen:Setter<boolean>;setVersions:Setter<Version[]>;setSelectedItems:Setter<SelectedElement[]>;lastScrollYRef:RefObject<number>;setRevision:Setter<number>;setNotice:Setter<string>;newPageName:string;setNewPageName:Setter<string>;commitSite:(site:Site,label:string,source?:string,logMessage?:string)=>void
}
export function workspacePageActions({hoverPreviewSite,messages,currentRef,siteRef,versionsRef,setHoverPreviewSite,setPagesOpen,setVersions,setSelectedItems,lastScrollYRef,setRevision,setNotice,newPageName,setNewPageName,commitSite}:Scope){
  function switchSitePage(pageId: string) {
    if(hoverPreviewSite&&messages.some(m=>m.abChoices?.kind==='local-preview'&&!m.abChoices.locked&&m.versionIndex===currentRef.current)){
      const target=hoverPreviewSite.pages?.find(p=>p.id===pageId)
      if(target){setHoverPreviewSite({...hoverPreviewSite,activePageId:target.id,sections:[...target.sections]});setPagesOpen(false)}
      return
    }
    const currentSite = normalizeSite(siteRef.current)
    const target = (currentSite.pages ?? []).find(p => p.id === pageId)
    if (!target || target.id === currentSite.activePageId) {
      setPagesOpen(false)
      return
    }
    const nextSite: Site = {
      ...currentSite,
      activePageId: target.id,
      sections: [...target.sections],
    }
    const activeIdx = Math.min(currentRef.current, Math.max(0, versionsRef.current.length - 1))
    const nextVersions = versionsRef.current.map((v, idx) => (idx === activeIdx ? { ...v, site: nextSite } : v))
    versionsRef.current = nextVersions
    siteRef.current = nextSite
    setHoverPreviewSite(null)
    setVersions(nextVersions)
    setSelectedItems([])
    setPagesOpen(false)
    lastScrollYRef.current = 0
    setRevision(r => r + 1)
    setNotice(`Viewing ${target.name} page.`)
  }

  function createSitePage() {
    const name = newPageName.trim()
    if (!name) return
    const currentSite = normalizeSite(siteRef.current)
    const slug = slugifyPage(name)
    const existing = (currentSite.pages ?? []).find(p => p.slug === slug)
    if (existing) {
      setNewPageName('')
      switchSitePage(existing.id)
      return
    }
    const id = `${slug}-${Date.now().toString(36).slice(-3)}`
    const newPage = { id, name: name.slice(0, 24), slug, sections: ['pricing', 'faq'] as SectionId[] }
    const nextPages = [...(currentSite.pages ?? []), newPage]
    const nextSite: Site = {
      ...currentSite,
      pages: nextPages,
      activePageId: id,
      sections: [...newPage.sections],
    }
    setNewPageName('')
    setPagesOpen(false)
    commitSite(nextSite, `Added ${newPage.name} page`, 'Pages', `Created linked page "${newPage.name}".`)
  }

  function deleteSitePage(pageId: string) {
    const currentSite = normalizeSite(siteRef.current)
    const pages = currentSite.pages ?? []
    if (pages.length <= 1) return
    const remaining = pages.filter(p => p.id !== pageId)
    const nextActive = remaining.some(p => p.id === currentSite.activePageId)
      ? remaining.find(p => p.id === currentSite.activePageId)!
      : remaining[0]
    const nextSite: Site = {
      ...currentSite,
      pages: remaining,
      activePageId: nextActive.id,
      sections: [...nextActive.sections],
    }
    commitSite(nextSite, 'Removed page', 'Pages')
    setPagesOpen(false)
  }

  return {switchSitePage,createSitePage,deleteSitePage}
}
