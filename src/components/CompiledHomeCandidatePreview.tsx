import {useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {User} from 'firebase/auth'
import type {Site} from '../builderData'
import type {SourceModuleGraph} from '../sourceModuleGraph'
import {ProjectPreviewCanvas} from './ProjectPreviewCanvas'
import {readGraphBoundCompiledPreview} from '../readGraphBoundCompiledPreview'
import {staticCompiledHomeDocument} from '../staticCompiledHomeDocument'
import type {CompiledHomePreview} from '../compiledHomePreviewContract'
export type CompiledHomePreviewScope={user:User;site:Site;graph:SourceModuleGraph;matrixRevision:number}
/** Same shared canvas for actual static candidate markup. No message listener,
 * candidate JavaScript, edit controls, release or network action. */
export function CompiledHomeCandidatePreview({scope,digest}:{scope:CompiledHomePreviewScope;digest:string}){
 const dialog=useRef<HTMLDialogElement>(null),frame=useRef<HTMLIFrameElement>(null),trigger=useRef<HTMLButtonElement>(null),controller=useRef<AbortController|null>(null),alive=useRef(false),latest=useRef({scope,digest});latest.current={scope,digest}
 const [artifact,setArtifact]=useState<{receipt:CompiledHomePreview;document:string}|null>(null),[status,setStatus]=useState(''),[shown,setShown]=useState(false)
 useEffect(()=>{alive.current=true;setArtifact(null);setShown(false);dialog.current?.close();return()=>{alive.current=false;controller.current?.abort()}},[scope.user,scope.site,scope.graph,scope.matrixRevision,digest])
 const close=()=>{controller.current?.abort();setArtifact(null);setShown(false);dialog.current?.close();trigger.current?.focus()}
 async function open(){controller.current?.abort();const c=new AbortController();controller.current=c;const current=()=>alive.current&&!c.signal.aborted&&latest.current.digest===digest&&latest.current.scope.user===scope.user&&latest.current.scope.site===scope.site&&latest.current.scope.graph===scope.graph&&latest.current.scope.matrixRevision===scope.matrixRevision;setArtifact(null);setStatus('Preparing exact isolated compiled Home preview…');setShown(true);dialog.current?.showModal();try{const receipt=await readGraphBoundCompiledPreview(digest,scope.user,scope.site,scope.graph,scope.matrixRevision,current,c.signal);if(current()){setArtifact({receipt,document:staticCompiledHomeDocument(receipt.markup,receipt.stylesheet.css)});setStatus('Exact compiled candidate · unpublished.')}}catch(error){if(current())setStatus(error instanceof Error?error.message:'Exact preview unavailable. No source changed.')}}
 return <><button ref={trigger} type="button" className="min-h-9 rounded border border-line px-3 text-white" onClick={()=>void open()}>Preview compiled candidate</button>{createPortal(<dialog ref={dialog} aria-label="Compiled Home candidate preview" onCancel={e=>{e.preventDefault();close()}} className="fixed inset-0 m-auto h-dvh max-h-dvh w-screen max-w-screen bg-shell text-white backdrop:bg-black/70">{shown&&<div className="flex h-full min-h-0 flex-col"><header className="flex shrink-0 items-center justify-between gap-3 border-b border-line p-4"><div><h2 className="text-sm font-semibold">Compiled Home candidate</h2><p className="text-xs text-muted">Isolated owner-local static render · exact candidate stylesheet · not a full production build.</p></div><button type="button" onClick={close} className="rounded border border-line px-3 py-2 text-xs">Close preview</button></header><p role="status" className="shrink-0 p-3 text-xs text-muted">{status}</p>{artifact&&<div className="flex min-h-0 flex-1 justify-center overflow-hidden p-2"><ProjectPreviewCanvas frameRef={frame} revision={artifact.receipt.previewDigest} title="Exact compiled unpublished Home" srcDoc={artifact.document} device="desktop" editing={false} localOnly staticOnly/></div>}</div>}</dialog>,document.body)}</>
}
