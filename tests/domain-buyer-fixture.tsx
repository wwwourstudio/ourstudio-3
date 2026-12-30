import {useState} from 'react'
import {createRoot} from 'react-dom/client'
import type {User} from 'firebase/auth'
import {DomainChoicePanel} from '../src/components/DomainChoicePanel'
import '../src/index.css'
function Demo(){const [signed,setSigned]=useState(false);const user={uid:'fixture',getIdToken:async()=> 'fixture-only'} as User;return <main className="max-w-sm bg-[#111] p-4 text-white"><button type="button" onClick={()=>setSigned(v=>!v)}>Switch fixture owner</button><DomainChoicePanel authUser={signed?user:null}/></main>}
createRoot(document.getElementById('root')!).render(<Demo/>)
