import React,{useEffect,useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {PublishModal} from '../src/PublishModal'
import {original,normalizeSite} from '../src/builderData'
import {responsiveKey,RESPONSIVE_WIDTHS,type ResponsiveEvidence} from '../src/responsiveVerification'
import {auth} from '../src/firebase'
import '../src/index.css'
function Fixture(){
 const [open,setOpen]=useState(false),[current,setCurrent]=useState(0),[success,setSuccess]=useState(''),[fix,setFix]=useState(''),[valid,setValid]=useState(true)
 const site=normalizeSite({...structuredClone(original),buildPhase:'compiled'})
 const responsiveEvidence:ResponsiveEvidence={key:responsiveKey(site),screens:(site.pages??[]).flatMap(p=>RESPONSIVE_WIDTHS.map(width=>({page:p.id,width,issues:[]}))),state:'verified'}
 useEffect(()=>{const revision=()=>setCurrent(n=>n+1),layout=()=>setValid(v=>!v);window.addEventListener('fixture-revision',revision);window.addEventListener('fixture-layout',layout);return()=>{window.removeEventListener('fixture-revision',revision);window.removeEventListener('fixture-layout',layout)}},[])
 const owner=auth.currentUser as User
 return <><p>Test-only synthetic release UI — no real authentication or deployment.</p><button onClick={()=>{setSuccess('');setFix('');setOpen(true)}}>Open fixture</button><button onClick={()=>setCurrent(n=>n+1)}>Change revision</button><button onClick={()=>setValid(x=>!x)}>Toggle layout evidence</button><output data-success>{success}</output><output data-fix>{fix}</output><PublishModal open={open} projectName="Synthetic release" projectId="fixture-project" versionIndex={current} versionLabel={'V'+(current+1)} versionSnapshot={{site,label:'V'+(current+1)}} site={site} responsiveEvidence={valid?responsiveEvidence:null} authUser={owner} exporting={false} onClose={()=>setOpen(false)} onSignIn={async()=>{setFix('owner')}} onFixLocal={setFix} onDownloadHtml={async()=>{setFix('download')}} onPublished={(slug,url)=>setSuccess(slug+' '+url)}/></>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
