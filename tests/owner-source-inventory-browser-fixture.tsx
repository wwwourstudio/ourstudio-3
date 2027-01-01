import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {BrowserSystemSource} from '../src/components/BrowserSystemSource'
import '../src/index.css'
const denied=()=>{throw Error('Unexpected source candidate or publication action')}
createRoot(document.getElementById('root')!).render(<main className="max-w-[700px] p-3"><BrowserSystemSource user={auth.currentUser!} publishRequested={false} job={{state:null,start:denied,startImport:denied,check:denied}}/></main>)
