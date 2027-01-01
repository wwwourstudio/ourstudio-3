import {useEffect,useMemo,useRef,useState} from 'react'
import {projectFeatureTodo} from '../mapTodo'
import {RESPONSIVE_LEAF_ID} from '../responsiveVerification'
import {getNodeAncestors,type DepNode,type DependencyCompileResult} from '../dependencyMap'
import type {DependencyMapViewProps,TraceState} from './types'

export function useMapNavigationState(props:DependencyMapViewProps,tree:DependencyCompileResult){
  const {site,accountContext,projectGraph,humanWork,initialTodo=false,initialFocusNodeId,focusRequestKey,responsiveEvidence}=props
  const [focusId, setFocusId] = useState<string>('site-root')
  const [selectedNodeId, setSelectedNodeId] = useState<string>('site-root')
  const [inspectorOpen, setInspectorOpen] = useState(Boolean(initialFocusNodeId && initialFocusNodeId !== 'site-root'))
  const [inspectorMode, setInspectorMode] = useState<'todo'|'properties'>('properties')
  const [todoRootId,setTodoRootId]=useState<string|null>(initialTodo?initialFocusNodeId??'site-root':null)
  const todo = useMemo(()=>projectGraph?{open:[],clear:[],automatic:[],featureIds:[],assumptions:0,approvals:0,errors:0,warnings:0}:projectFeatureTodo(tree, accountContext?.signedIn && accountContext.cloudStatus==='syncing'?'leaf-account-session':null,{...humanWork,site}),[tree,projectGraph,accountContext?.signedIn,accountContext?.cloudStatus,humanWork,site])
  const [trace, setTrace] = useState<TraceState>({
    running: false,
    direction: 'idle',
    message: '',
    activePath: [],
    focusedId: null,
    fixesApplied: 0,
  })
  const timersRef = useRef<number[]>([])
  const inspectorReturnFocus = useRef<HTMLElement | null>(null)
  const mapDetailsToggle = useRef<HTMLButtonElement>(null)
  const mapTodoToggle = useRef<HTMLButtonElement>(null)

  // Isolate dependency map immediately when opened from a specific Error / Warning / Info log entry
  useEffect(() => {
    if (!initialFocusNodeId) return
    const target = tree.nodeMap[initialFocusNodeId]
    if (!target) return
    const parentId = target.children.length > 0 ? target.id : (tree.parentMap[target.id] ?? 'site-root')
    setFocusId(parentId)
    setSelectedNodeId(target.id)
    setInspectorOpen(target.id !== 'site-root'||Boolean(projectGraph&&focusRequestKey))
    if(projectGraph&&focusRequestKey)setTodoRootId(null)
    setInspectorMode('properties')
    const ancestors = getNodeAncestors(tree.parentMap, target.id)
    setTrace({
      running: false,
      direction: target.status === 'ok' ? 'up' : 'down',
      message: target.id === 'site-root' ? '' : target.issues[0]
        ? `Isolated ${target.label}: ${target.issues[0].message}`
        : `Isolated dependency map for ${target.label}.`,
      activePath: ancestors,
      focusedId: target.id,
      fixesApplied: 0,
    })
  }, [initialFocusNodeId,focusRequestKey])

  // This account trace follows observed cloud status; a retry never clears
  // the failure banner until the corresponding operation is confirmed.
  useEffect(()=>{
    if(selectedNodeId!=='leaf-account-session'||!accountContext?.signedIn)return
    const node=tree.nodeMap[selectedNodeId];if(!node)return
    setTrace({running:false,direction:node.issues.length?'down':'up',
      message:node.issues[0]?.message??(accountContext.cloudStatus==='synced'?'Cloud sync confirmed.':'Cloud connection status: '+accountContext.cloudStatus),
      activePath:getNodeAncestors(tree.parentMap,node.id),focusedId:node.id,fixesApplied:0})
  },[selectedNodeId,accountContext?.cloudStatus,accountContext?.cloudFailureReason])

  useEffect(()=>{
    if(selectedNodeId!==RESPONSIVE_LEAF_ID||!responsiveEvidence)return
    const node=tree.nodeMap[RESPONSIVE_LEAF_ID]
    if(!node)return
    setTrace({running:false,direction:node.issues.length?'down':'up',message:node.issues[0]?.message??'Current rendered layout receipt passed.',activePath:getNodeAncestors(tree.parentMap,node.id),focusedId:node.id,fixesApplied:0})
  },[selectedNodeId,responsiveEvidence])

  // Keep focus/selection valid if pages/sections are removed
  useEffect(() => {
    if (!tree.nodeMap[focusId]) {
      setFocusId('site-root')
    }
    if (!tree.nodeMap[selectedNodeId]) {
      setSelectedNodeId(tree.nodeMap[focusId] ? focusId : 'site-root')
    }
  }, [tree, focusId, selectedNodeId])

  useEffect(() => {
    return () => {
      timersRef.current.forEach(t => window.clearTimeout(t))
      timersRef.current = []
    }
  }, [])

  const focusNode: DepNode = tree.nodeMap[focusId] ?? tree.root
  const selectedNode: DepNode = tree.nodeMap[selectedNodeId] ?? focusNode
  const breadcrumbs = getNodeAncestors(tree.parentMap, focusNode.id)
    .map(id => tree.nodeMap[id])
    .filter(Boolean)

  function clearTimers() {
    timersRef.current.forEach(t => window.clearTimeout(t))
    timersRef.current = []
  }

  function inspectNode(node: DepNode,opener?:HTMLElement) {
    if(opener)inspectorReturnFocus.current=opener
    else if(document.activeElement instanceof HTMLElement)inspectorReturnFocus.current=document.activeElement
    setSelectedNodeId(node.id)
    setInspectorOpen(true)
    setInspectorMode('properties')
    requestAnimationFrame(()=>document.getElementById('dependency-map-inspector')?.querySelector<HTMLButtonElement>('button[aria-label="Close dependency details"]')?.focus({preventScroll:true}))
  }

  function closeInspector(restoreFocus=true) {
    setInspectorOpen(false)
    if(!restoreFocus)return
    requestAnimationFrame(()=>{
      const opener=inspectorReturnFocus.current
      if(opener?.isConnected&&!opener.closest('[inert],[aria-hidden="true"]')&&opener.getClientRects().length){
        opener.focus({preventScroll:true})
        if(document.activeElement===opener)return
      }
      const cardOpener=document.querySelector<HTMLElement>('[data-map-card-inspect="'+CSS.escape(selectedNodeId)+'"]');if(cardOpener?.getClientRects().length){cardOpener.focus({preventScroll:true});if(document.activeElement===cardOpener)return}
      (inspectorMode==='todo'||projectGraph?mapTodoToggle.current:mapDetailsToggle.current)?.focus({preventScroll:true})
    })
  }

  function selectTodoNode(id: string) {
    const live = tree.nodeMap[id]
    if (!live) return
    // Selecting a task navigates the exact current tree, never calls a repair.
    clearTimers()
    setTrace({running:false,direction:'idle',message:'',activePath:[],focusedId:null,fixesApplied:0})
    setTodoRootId(null)
    setFocusId(live.id)
    setSelectedNodeId(id)
    setInspectorMode('properties')
    setInspectorOpen(true)
    requestAnimationFrame(()=>document.getElementById('dependency-map-inspector')?.querySelector<HTMLButtonElement>('button[aria-label="Close dependency details"]')?.focus({preventScroll:true}))
  }

  function drillInto(node: DepNode) {
    setTodoRootId(null)
    if(projectGraph)setInspectorOpen(false)
    setSelectedNodeId(node.id)
    if (node.children.length > 0) {
      setFocusId(node.id)
    }
  }

  function openMatrixNode(id: string) {
    const node=tree.nodeMap[id]
    if(!node)return
    clearTimers()
    setTrace({running:false,direction:'idle',message:'',activePath:[],focusedId:null,fixesApplied:0})
    setTodoRootId(null)
    if(node.children.length){drillInto(node)}
    else{setFocusId(tree.parentMap[id]??'site-root');inspectNode(node)}
  }
  return {focusId,setFocusId,selectedNodeId,setSelectedNodeId,inspectorOpen,setInspectorOpen,inspectorMode,setInspectorMode,todoRootId,setTodoRootId,todo,trace,setTrace,timersRef,inspectorReturnFocus,mapDetailsToggle,mapTodoToggle,focusNode,selectedNode,breadcrumbs,clearTimers,inspectNode,closeInspector,selectTodoNode,drillInto,openMatrixNode}
}
