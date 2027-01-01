import type {ComponentProps,Dispatch,SetStateAction} from 'react'
import type {ContextMenuTab,ContextMenuMediaTab} from '../../PreviewContextMenu'
import type {BrandingTabId} from '../../SiteBrandingCard'
import type {Site,SelectedElement} from '../../builderData'
import type {MessageCardScope} from '../project-message/types'
import type {workspaceBrandActions} from '../../workspace-interaction/workspaceBrandActions'
import type {workspaceMediaActions} from '../../workspaceMediaActions'
import {auth} from '../../firebase'
import {getElementLabel} from '../../builderData'
import {WorkspaceEditorToolPanel} from '../WorkspaceEditorToolPanel'
import {SiteBrandingCard} from '../../SiteBrandingCard'
type ToolPanel=ComponentProps<typeof WorkspaceEditorToolPanel>
type Inspector=ToolPanel['inspectorProps']
type Setter<T>=Dispatch<SetStateAction<T>>
export type ToolsScope=Pick<MessageCardScope,'activeProjectId'|'current'|'guest'|'authUser'|'verifiedAccountReady'|'cloudHydratedRef'|'acknowledgedCloud'|'conflicts'|'setHoverPreviewSite'|'setNotice'|'addLog'|'startAiImageTurn'|'setMobilePanel'> & Pick<ToolPanel,'selectedItems'|'selected'|'lastSingleSelectedRef'|'toolsOpen'|'savedElementStyles'|'messages'|'setSavedElementStyles'|'persistGuestStyles'|'resetElementOverrides'|'resetElementGeometry'> & Pick<ReturnType<typeof workspaceBrandActions>,'approveBrandParameters'|'brandOwnerScope'> & {
 logoStudioOpen:boolean;brandingTab:BrandingTabId;setLogoStudioOpen:Setter<boolean>;commitSite:(site:Site,label:string,source?:string,detail?:string)=>void;handleGenerateLogoPair:ReturnType<typeof workspaceMediaActions>['handleGenerateLogoPair'];mediaActions:()=>ReturnType<typeof workspaceMediaActions>;moveMeta:{canMoveUp:boolean;canMoveDown:boolean};inspectorFocus:{tab?:ContextMenuTab;mediaTab?:ContextMenuMediaTab;token:number};runPrompt:(text:string,items?:SelectedElement[])=>void;
 site:Inspector['site'];imageUrls:Inspector['imageUrls'];parentLabel:Inspector['parentLabel'];hasSelectedOverrides:Inspector['hasOverrides'];selectParentElement:Inspector['onSelectParent'];moveSelectedElement:Inspector['onMove'];clearSelection:Inspector['onClearSelection'];previewElementStyle:Inspector['onPreviewStyle'];updateElementStyle:Inspector['onCommitStyle'];previewElementAnimation:Inspector['onPreviewAnimation'];replayElementAnimation:Inspector['onReplayAnimation'];previewElementText:Inspector['onPreviewText'];updateElementText:Inspector['onCommitText'];updateElementLink:Inspector['onCommitLink'];switchSitePage:Inspector['onNavigatePage'];applyMediaFile:Inspector['onMediaFile'];applyMediaUrl:Inspector['onMediaUrl'];toggleAboutSection:Inspector['onToggleAbout'];addJourneyCard:Inspector['onAddCard'];duplicateJourneyCard:Inspector['onDuplicateCard'];deleteJourneyCard:Inspector['onDeleteCard'];addPricingPlan:Inspector['onAddPlan'];duplicatePricingPlan:Inspector['onDuplicatePlan'];deletePricingPlan:Inspector['onDeletePlan'];addTestimonial:Inspector['onAddTestimonial'];duplicateTestimonial:Inspector['onDuplicateTestimonial'];deleteTestimonial:Inspector['onDeleteTestimonial'];addFaqItem:Inspector['onAddFaq'];duplicateFaqItem:Inspector['onDuplicateFaq'];deleteFaqItem:Inspector['onDeleteFaq'];applyImageAppearanceEdit:Inspector['onRequestImageEdit']
}
export function WorkspaceOrdinaryTools({scope}:{scope:ToolsScope}){
 const {logoStudioOpen,selected,site,brandingTab,activeProjectId,current,guest,authUser,verifiedAccountReady,cloudHydratedRef,acknowledgedCloud,conflicts,approveBrandParameters,setHoverPreviewSite,commitSite,setNotice,handleGenerateLogoPair,mediaActions,addLog,setLogoStudioOpen,selectedItems,lastSingleSelectedRef,toolsOpen,imageUrls,parentLabel,hasSelectedOverrides,moveMeta,selectParentElement,moveSelectedElement,clearSelection,previewElementStyle,updateElementStyle,previewElementAnimation,replayElementAnimation,previewElementText,updateElementText,updateElementLink,switchSitePage,applyMediaFile,applyMediaUrl,toggleAboutSection,addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,applyImageAppearanceEdit,startAiImageTurn,inspectorFocus,savedElementStyles,messages,setSavedElementStyles,persistGuestStyles,resetElementOverrides,resetElementGeometry,setMobilePanel,runPrompt,brandOwnerScope}=scope
 return (
          <WorkspaceEditorToolPanel branding={logoStudioOpen && !selected && (
            <SiteBrandingCard
              site={site}
              initialTab={brandingTab}
              scopeKey={activeProjectId+':'+current}
              onApplyParameters={((guest&&!authUser)||Boolean(authUser&&verifiedAccountReady&&cloudHydratedRef.current&&auth.currentUser?.uid===authUser.uid&&acknowledgedCloud.current.has(activeProjectId)&&!conflicts.current.has(activeProjectId)))?(base,draft)=>approveBrandParameters(base,draft,activeProjectId,current):undefined}
              onPreviewSite={setHoverPreviewSite}
              onCommitSite={(nextSite, label, detail) => {
                commitSite(nextSite, label, 'Brand Kit', detail)
                setNotice(label)
              }}
              onGenerateLogoPair={handleGenerateLogoPair}
              onUploadLogo={mediaActions().handleUploadCustomLogo}
              onResetLogo={mediaActions().handleResetLogo}
              onExportStatus={msg => {
                setNotice(msg)
                addLog('info', 'Logo', msg)
              }}
              onClose={() => {
                setHoverPreviewSite(null)
                setLogoStudioOpen(false)
              }}
            />
          )}
            selectedItems={selectedItems} selected={selected} lastSingleSelectedRef={lastSingleSelectedRef} toolsOpen={toolsOpen} inspectorProps={{site,imageUrls,parentLabel,hasOverrides:hasSelectedOverrides,canMoveUp:moveMeta.canMoveUp,canMoveDown:moveMeta.canMoveDown,onSelectParent:selectParentElement,onMove:moveSelectedElement,onClearSelection:clearSelection,onPreviewStyle:previewElementStyle,onCommitStyle:updateElementStyle,onPreviewAnimation:previewElementAnimation,onReplayAnimation:replayElementAnimation,onPreviewText:previewElementText,onCommitText:updateElementText,onCommitLink:updateElementLink,onNavigatePage:switchSitePage,onMediaFile:applyMediaFile,onMediaUrl:applyMediaUrl,onToggleAbout:toggleAboutSection,onAddCard:addJourneyCard,onDuplicateCard:duplicateJourneyCard,onDeleteCard:deleteJourneyCard,onAddPlan:addPricingPlan,onDuplicatePlan:duplicatePricingPlan,onDeletePlan:deletePricingPlan,onAddTestimonial:addTestimonial,onDuplicateTestimonial:duplicateTestimonial,onDeleteTestimonial:deleteTestimonial,onAddFaq:addFaqItem,onDuplicateFaq:duplicateFaqItem,onDeleteFaq:deleteFaqItem,onRequestImageEdit:applyImageAppearanceEdit,onRequestImagePair:(targetId,imgPrompt)=>startAiImageTurn(imgPrompt,targetId,getElementLabel(targetId)),requestedTab:inspectorFocus.tab,requestedMediaTab:inspectorFocus.mediaTab,requestedTabToken:inspectorFocus.token}}
            savedElementStyles={savedElementStyles} messages={messages} setSavedElementStyles={setSavedElementStyles} persistGuestStyles={persistGuestStyles} setNotice={setNotice} resetElementOverrides={resetElementOverrides} resetElementGeometry={resetElementGeometry} updateElementStyle={updateElementStyle} remixElement={(label,el)=>{setMobilePanel('chat');runPrompt(`Remix ${label} with 2 fresh, distinct A/B style and layout variations`,[el])}} motionScope={()=>{const ownerScope=brandOwnerScope();return ownerScope?{ownerScope,projectId:activeProjectId,revision:current}:undefined}}/>
 )
}
