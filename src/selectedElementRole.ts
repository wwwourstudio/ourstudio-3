import type {SelectedElement} from './builderData'
import {findGraphInstances,type ElementGraph} from './elementGraph'
export type SelectedRole='button'|'link'|'text'|'image'|'video'|'section'|'container'|'unknown'
const buttonClasses=new Set(['cta','header-cta','plan-cta','os-mod-btn','os-mod-btn-ghost','button','btn'])
const containerTags=new Set(['body','main','header','footer','nav','div','aside','figure','details','ul','ol','table','tbody','tr','fieldset','form'])
const textTags=new Set(['h1','h2','h3','h4','h5','h6','p','span','label','li','dt','dd','small','strong','em','blockquote','figcaption','time'])
/** Exact current page/instance definition and observed tag must agree; no ID
 * substring, guessed role, cross-page match or ambiguous duplicate selection. */
export function selectedElementRole(graph:ElementGraph|null,selection:SelectedElement,pageId:string):SelectedRole {
 if(!graph)return 'unknown'
 const instances=findGraphInstances(graph,selection.id,pageId)
 if(instances.length!==1)return 'unknown'
 const instance=instances[0],definition=graph.definitions[instance.definitionId]
 if(!definition||definition.tag!==selection.tag.toLowerCase())return 'unknown'
 const tag=definition.tag,classes=(instance.attributes.class??'').split(/\s+/)
 if(tag==='button'||instance.attributes.role==='button'||tag==='a'&&classes.some(c=>buttonClasses.has(c)))return 'button'
 if(tag==='a')return 'link'
 if(tag==='img')return 'image'
 if(tag==='video')return 'video'
 if(tag==='section'||tag==='article'||tag==='div'&&Boolean(instance.attributes['data-section-id']?.trim()))return 'section'
 if(textTags.has(tag)||selection.kind==='text'&&instance.directText.trim()&&!instance.childIds.length)return 'text'
 if(selection.kind==='container'&&containerTags.has(tag))return 'container'
 return 'unknown'
}

/** For expert Map/parent selections there is no iframe-observed tag. Only an
 * exact graph instance supplies the selection tag/kind; never infer ID types. */
export function graphSelectionShape(graph:ElementGraph|null,id:string,pageId:string):Pick<SelectedElement,'tag'|'kind'|'mediaKind'>|null{
 if(!graph)return null
 const instances=findGraphInstances(graph,id,pageId)
 if(instances.length!==1)return null
 const instance=instances[0],tag=graph.definitions[instance.definitionId]?.tag
 if(!tag)return null
 if(tag==='img'||tag==='video')return {tag,kind:'media',mediaKind:tag==='video'?'video':'image'}
 return {tag,kind:tag==='button'||tag==='a'||textTags.has(tag)||instance.directText.trim()&&!instance.childIds.length?'text':'container'}
}
