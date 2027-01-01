import React,{useState,useMemo} from 'react'
import {createRoot} from 'react-dom/client'
import {SourceProjectCanvas} from '../src/components/SourceProjectCanvas'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import {EditInspector} from '../src/EditInspector'
import {sourceProjectMetadata,type SourceProjectElement} from '../src/sourceProjectGraph'
import type {SelectedElement} from '../src/builderData'
import type {ContextMenuTab} from '../src/PreviewContextMenu'
import {auth} from '../src/firebase'
import '../src/index.css'
const noop=()=>{}
function App(){
 const [edit,setEdit]=useState(false),[selected,setSelected]=useState(''),[visual,setVisual]=useState<SelectedElement|null>(null),[open,setOpen]=useState(false),[elements,setElements]=useState<SourceProjectElement[]>([]),[tab,setTab]=useState<ContextMenuTab>('content'),[candidate,setCandidate]=useState(''),[target,setTarget]=useState(''),[home,setHome]=useState(0),[ordinary,setOrdinary]=useState(false),[ordinaryText,setOrdinaryText]=useState('')
 const site=useMemo(()=>sourceProjectMetadata(),[])
 const choose=(id:string,v?:SelectedElement)=>{setSelected(id);setVisual(v??null);setTab('content');setOpen(false)}
 return <div className="flex min-h-dvh flex-col"><header className="flex flex-wrap gap-2"><button onClick={()=>setEdit(v=>!v)}>Toggle edit</button><button onClick={()=>setOrdinary(v=>!v)}>Toggle ordinary</button><output id="selected">{selected}</output><output id="candidate" className="max-w-full break-all">{candidate}</output><output id="target">{target}</output><output id="home">{home}</output><output id="ordinary-text">{ordinaryText}</output></header><div className="flex flex-col md:flex-row"><div className="flex h-[420px] min-w-0 flex-1 md:h-[700px]"><SourceProjectCanvas device="desktop" editing={edit} selected={selected} onGraph={g=>setElements(g.elements)} onSelect={choose} onEditLeaf={(id,t)=>{setSelected(id);setTab(t);setOpen(true)}} onGraphLeaf={setTarget} onOpenHome={()=>setHome(n=>n+1)}/></div><div className="flex h-[620px] min-w-0 flex-col md:w-[360px] md:h-[700px]">{ordinary?<EditInspector selected={{id:'ordinary',tag:'p',label:'Ordinary text',kind:'text',text:'Regular draft',color:'#fff',backgroundColor:'#000'}} site={site} imageUrls={[]} parentLabel={null} hasOverrides={false} canMoveUp={false} canMoveDown={false} onSelectParent={noop} onMove={noop} onClearSelection={noop} onResetElement={noop} onPreviewStyle={noop} onCommitStyle={noop} onPreviewAnimation={noop} onReplayAnimation={noop} onPreviewText={noop} onCommitText={(_id,value)=>setOrdinaryText(value)} onMediaFile={noop} onMediaUrl={noop} onToggleAbout={noop}/>:<AdminDojoChat embedded ownerGraphUser={auth.currentUser!} getToken={async()=>{throw Error('No token requested')}} onClose={()=>{}} sourceSite={site} selectedSourceElement={elements.find(e=>e.id===selected)} selectedSourceVisual={visual} selectedSourceInspectorOpen={open} onToggleSourceInspector={setOpen} selectedSourceTab={tab} onClearSourceSelection={()=>choose('')} onPrepareVisualSource={()=>{}} onSourceLabelRequest={r=>setCandidate(JSON.stringify(r))}/>}</div></div></div>
}
createRoot(document.getElementById('root')!).render(<App/>)
