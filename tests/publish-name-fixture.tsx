import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {PublishModal} from '../src/PublishModal'
import {original,normalizeSite} from '../src/builderData'
import {auth} from '../src/firebase'
import '../src/index.css'
function Fixture(){
 const [open,setOpen]=useState(false),[title,setTitle]=useState('River Market'),[version,setVersion]=useState(9),[project,setProject]=useState('p1'),[signed,setSigned]=useState(false),[fix,setFix]=useState(''),[published,setPublished]=useState(false),[brand,setBrand]=useState(''),[name,setName]=useState('Online store (suggested)')
 const site=normalizeSite({...structuredClone(original),title,textOverrides:brand?{brand}:{},logo:undefined,buildPhase:'compiled'})
 return <><p>Test-only synthetic release naming — no real ownership or deployment.</p><button onClick={()=>setOpen(true)}>Open fixture</button><button onClick={()=>{setTitle(t=>t==='Willow Market'?'Cedar Market':'Willow Market');setVersion(n=>n+1)}}>Rename and revise</button><button onClick={()=>setVersion(n=>n+1)}>Next revision</button><button onClick={()=>setTitle('')}>Clear title</button><button onClick={()=>{setProject(p=>p==='p1'?'p2':'p1');setTitle('River Market')}}>Switch project</button><button onClick={()=>setSigned(s=>!s)}>Switch identity</button><button onClick={()=>{setPublished(false);setProject('brand-project');setTitle('Marketing headline');setBrand('Harbor Brand');setName('Internal project label')}}>Brand project</button><button onClick={()=>{setPublished(false);setProject('named-project');setTitle('Marketing headline');setBrand('');setName('Durable Store')}}>Named project</button><button onClick={()=>{setProject('published-project');setTitle('Renamed published site');setPublished(true)}}>Previously published project</button><output data-fix>{fix}</output><PublishModal open={open} projectName={name} projectId={project} hasPublishedRevision={published} versionIndex={version} versionLabel={'V'+(version+1)} versionSnapshot={{site,label:'Version'}} site={site} authUser={signed?auth.currentUser as User:null} exporting={false} onClose={()=>setOpen(false)} onSignIn={async()=>{setFix('owner')}} onFixLocal={setFix} onDownloadHtml={async()=>{setFix('download')}} onPublished={()=>{throw new Error('Unexpected publish')}}/></>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
