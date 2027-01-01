import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import {StudioComposerFrame,StudioComposerTextarea} from '../src/components/StudioComposer'
import {HomeTypingPlaceholder} from '../src/components/HomeTypingPlaceholder'
import '../src/index.css'
const phrase='A very long animated suggestion with 👩🏽‍💻 a complete grapheme and a long final detail that must never be clipped mid-letter.'
const draft='A retained multiline draft with a long first line and full wording.\nSecond line with 👩🏽‍💻 unchanged.'
function Fixture(){
 const [expanded,setExpanded]=useState(false),[value,setValue]=useState(draft),[submitted,setSubmitted]=useState('')
 return <main className="mx-auto w-[280px] max-w-full p-2 text-white"><StudioComposerFrame data-composer-expanded={expanded?'true':'false'} onSubmit={e=>{e.preventDefault();setSubmitted(value)}}><div className="relative min-w-0"><StudioComposerTextarea expanded={expanded} value={value} aria-label="Fixture draft" onChange={e=>setValue(e.target.value)} onFocus={()=>setExpanded(true)} rows={1}/></div><button type="submit">Submit exact draft</button></StudioComposerFrame><button onClick={()=>setExpanded(false)}>Collapse draft</button><output data-submitted>{submitted}</output><div className="relative h-10 w-[130px]" data-typing-fixture><HomeTypingPlaceholder phrases={[phrase]}/></div><button onClick={e=>{const box=e.currentTarget.previousElementSibling as HTMLElement;box.style.width='1400px'}}>Widen typing area</button></main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
