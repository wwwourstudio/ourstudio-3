import {useEffect,useMemo,useRef,useState,type RefObject} from 'react'
import {documentFor,type Site,type SelectedElement} from './builderData'
import {verifyOwnerLocalSession} from './localMotionClient'
import {MOTION,PEEL} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
type Context={
 rawSite:Site;site:Site;hoverPreviewSite:Site|null;activeProjectId:string;current:number;revision:number;hasDraft:boolean;editMode:boolean;imageUrls:string[]
 liveManualPreviewSite:RefObject<Site|null>;editModeRef:RefObject<boolean>;selectedItemsRef:RefObject<SelectedElement[]>;lastScrollYRef:RefObject<number>
}
/** Construct precisely the current sandbox document; retain the live manual edit
 * document, and keep the existing owner-local motion session verification. */
export function useWorkspacePreviewDocument({rawSite,site,hoverPreviewSite,activeProjectId,current,revision,hasDraft,editMode,imageUrls,liveManualPreviewSite,editModeRef,selectedItemsRef,lastScrollYRef}:Context){
  const [localMotionPreview,setLocalMotionPreview]=useState<{projectId:string;version:number;site:string;capabilities:string[]}|null>(null)
  const motionActive=Boolean(localMotionPreview&&localMotionPreview.projectId===activeProjectId&&localMotionPreview.version===current&&localMotionPreview.site===JSON.stringify(site)&&!hoverPreviewSite&&!editMode)
  useEffect(()=>{if(!motionActive||!localMotionPreview)return;let active=true;const check=()=>void verifyOwnerLocalSession({projectId:localMotionPreview.projectId,version:localMotionPreview.version,serializedSite:localMotionPreview.site}).then(ok=>{if(active&&!ok)setLocalMotionPreview(null)});const timer=window.setInterval(check,5000);window.addEventListener('focus',check);return()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',check)}},[motionActive,localMotionPreview])
  const previewSite = hoverPreviewSite ?? site
  const renderedPreview=useRef<{html:string;project:string;revision:number;images:typeof imageUrls}|null>(null)
  const previewSrcDoc = useMemo(()=>{
    const prior=renderedPreview.current
    if(hasDraft&&editMode&&!hoverPreviewSite&&liveManualPreviewSite.current===rawSite&&prior?.project===activeProjectId&&prior.revision===revision&&prior.images===imageUrls)return prior.html
    const html=hasDraft?documentFor(previewSite,imageUrls,{
      editMode:editModeRef.current,
      selectedIds:selectedItemsRef.current.map(item=>item.id),
      abSpotlightIds:[],
      initialScrollY:lastScrollYRef.current,
      localMotionPreview:motionActive&&localMotionPreview?.capabilities.includes(MOTION),
      localPeelPreview:motionActive&&localMotionPreview?.capabilities.includes(PEEL),
    }):''
    renderedPreview.current={html,project:activeProjectId,revision,images:imageUrls}
    return html
  },[hasDraft,previewSite,imageUrls,motionActive,localMotionPreview?.capabilities,editMode,hoverPreviewSite,activeProjectId,revision,rawSite])


 return {previewSrcDoc,setLocalMotionPreview}
}
