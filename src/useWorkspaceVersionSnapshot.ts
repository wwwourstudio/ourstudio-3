import {useMemo,useRef,useState} from 'react'
import type {ProjectRecord} from './projectStorage'
import {getActivePage,normalizeSite,original,type Version} from './builderData'

/** One exact selected revision and canonical normalized preview snapshot. */
export function useWorkspaceVersionSnapshot(activeProject:ProjectRecord){
  const [versions, setVersions] = useState<Version[]>(activeProject.versions)
  const [current, setCurrent] = useState<number>(activeProject.current)
  const rawSite=versions[Math.min(current,versions.length-1)]?.site??original
  const site=useMemo(()=>normalizeSite(rawSite),[rawSite])
  const hasDraft = site.buildPhase !== 'awaiting-clarification'
  const activePage = getActivePage(site)
  const sitePages = site.pages ?? []
  const siteRef = useRef(site)
  siteRef.current = site
  const versionsRef = useRef(versions)
  versionsRef.current = versions
  const currentRef = useRef(current)
  currentRef.current = current
  return {versions,setVersions,current,setCurrent,rawSite,site,hasDraft,activePage,sitePages,siteRef,versionsRef,currentRef}
}
