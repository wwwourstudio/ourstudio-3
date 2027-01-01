import type {CardProps} from './types'
import {FooterSocialCard} from '../FooterSocialCard'
export function MessageFooterCard({message,i,scope}:CardProps){
  const {activeRun,localBuildBusy,activeProjectId,current,saveFooterSocialRequest,setMessages}=scope
  return <>
                {message.footerSocialRequest?.status==='pending'&&<FooterSocialCard key={i+'-'+message.footerSocialRequest.versionIndex} initial={message.footerSocialRequest.links} disabled={Boolean(activeRun||localBuildBusy)||message.footerSocialRequest.projectId!==activeProjectId||message.footerSocialRequest.versionIndex!==current} onSave={links=>saveFooterSocialRequest(i,links)} onCancel={()=>setMessages(prev=>prev.map((m,mi)=>mi===i&&m.footerSocialRequest?{...m,footerSocialRequest:{...m.footerSocialRequest,status:'cancelled'},reply:'Questionnaire closed. Any saved requested links remain; reopen social links to complete or remove them.'}:m))}/>}
  </>
}
