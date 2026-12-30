import {type Site,type SelectedElement} from './builderData'
import {buildElementGraph,findGraphInstances} from './elementGraph'
import {applyNameProposal,literalNameProposal,type NameEdit} from './localNameEdit'
export function verifyNameRenderer(site:Site,edit:NameEdit){
 try {if(site.logo)return false;const after=applyNameProposal(site,edit),a=buildElementGraph(site),b=buildElementGraph(after)
 for(const id of ['brand','footer-brand']){const old=findGraphInstances(a,id),next=findGraphInstances(b,id);if(!old.length||old.length!==next.length||!next.every((x,i)=>x.definitionId===old[i].definitionId&&x.pageId===old[i].pageId&&x.directText.trim()===edit.name))return false}
 return true}catch{return false}
}
export function previewNameEdit(site:Site,projectName:string,selection:SelectedElement[],prompt:string){const edit=literalNameProposal(site,projectName,selection,prompt);return edit&&verifyNameRenderer(site,edit)?edit:null}
