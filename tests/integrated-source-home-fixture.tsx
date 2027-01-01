import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {SourceProjectCanvas} from '../src/components/SourceProjectCanvas'
import {original} from '../src/builderData'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import type {SourceProjectElement} from '../src/sourceProjectGraph'
import '../src/index.css'
const user=auth.currentUser!,store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user);await store.read();store.close()
function Fixture(){
 const [selected,setSelected]=useState(''),[elements,setElements]=useState<SourceProjectElement[]>([])
 return <main className="grid h-dvh grid-cols-[460px_1fr]"><section className="flex min-h-0 flex-col"><output id="source-selection">{selected}</output>{elements.filter(e=>e.id==="source-home-account"&&e.authoredDataEl===e.id).map(e=><button key={e.id} onClick={()=>setSelected(e.id)}>Select rendered account dependency</button>)}<AdminDojoChat embedded ownerGraphUser={user} selectedSourceElement={elements.find(e=>e.id===selected)} matrixGraphRevision={0} sourceSite={original} getToken={async()=> 'fixture-owner-token'} onClose={()=>{}}/></section>
 <SourceProjectCanvas device="desktop" editing selected={selected} onSelect={setSelected} onGraph={graph=>setElements(graph.elements)}/></main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
