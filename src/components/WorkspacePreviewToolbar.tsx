import type {Site,Version} from '../builderData'
import type {Set} from '../workspaceComparisonTypes'
import type {useSystemEditorScope} from '../useSystemEditorScope'
import {PreviewToolbar,type PreviewToolbarProps} from './PreviewToolbar'
import {systemEditorPages} from '../useSystemEditorScope'
import {hiddenOnPage} from '../elementVisibility'
import {getElementLabel} from '../builderData'
const scopeNoop=()=>{}

type Props=Pick<PreviewToolbarProps,'editMode'|'editDirty'|'pagesMenuRef'|'pagesOpen'|'setPagesOpen'|'activePage'|'sitePages'|'newPageName'|'setNewPageName'|'deviceMenuRef'|'deviceOpen'|'setDeviceOpen'|'device'|'setDevice'|'historyOpen'|'expanded'>&{
 privateAdminActive:boolean;systemScope:ReturnType<typeof useSystemEditorScope>;toggleEditMode:()=>void;switchSitePage:(id:string)=>unknown;deleteSitePage:(id:string)=>void;createSitePage:()=>void;current:number;versions:Version[];undoVersion:()=>void;redoVersion:()=>void;setHistoryOpen:Set<boolean>;setExpanded:Set<boolean>;site:Site;setDraftElementVisibility:(id:string,hidden:boolean)=>void
}
export function WorkspacePreviewToolbar({privateAdminActive,systemScope,editMode,editDirty,toggleEditMode,pagesMenuRef,pagesOpen,setPagesOpen,activePage,sitePages,switchSitePage,deleteSitePage,newPageName,setNewPageName,createSitePage,deviceMenuRef,deviceOpen,setDeviceOpen,device,setDevice,current,versions,undoVersion,redoVersion,historyOpen,setHistoryOpen,expanded,setExpanded,site,setDraftElementVisibility}:Props){
  return <PreviewToolbar
          protectedProject={privateAdminActive}
          onOpenSource={undefined}
          editMode={privateAdminActive?systemScope.visualEditing&&systemScope.view==='preview':editMode}
          editDirty={!privateAdminActive&&editDirty}
          onToggleEditMode={privateAdminActive?systemScope.toggleVisualEdit:toggleEditMode}
          pagesMenuRef={pagesMenuRef}
          pagesOpen={pagesOpen}
          setPagesOpen={setPagesOpen}
          activePage={privateAdminActive?systemEditorPages[0]:activePage}
          sitePages={privateAdminActive?systemEditorPages:sitePages}
          onSwitchSitePage={privateAdminActive?()=>{systemScope.navigate('preview');setPagesOpen(false)}:switchSitePage}
          onDeleteSitePage={privateAdminActive?scopeNoop:deleteSitePage}
          newPageName={privateAdminActive?'':newPageName}
          setNewPageName={privateAdminActive?scopeNoop:setNewPageName}
          onCreateSitePage={privateAdminActive?scopeNoop:createSitePage}
          deviceMenuRef={deviceMenuRef}
          deviceOpen={deviceOpen}
          setDeviceOpen={setDeviceOpen}
          device={device}
          setDevice={next=>{setDevice(next);if(privateAdminActive)systemScope.navigate('preview')}}
          canUndo={!privateAdminActive&&current>0}
          canRedo={!privateAdminActive&&current<versions.length-1}
          onUndo={privateAdminActive?scopeNoop:undoVersion}
          onRedo={privateAdminActive?scopeNoop:redoVersion}
          historyOpen={historyOpen}
          onToggleHistory={()=>setHistoryOpen(open=>!open)}
          expanded={expanded}
          onToggleExpanded={() => setExpanded(!expanded)}
          hiddenElements={privateAdminActive?[]:hiddenOnPage(site,activePage.id).map(id=>({id,label:getElementLabel(id)}))}
          onShowHidden={privateAdminActive?undefined:id=>setDraftElementVisibility(id,false)}
        />
}
