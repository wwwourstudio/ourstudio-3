import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {BrowserSystemSource} from '../src/components/BrowserSystemSource'
import {original} from '../src/builderData'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import {deriveRenderedProjectGraph,type SourceProjectElement} from '../src/sourceProjectGraph'
import {sourceFunctionById,type SourceModuleGraph} from '../src/sourceModuleGraph'
import '../src/index.css'
const user=auth.currentUser!
const store=await openMatrixDraftStore(user.uid,()=>auth.currentUser===user);await store.read();store.close()
const noCompile=()=>{throw Error('Unexpected compile or publication')}
const selectedFixture=new URLSearchParams(location.search).has('selectedStyle')
function Fixture(){
 const [selected,setSelected]=useState<SourceProjectElement>(),[stale,setStale]=useState(false)
 const [revision,setRevision]=useState(0),[graph,setGraph]=useState<SourceModuleGraph|null>(null),[inspect,setInspect]=useState<ReturnType<typeof sourceFunctionById>>(null)
 return <main className="mx-auto flex h-dvh max-w-[460px] flex-col"><button onClick={()=>setRevision(v=>v+1)}>Change displayed Matrix revision</button>
 {selectedFixture&&<div><section data-el="source-home" className={stale?"p-3 text-sm text-white bg-black gap-2":"p-3 text-xs text-white bg-black gap-2"} onClick={()=>setSelected(deriveRenderedProjectGraph(document,[{id:"source-home",label:"Selected fixture text",path:"src/components/Value.tsx"}]).elements.find(e=>e.id==="source-home"))}>Select exact rendered fixture text</section><button onClick={()=>setSelected(undefined)}>Clear fixture selection</button><button onClick={()=>{setSelected(undefined);setStale(v=>!v)}}>Toggle stale rendered fixture style</button></div>}
 <AdminDojoChat embedded ownerGraphUser={user} selectedSourceElement={selected} matrixGraphRevision={revision} sourceSite={original} getToken={async()=> 'fixture-owner-token'} onClose={()=>{}} sourceDiagnosticsChanged={r=>setGraph(r.moduleGraph??null)} onInspectSourceLeaf={id=>{const exact=graph?sourceFunctionById(graph,id):null;setInspect(exact);return Boolean(exact)}}/>
 {inspect&&<aside className="fixed inset-0 z-[200] overflow-auto bg-shell p-3"><button onClick={()=>setInspect(null)}>Return to chat</button><BrowserSystemSource user={user} inspectPath={inspect.path} inspectFunction={inspect} publishRequested={false} job={{state:null,start:noCompile,startImport:noCompile,check:noCompile}}/></aside>}</main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
