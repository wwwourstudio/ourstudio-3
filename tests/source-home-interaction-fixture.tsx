
import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {SourceProjectCanvas} from '../src/components/SourceProjectCanvas'
import {StudioHome} from '../src/components/StudioHome'
import {auth} from '../src/firebase'
import '../src/index.css'
function App(){
 const [editing,setEditing]=useState(false),[selected,setSelected]=useState(''),[graphId,setGraphId]=useState(''),[handoff,setHandoff]=useState<{text:string;attachment?:File}|null>(null),[actualSend,setActualSend]=useState('')
 return <div className="flex h-dvh min-h-0 flex-col"><header className="flex gap-2"><button onClick={()=>setEditing(v=>!v)}>Toggle edit</button><output id="selected">{selected}</output><output id="graph-id">{graphId}</output><output id="actual-send">{actualSend}</output></header><div className="flex min-h-0 flex-1 justify-center overflow-hidden">
 {handoff?<StudioHome projects={[]} authUser={auth.currentUser} initialDraft={handoff} onStart={(text,file)=>setActualSend(text+'|'+(file?.name??''))} onOpenProject={()=>{}} onRenameProject={async()=>{}} onCreateNew={()=>{}} onOpenAccount={()=>{}} onSignOut={()=>{}}/>:<SourceProjectCanvas device="desktop" editing={editing} selected={selected} onSelect={setSelected} onGraphLeaf={setGraphId} onContinueHome={(text,attachment)=>setHandoff({text,attachment})}/>}
 </div></div>
}
createRoot(document.getElementById('root')!).render(<App/>)
