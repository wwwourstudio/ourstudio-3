import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {MediaStudioPanel,type MediaStudioTab} from '../src/MediaStudioPanel'
import '../src/index.css'
function Fixture(){
 const [target,setTarget]=useState('hero-img'),[src,setSrc]=useState('/fixture.png'),[tab,setTab]=useState<MediaStudioTab|undefined>(),[token,setToken]=useState(0)
 const [events,setEvents]=useState<unknown[]>([])
 const record=(event:unknown)=>setEvents(prev=>[...prev,event])
 return <main className="max-w-sm bg-black p-4 text-white">
  <button onClick={()=>setTarget(t=>t==='hero-img'?'section-photo':'hero-img')}>Switch target</button>
  <button onClick={()=>{setTab('generate');setToken(n=>n+1)}}>Request generate tab</button>
  <MediaStudioPanel mediaTargetId={target} currentSrc={src} currentKind={src.endsWith('.mp4')?'video':'image'} imageUrls={['/fixture.png','/fixture-2.png']} requestedTab={tab} requestedTabToken={token} onMediaUrl={(id,url)=>{setSrc(url);record({type:'url',id,url})}} onMediaFile={(id,file)=>record({type:'file',id,name:file.name})} onRequestImagePair={(prompt,aspectRatio)=>record({type:'pair',prompt,aspectRatio})} onRequestImageEdit={async prompt=>{record({type:'edit',prompt});return {ok:true,message:'Fixture verified edit'}}} onApplyMotionLoop={(id,anim)=>record({type:'motion',id,anim})}/>
  <output data-events>{JSON.stringify(events)}</output>
 </main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
