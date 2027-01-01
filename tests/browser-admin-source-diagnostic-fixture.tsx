import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {AdminDojoChat} from '../src/components/AdminDojoChat'
import type {QueueView,QueueNode} from '../src/server/adminWorkQueue'
const node=(id:string,label:string,children:string[],status:QueueNode['status']):QueueNode=>({id,label,children,dependsOn:[],status,historical:null,workerId:'fixture',receipt:null})
const tasks:QueueView={schema:'ourstudio.admin-work-queue.v1',root:'root',seedDigest:'a'.repeat(64),sourceRunner:'not-configured',planner:'deterministic-scaffold',nodes:[node('root','Work',['task-11111111-1111-4111-8111-111111111111','task-22222222-2222-4222-8222-222222222222'],'planned'),node('task-11111111-1111-4111-8111-111111111111','Audit dependencies',['step-one'],'planned'),node('task-22222222-2222-4222-8222-222222222222','Verify compiler',['step-two'],'blocked'),node('step-one','Check source inventory',[],'planned'),node('step-two','Read exact receipt',[],'blocked')]}
for(let i=3;i<=13;i++){const hex=i.toString(16),id='task-'+hex.repeat(8)+'-'+hex.repeat(4)+'-4'+hex.repeat(3)+'-8'+hex.repeat(3)+'-'+hex.repeat(12);tasks.nodes[0].children.push(id);tasks.nodes.push(node(id,'Fixture task '+i,[],i===12?'working':i===13?'error':'planned'))}
const token=async()=> 'fixture-owner-token'
createRoot(document.querySelector('#root')!).render(<AdminDojoChat embedded ownerQueue={tasks} ownerGraphUser={auth.currentUser!} getToken={token} onClose={()=>{}} onSourceImportRequest={path=>{document.querySelector('#chosen')!.textContent=path}} onSourceLabelRequest={(request,revision)=>{document.querySelector('#chosen')!.textContent=request.path+':'+revision}} onDiagnosticCandidate={(path,revision)=>{document.querySelector('#chosen')!.textContent=path+':'+revision}}/>)
