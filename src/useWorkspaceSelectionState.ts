import {useMemo,useRef,useState} from 'react'
import type {SavedElementStyle} from './EditInspector'
import type {ContextMenuTab,ContextMenuMediaTab} from './PreviewContextMenu'
import {getElementLabel,getParentElementId,type Site,type SelectedElement,type Version} from './builderData'
import {buildElementGraph} from './elementGraph'
import {selectedElementRole} from './selectedElementRole'
import {getSelectedMoveMeta} from './editorSelectionOperations'

/** Ordinary editor selection state and derived inspection metadata. The active
 * project and page remain owned by the workspace and all writes use its actions. */
export function useWorkspaceSelectionState({site,versions,current,pageId,guest}:{site:Site;versions:Version[];current:number;pageId:string;guest:boolean}){
  const [editMode, setEditMode] = useState(false)
  const [selectedItems, setSelectedItems] = useState<SelectedElement[]>([])
  const selected = selectedItems[selectedItems.length - 1] ?? null
  const [editDirty,setEditDirty]=useState(false)
  const [savedElementStyles, setSavedElementStyles] = useState<SavedElementStyle[]>(() => {
    try {
      const raw = guest ? window.localStorage.getItem('ourstudio.guest.savedElementStyles.v2') : null
      return raw ? (JSON.parse(raw) as SavedElementStyle[]) : []
    } catch {
      return []
    }
  })
  const [toolsOpen, setToolsOpen] = useState(false)
  const lastSingleSelectedRef = useRef<SelectedElement | null>(null)
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; elementId: string } | null>(null)
  const [inspectorFocus, setInspectorFocus] = useState<{ tab?: ContextMenuTab; mediaTab?: ContextMenuMediaTab; token: number }>({ token: 0 })
  const selectionGraph=useMemo(()=>{if(!selected||selectedItems.length!==1)return null;try{return buildElementGraph(site)}catch{return null}},[versions,current,Boolean(selected),selectedItems.length===1,pageId])
  const selectedRole=selected?selectedElementRole(selectionGraph,selected,pageId):'unknown'
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const selectedItemsRef = useRef(selectedItems)
  selectedItemsRef.current = selectedItems
  const editModeRef = useRef(editMode)
  editModeRef.current = editMode
  const moveMeta=getSelectedMoveMeta(site,selected)
  const parentId=selected?getParentElementId(selected.id):null
  const parentLabel=parentId?getElementLabel(parentId):null
  const hasSelectedOverrides=selected?Boolean(site.styles[selected.id]||site.textOverrides[selected.id]||site.mediaOverrides[selected.id]):false
  return {editMode,setEditMode,editDirty,setEditDirty,selectedItems,setSelectedItems,selected,savedElementStyles,setSavedElementStyles,toolsOpen,setToolsOpen,lastSingleSelectedRef,contextMenu,setContextMenu,inspectorFocus,setInspectorFocus,selectionGraph,selectedRole,selectedRef,selectedItemsRef,editModeRef,moveMeta,parentLabel,hasSelectedOverrides}
}
