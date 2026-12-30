import type {Site,ElementStyle} from './builderData'
import {deriveBrandKit} from './brandKit'
import {materializeLegacyHeroRoles} from './previewHeroRoles'
import {BRAND_FONTS,validBrandWeight,type BrandFontId,type ButtonShape,type ButtonStyle,type RadiusScale} from './branding'
import {buildDependencyMap} from './dependencyMap'
import {canonicalJson} from './releaseProtocol'
type Colors=ReturnType<typeof deriveBrandKit>['tokens']['colors']
export type BrandParameterDraft={colors:Colors;font:BrandFontId|'keep';scale:string;displayWeight:string;bodyWeight:string;italic:boolean;shape:ButtonShape;style:ButtonStyle;radius:RadiusScale}
const hex=/^#(?:[\da-f]{3}|[\da-f]{6})$/i
export const validBrandHex=(x:unknown):x is string=>typeof x==='string'&&hex.test(x)
const member=(x:unknown,items:readonly string[])=>typeof x==='string'&&items.includes(x)
export function initialBrandParameters(site:Site):BrandParameterDraft{
 const t=deriveBrandKit(site).tokens
 return {colors:{...t.colors},font:'keep',scale:String(t.scale),displayWeight:t.displayWeight,bodyWeight:t.bodyWeight,italic:t.displayItalic,shape:site.branding?.buttonShape??'rounded',style:site.branding?.buttonStyle??'solid',radius:site.branding?.radiusScale??'soft'}
}
export function brandParametersChanged(site:Site,draft:BrandParameterDraft){return canonicalJson(initialBrandParameters(site))!==canonicalJson({...draft,scale:String(Number(draft.scale))})}
export function checkBrandParameters(base:Site,draft:BrandParameterDraft){
 const original=initialBrandParameters(base),errors:string[]=[]
 const fields=Object.keys(original.colors) as Array<keyof Colors>
 if(fields.some(key=>!validBrandHex(draft.colors?.[key])))errors.push('Enter valid hex color values.')
 if(!member(draft.font,['keep',...BRAND_FONTS.map(f=>f.id)])||!draft.scale.trim()||!Number.isFinite(Number(draft.scale))||Number(draft.scale)<0.65||Number(draft.scale)>1.75)errors.push('Choose a supported font pairing and heading scale from 0.65–1.75.')
 if(!validBrandWeight(Number(draft.displayWeight))||!validBrandWeight(Number(draft.bodyWeight)))errors.push('Choose a valid heading and body font weight.')
 if(typeof draft.italic!=='boolean'||!member(draft.shape,['sharp','rounded','pill'])||!member(draft.style,['solid','outline','contrast'])||!member(draft.radius,['sharp','soft','plush']))errors.push('Choose supported button and corner values.')
 if(errors.length)return {ready:false,candidate:base,kit:deriveBrandKit(base),errors,changed:false}
 let candidate=base
 const c=draft.colors,o=original.colors
 const heroChanged=c.heroBg!==o.heroBg||c.heroText!==o.heroText
 const styles={...(heroChanged?materializeLegacyHeroRoles(base):base.styles)}
 const patch=(id:string,key:keyof ElementStyle,value:string)=>{styles[id]={...styles[id],[key]:value}}
 for(const [key,property] of [['bodyBg','backgroundColor'],['bodyText','color']] as const)if(c[key]!==o[key]){
  patch('body',property,c[key])
  for(const id of ['main','section-about'])if(base.styles[id]?.[property]!==undefined&&base.styles[id]?.[property]===base.styles.body?.[property])patch(id,property,c[key])
 }
 for(const [key,property] of [['headerBg','backgroundColor'],['headerText','color']] as const)if(c[key]!==o[key]){
  patch('header',property,c[key]);if(base.styles.footer?.[property]===undefined||base.styles.footer?.[property]===base.styles.header?.[property])patch('footer',property,c[key])
 }
 if(c.heroBg!==o.heroBg)patch('section-hero','backgroundColor',c.heroBg)
 if(c.heroText!==o.heroText){
  patch('section-hero','color',c.heroText)
  if(base.sourceKind==='axiom.local-preview.v2'){const {contrastMode,...rest}=styles['section-hero'];styles['section-hero']={...rest,colorSource:'owner'}}
 }
 const changed=brandParametersChanged(base,draft)
 if(changed){
  const branding={...base.branding}
  if(fields.some(key=>c[key]!==o[key]))delete branding.paletteId
  if(draft.font!=='keep'){branding.displayFont=draft.font;delete branding.displayFontName;delete branding.bodyFontName}
  if(Number(draft.scale)!==Number(original.scale))branding.displayScale=Number(draft.scale)
  if(draft.displayWeight!==original.displayWeight)branding.displayWeight=Number(draft.displayWeight)
  if(draft.bodyWeight!==original.bodyWeight)branding.bodyWeight=Number(draft.bodyWeight)
  if(draft.italic!==original.italic)branding.displayItalic=draft.italic
  if(draft.shape!==original.shape)branding.buttonShape=draft.shape
  if(draft.style!==original.style)branding.buttonStyle=draft.style
  if(draft.radius!==original.radius)branding.radiusScale=draft.radius
  candidate={...base,accent:c.accent,styles,branding}
 }
 const kit=deriveBrandKit(candidate)
 // The mark is a separate explicit workflow. Preserve its unresolved issue; never mark it satisfied here.
 errors.push(...kit.issues.filter(issue=>issue.field!=='logo').map(issue=>issue.message))
 const old=buildDependencyMap(base),after=buildDependencyMap(candidate)
 const sig=(id:string,i:{id:string;code:string;severity:string;message:string})=>canonicalJson([id,i.id,i.code,i.severity,i.message])
 const before=new Set(Object.values(old.nodeMap).flatMap(n=>n.issues.map(i=>sig(n.id,i))))
 const fresh=Object.values(after.nodeMap).flatMap(n=>n.issues.filter(i=>!before.has(sig(n.id,i))).map(i=>n.label+': '+i.message))
 if(fresh.length)errors.push('New static checks need review: '+fresh.slice(0,3).join(' · '))
 return {ready:changed&&errors.length===0,candidate,kit,errors:[...new Set(errors)],changed}
}
