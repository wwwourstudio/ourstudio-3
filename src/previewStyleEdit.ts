import {getActivePage,type Site,type SelectedElement} from './builderData'
import {buildElementGraph,findGraphInstances} from './elementGraph'
import {graphSelectionShape} from './selectedElementRole'
import {writableCssProperties} from './graphParameterStyles'
import {applyStyleProposal,literalStyleProposal,type StyleEdit} from './localStyleEdit'
/** Independently render the before/after element graph. Reject global style
 * aliases across pages, contextual contrast override, and non-emitted properties. */
export function verifyStyleRenderer(site:Site,edit:StyleEdit){
 try{const page=getActivePage(site),before=buildElementGraph(site),after=buildElementGraph(applyStyleProposal(site,edit))
 const x=findGraphInstances(before,edit.id),y=findGraphInstances(after,edit.id)
 if(x.length!==1||y.length!==1||x[0].pageId!==page.id||y[0].pageId!==page.id||x[0].definitionId!==y[0].definitionId||graphSelectionShape(before,edit.id,page.id)?.kind!=='text'||x[0].directText!==y[0].directText)return false
 const property=writableCssProperties[edit.key],style=document.createElement('div').style,expected=document.createElement('div').style;style.cssText=y[0].inlineCss;expected.setProperty(property,edit.value)
 return !!expected.getPropertyValue(property)&&style.getPropertyValue(property)===expected.getPropertyValue(property)&&y[0].declaredStyle[edit.key]===edit.value
 }catch{return false}
}
export function previewStyleEdit(site:Site,selection:SelectedElement[],prompt:string){const edit=literalStyleProposal(site,selection,prompt);return edit&&verifyStyleRenderer(site,edit)?edit:null}
