/** Page-local text parameters for repeated content sections. Global chrome and
 * hero identity retain their existing shared contract. */
const scopedIds=new Set(['about-label','about-title','about-body','contact-title','contact-body','journeys-title','journeys-label'])
export function canPageScopeText(id:string){return scopedIds.has(id)}
export function pageTextOverrideKey(pageId:string,id:string){
 if(!/^[a-z][a-z0-9-]{0,100}$/.test(pageId)||!canPageScopeText(id))return null
 return 'page:'+pageId+':'+id
}
export function pageTextOverride(overrides:Record<string,string>,pageId:string|undefined,id:string){
 const key=pageId?pageTextOverrideKey(pageId,id):null
 return key&&Object.hasOwn(overrides,key)?overrides[key]:undefined
}
