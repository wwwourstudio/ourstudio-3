import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {VerifiedMotionPreview} from '../../../src/capabilities/verifiedMotion/VerifiedMotionPreview'
import {MOTION_IDS,prepareMotionDraft,requestMotionDraft,type InkParameters,type KineticParameters,type LocalApproval} from '../../../src/capabilities/verifiedMotion/registry'
const scope={ownerId:'fixture-owner',projectId:'fixture-site',revision:3}
const ink:InkParameters={seed:41,colors:['#1c2b21','#647b4e','#c3ae6f','#eedfb8'],stroke:8,combine:0,blend:0,stage:23,animate:false}
const type:KineticParameters={words:['FORM','MAKES','SPACE','FEEL','ALIVE'],surface:'#b4d76b',text:'#20261f',duration:450,ambient:true}
function SitePreview(){
 const [p,setP]=useState(ink),[t,setT]=useState(type),[approved,setApproved]=useState(false),[wrong,setWrong]=useState(false),[show,setShow]=useState(true)
 const approval:LocalApproval={...scope,permission:'local-preview',approvedDeviceCompute:approved}
 const a=prepareMotionDraft(requestMotionDraft(MOTION_IDS[0],scope,p),scope,approval),b=prepareMotionDraft(requestMotionDraft(MOTION_IDS[1],scope,t),scope,approval)
 const liveScope=wrong?{...scope,revision:4}:scope
 return <main style={{maxWidth:1050,margin:'auto',padding:12}}><h1>Owner site preview</h1><nav aria-label="Fixture controls" style={{display:'flex',flexWrap:'wrap',gap:8}}><button onClick={()=>setApproved(x=>!x)}>{approved?'Disable local compute':'Enable local compute'}</button><button onClick={()=>setP(x=>({...x,colors:['#301018','#813223','#ce733c','#fcddaa']}))}>Change palette</button><button onClick={()=>setP(x=>({...x,seed:x.seed+1}))}>Change seed</button><button onClick={()=>setP(x=>({...x,stage:x.stage===23?5:23}))}>Toggle stage</button><button onClick={()=>setT(x=>({...x,words:['MAKE','THE','WEB','FEEL','HUMAN']}))}>Change type</button><button onClick={()=>setWrong(x=>!x)}>Change revision</button><button onClick={()=>setShow(x=>!x)}>Toggle leaf</button></nav><h2>Site texture</h2>{show&&a.ok&&<VerifiedMotionPreview draft={a.draft} scope={liveScope} approval={approval}/>}<h2>Site headline</h2>{b.ok&&<VerifiedMotionPreview draft={b.draft} scope={liveScope} approval={approval}/>}<p>Regular existing page content stays editable and separate.</p></main>
}
createRoot(document.getElementById('root')!).render(<SitePreview/>)
