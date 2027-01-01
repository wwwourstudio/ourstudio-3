import {useRef,useState} from 'react'
import type {Site,LogFilter} from './builderData'
import type {BrandingTabId} from './SiteBrandingCard'

/** Ephemeral editor-only comparison, drawer, composer and project menu state. No source or account authority. */
export function useWorkspaceTransientEditorState(){
  const [hoverPreviewSite, setHoverPreviewSite] = useState<Site | null>(null)
  const graphPairPreviewEpoch=useRef(0)
  const [graphPairFocus,setGraphPairFocus]=useState<{project:string;version:number;index:number;choice:'A'|'B'}|null>(null)
  const [abClickSpotlight, setAbClickSpotlight] = useState<{ label: string; ids: string[] } | null>(null)
  const [noticeUndoIndex, setNoticeUndoIndex] = useState<number | null>(null)
  const abSpotlightTimerRef = useRef<number | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [logFilter, setLogFilter] = useState<LogFilter>('all')
  const [composerDragActive, setComposerDragActive] = useState(false)
  const [logoStudioOpen, setLogoStudioOpen] = useState(false)
  const [brandingTab, setBrandingTab] = useState<BrandingTabId>('logo')
  const [drawerView, setDrawerView] = useState<'logs' | 'map'>('logs')
  const [isolatedDepNodeId, setIsolatedDepNodeId] = useState<string | null>(null)
  const [mapFocusKey, setMapFocusKey] = useState(0)
  const [mapInitialTodo,setMapInitialTodo]=useState(false)
  const [renamingActiveProject, setRenamingActiveProject] = useState(false)
  const [editingProjectName, setEditingProjectName] = useState('')
  return {hoverPreviewSite,setHoverPreviewSite,graphPairPreviewEpoch,graphPairFocus,setGraphPairFocus,abClickSpotlight,setAbClickSpotlight,noticeUndoIndex,setNoticeUndoIndex,abSpotlightTimerRef,drawerOpen,setDrawerOpen,logFilter,setLogFilter,composerDragActive,setComposerDragActive,logoStudioOpen,setLogoStudioOpen,brandingTab,setBrandingTab,drawerView,setDrawerView,isolatedDepNodeId,setIsolatedDepNodeId,mapFocusKey,setMapFocusKey,mapInitialTodo,setMapInitialTodo,renamingActiveProject,setRenamingActiveProject,editingProjectName,setEditingProjectName}
}
