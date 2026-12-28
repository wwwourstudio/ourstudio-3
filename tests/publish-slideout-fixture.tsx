import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {PublishModal} from '../src/PublishModal'
import {original} from '../src/builderData'
import type {User} from 'firebase/auth'
import '../src/index.css'
/** UI-only fixture; this is not an authenticated Firebase session. Production authority remains disabled. */
function Fixture(){
 const [open,setOpen]=useState(false)
 return <><button type="button" onClick={()=>setOpen(true)}>Open fixture</button><PublishModal open={open} projectName="Local synthetic site" projectId="fixture-project" versionIndex={0} versionLabel="V1" versionSnapshot={{site:original,label:'V1'}} site={original} authUser={{uid:'fixture-only'} as User} exporting={false} onClose={()=>setOpen(false)} onSignIn={async()=>{}} onDownloadHtml={async()=>{}} onPublished={()=>{throw Error('Fixture must not publish')}}/></>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
