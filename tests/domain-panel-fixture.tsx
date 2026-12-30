import React,{useState} from 'react'
import {createRoot} from 'react-dom/client'
import {DomainChoicePanel,type DomainConnectionUI} from '../src/components/DomainChoicePanel'
import '../src/index.css'
/** Browser tests ONLY: no production route/import, no provider operations. */
function Fixture(){
 const [state,setState]=useState<DomainConnectionUI['state']>({status:'idle'}),[count,setCount]=useState(0),[discoveries,setDiscoveries]=useState(0),[connections,setConnections]=useState(0)
 const [host,setHost]=useState('example.com')
 const ports:DomainConnectionUI={state,
  chooseMode:()=>setState({status:'idle'}),
  search:hostname=>{setHost(hostname);setState(hostname==='example.net'?{status:'registered',hostname}:hostname==='example.org'?{status:'unknown',hostname}:{status:'available',hostname,indicativeRegistration:'USD 11.00 (test estimate)',indicativeRenewal:'USD 14.00 (test estimate)'})},
  requestQuote:hostname=>setState({status:'quote',quoteId:'synthetic-'+hostname,hostname,registration:'USD 12.00 (test)',renewal:'USD 15.00 (test)',years:1,expiresAt:Date.now()+60_000,registrantVerified:true}),
  connect:hostname=>{setDiscoveries(n=>n+1);setHost(hostname);setState({status:'owner-details',hostname,registrar:'Synthetic Registrar',dnsProvider:'Synthetic DNS',automaticSupported:true})},
  requestConnection:(hostname,method)=>{setConnections(n=>n+1);setState(method==='automatic'?{status:'ownership-pending',hostname}:{status:'dns-instructions',hostname,records:[{type:'CNAME',hostname,value:'staging.example.net'}]})},
  confirmRegistration:()=>{setCount(n=>n+1);setState({status:'registration-pending',hostname:host})},
  check:()=>{setState(s=>s.status==='dns-instructions'||s.status==='registration-pending'?{status:'ownership-pending',hostname:host}:s.status==='ownership-pending'?{status:'dns-pending',hostname:host}:s.status==='dns-pending'?{status:'certificate-pending',hostname:host}:s.status==='certificate-pending'?{status:'verifying',hostname:host}:{status:'ready',hostname:host,url:'https://'+host})}}
 return <main className="mx-auto mt-3 max-w-md rounded-2xl bg-[#1a1a1c] p-5 text-xs text-white"><h1>Local test fixture</h1><DomainChoicePanel integration={ports}/><output aria-label="Synthetic registration count">{count}</output><output aria-label="Synthetic discovery count">{discoveries}</output><output aria-label="Synthetic connection count">{connections}</output></main>
}
createRoot(document.getElementById('root')!).render(<Fixture/>)
