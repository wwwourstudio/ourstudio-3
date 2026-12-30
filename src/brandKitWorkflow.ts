import type {Site} from './builderData'
import {applyPaletteToSite,BRAND_FONTS,BRAND_PALETTES,type BrandFontId,type ButtonShape,type ButtonStyle,type RadiusScale} from './branding'
import {deriveBrandKit} from './brandKit'
import {buildDependencyMap} from './dependencyMap'
import {canonicalJson,revisionDigest} from './releaseProtocol'
export const BRAND_KIT_LEAF='leaf-brand-kit'
export type BrandKitWorkflowBinding={schema:1;projectId:string;versionIndex:number;revision:string;status:'pending'|'approved'|'cancelled'}
export const BRAND_BUTTON_PRESETS:Array<{id:string;label:string;shape:ButtonShape;style:ButtonStyle;radius:RadiusScale}>=[
 {id:'soft',label:'Soft · solid',shape:'rounded',style:'solid',radius:'soft'},
 {id:'round',label:'Round · solid',shape:'pill',style:'solid',radius:'plush'},
 {id:'sharp',label:'Sharp · outline',shape:'sharp',style:'outline',radius:'sharp'},
 {id:'contrast',label:'Soft · contrast',shape:'rounded',style:'contrast',radius:'soft'},
]
export type BrandMarkChoice={kind:'keep'}|{kind:'wordmark';text:string}|{kind:'upload';src:string;fileName:string}
export type BrandKitChoices={palette:string|null;font:BrandFontId|'keep'|null;buttons:string|null;mark:BrandMarkChoice|null}
export const emptyBrandKitChoices=():BrandKitChoices=>({palette:null,font:null,buttons:null,mark:null})
export async function bindBrandKit(site:Site,projectId:string,versionIndex:number,ownerScope:string):Promise<BrandKitWorkflowBinding>{
 return {schema:1,projectId,versionIndex,revision:await revisionDigest(projectId,versionIndex,{site,ownerScope}),status:'pending'}
}
export async function exactBrandKitBinding(site:Site,projectId:string,versionIndex:number,ownerScope:string,binding:BrandKitWorkflowBinding){
 if(binding.schema!==1||binding.status!=='pending'||binding.projectId!==projectId||binding.versionIndex!==versionIndex)return false
 return (await bindBrandKit(site,projectId,versionIndex,ownerScope)).revision===binding.revision
}
export function hasOwnerBrandMark(site:Site){return ['upload','custom','wordmark'].includes(deriveBrandKit(site).logo.kind)}
export function validExistingBrandKit(site:Site){return hasOwnerBrandMark(site)&&deriveBrandKit(site).issues.length===0&&buildDependencyMap(site).nodeMap[BRAND_KIT_LEAF]?.issues.length===0}
export function validBrandWordmark(value:string){if(typeof value!=='string')return false;const s=value.trim();return s.length>0&&s.length<=80&&!/^(unknown|skip|skipped|not sure|tbd|n\/a|you decide|none)$/i.test(s)}
export const BRAND_MARK_BYTES=1_000_000
export function validBrandUpload(mark:Extract<BrandMarkChoice,{kind:'upload'}>){
 if(typeof mark.src!=='string'||typeof mark.fileName!=='string')return false
 const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+=*)$/.exec(mark.src)
 if(!match||!mark.fileName.trim()||mark.fileName.length>120||match[2].length>Math.ceil(BRAND_MARK_BYTES/3)*4||match[2].length%4!==0)return false
 try{const decoded=atob(match[2]);if(decoded.length>BRAND_MARK_BYTES)return false;const bytes=decoded.slice(0,12);return match[1]==='png'?bytes.startsWith('\x89PNG\r\n\x1a\n'):match[1]==='jpeg'?bytes.startsWith('\xff\xd8\xff'):bytes.startsWith('RIFF')&&bytes.slice(8,12)==='WEBP'}catch{return false}
}
/** Partial draft projection only. No provider or existing site mutation. */
export function previewBrandKit(base:Site,choice:BrandKitChoices):Site{
 let next=base
 const palette=BRAND_PALETTES.find(p=>p.id===choice.palette)
 if(palette){next=applyPaletteToSite(next,palette);if(next.sourceKind!=='axiom.local-preview.v2')next={...next,styles:{...next.styles,'section-hero':{...next.styles['section-hero'],color:palette.headerText}}}}
 const font=BRAND_FONTS.find(f=>f.id===choice.font)
 if(font){const {displayFontName,bodyFontName,...rest}=next.branding??{};next={...next,branding:{...rest,displayFont:font.id,displayScale:1,displayItalic:false}}}
 const button=BRAND_BUTTON_PRESETS.find(b=>b.id===choice.buttons)
 if(button)next={...next,branding:{...next.branding,buttonShape:button.shape,buttonStyle:button.style,radiusScale:button.radius}}
 if(choice.mark?.kind==='wordmark'&&validBrandWordmark(choice.mark.text)){
  const text=choice.mark.text.trim();next={...next,logo:null,branding:{...next.branding,wordmarkOnly:true},textOverrides:{...next.textOverrides,brand:text,'footer-brand':text}}
 }
 if(choice.mark?.kind==='upload'&&validBrandUpload(choice.mark))next={...next,logo:{kind:'upload',src:choice.mark.src,fileName:choice.mark.fileName},branding:{...next.branding,wordmarkOnly:false}}
 return next
}
const issueSignature=(nodeId:string,issue:{id:string;severity:string;code:string;message:string})=>canonicalJson([nodeId,issue.id,issue.severity,issue.code,issue.message])
export function checkBrandKitCandidate(base:Site,choice:BrandKitChoices){
 const candidate=previewBrandKit(base,choice),kit=deriveBrandKit(candidate),errors:string[]=[]
 if(!(choice.palette==='keep'||BRAND_PALETTES.some(p=>p.id===choice.palette)))errors.push('Choose a palette, or keep the current colors.')
 if(!(choice.font==='keep'||BRAND_FONTS.some(f=>f.id===choice.font)))errors.push('Choose a font pairing, or keep the current type.')
 if(!(choice.buttons==='keep'||BRAND_BUTTON_PRESETS.some(p=>p.id===choice.buttons)))errors.push('Choose button styling, or keep the current style.')
 if(!choice.mark||!(choice.mark.kind==='keep'&&hasOwnerBrandMark(base)||choice.mark.kind==='wordmark'&&validBrandWordmark(choice.mark.text)||choice.mark.kind==='upload'&&validBrandUpload(choice.mark)))errors.push('Confirm a saved mark, a valid wordmark, or a supported local image.')
 errors.push(...kit.issues.map(i=>i.message))
 if(errors.length)return {candidate,kit,errors:[...new Set(errors)],ready:false}
 const previous=buildDependencyMap(base),after=buildDependencyMap(candidate)
 if(after.nodeMap[BRAND_KIT_LEAF]?.issues.length!==0)errors.push('The exact Brand Kit dependency is still unresolved.')
 const old=new Set(Object.values(previous.nodeMap).flatMap(n=>n.issues.map(i=>issueSignature(n.id,i))))
 const fresh=Object.values(after.nodeMap).flatMap(n=>n.issues.filter(i=>!old.has(issueSignature(n.id,i))).map(i=>n.label+': '+i.message))
 if(fresh.length)errors.push('New static checks need review: '+fresh.slice(0,3).join(' · '))
 return {candidate,kit,errors,ready:errors.length===0}
}
