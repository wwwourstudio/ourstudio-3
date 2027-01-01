import {Wrench} from 'lucide-react'
import type {PublishModalProps} from './publishModalTypes'
import type {PublishModalModel} from './usePublishModal'
export function PublishPrimaryDock({model,props}:{model:Pick<PublishModalModel,'releaseBlock'|'fix'|'handlePublish'|'publishing'|'slugValid'|'reviewOnly'|'newerDraft'|'slug'|'prior'|'publishedUrl'>;props:Pick<PublishModalProps,'authUser'|'onFixLocal'|'onClose'|'onSignIn'>}){
 const {releaseBlock,fix,handlePublish,publishing,slugValid,reviewOnly,newerDraft,slug,prior,publishedUrl}=model
 const {authUser,onFixLocal,onClose,onSignIn}=props
 return (
          <div className="os-publish-primary-dock flex shrink-0 items-center gap-2 border-t border-white/10 bg-[#111111] px-4 py-3">
            {releaseBlock&&onFixLocal&&<button type="button" onClick={fix} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg bg-white/[.07] px-3 text-xs text-white hover:bg-white/10"><Wrench size={14}/>Fix</button>}
            {authUser?<button type="button" onClick={()=>void handlePublish()} disabled={publishing||!slugValid} aria-busy={publishing} className="os-publish-primary flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg bg-white px-2 text-sm font-semibold text-black disabled:opacity-40">{reviewOnly?'Review readiness':newerDraft?(slug===prior?.slug?'Review republish':'Review new release'):publishedUrl?'Update live link':'Publish'}</button>:<button type="button" onClick={()=>{onClose();void onSignIn()}} className="os-publish-primary flex min-h-11 min-w-0 flex-1 items-center justify-center rounded-lg bg-white px-2 text-sm font-semibold text-black">Sign in to publish link</button>}
          </div>

 )
}
