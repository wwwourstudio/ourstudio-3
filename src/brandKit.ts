import type {Site} from './builderData'
import {BRAND_KIT_RECIPE,BRAND_FONTS,contrastRatio,resolveBrandTokens,validBrandWeight} from './branding'
import {canonicalJson,sha256} from './releaseProtocol'
import {getReadableTextColor} from './builderData'

const HEX=/^#(?:[\da-f]{3}|[\da-f]{6})$/i
const fontName=/^[\p{L}\p{N}][\p{L}\p{N} .-]{0,79}$/u
const validHex=(x:unknown):x is string=>typeof x==='string'&&HEX.test(x)
const member=(x:unknown,choices:readonly string[])=>x===undefined||typeof x==='string'&&choices.includes(x)
export type BrandKitIssue={field:string;message:string;required:boolean}
export function deriveBrandKit(site:Site){
 const b=site.branding??{},t=resolveBrandTokens(site,getReadableTextColor(site.accent))
 const issues:BrandKitIssue[]=[]
 const issue=(field:string,message:string,required=true)=>issues.push({field,message,required})
 if(!member(b.displayFont,BRAND_FONTS.map(f=>f.id)))issue('displayFont','Choose a supported font recipe.')
 if(b.displayFontName!==undefined&&!fontName.test(b.displayFontName))issue('displayFontName','Choose a valid font name.')
 if(b.bodyFontName!==undefined&&!fontName.test(b.bodyFontName))issue('bodyFontName','Choose a valid font name.')
 if(b.displayWeight!==undefined&&!validBrandWeight(b.displayWeight)||b.bodyWeight!==undefined&&!validBrandWeight(b.bodyWeight))issue('fontWeight','Choose a valid typography weight from 100–900.')
 if(!Number.isFinite(t.scale)||t.scale<0.65||t.scale>1.75)issue('displayScale','Choose a supported display scale.')
 if(!member(b.buttonShape,['sharp','rounded','pill'])||!member(b.buttonStyle,['solid','outline','contrast'])||!member(b.radiusScale,['sharp','soft','plush']))issue('shape','Choose a supported button and layout style.')
 for(const [field,value] of Object.entries(t.colors))if(!validHex(value))issue(field,'This declared color must be a valid hex token; confirm the value.')
 const label=site.textOverrides.brand?.trim()??''
 let logo:{kind:'upload'|'custom'|'wordmark'|'legacy-demo'|'unknown';label:string;ref:string|null}
 if(site.logo?.kind==='upload'&&typeof site.logo.src==='string'&&site.logo.src.trim())logo={kind:'upload',label:'Saved uploaded mark',ref:'site.logo'}
 else if(site.logo?.kind==='custom'&&site.logo.text?.trim())logo={kind:'custom',label:site.logo.text,ref:'site.logo'}
 else if(!site.logo&&label&&(site.sourceKind==='axiom.local-text-site.v1'||site.branding?.wordmarkOnly))logo={kind:'wordmark',label,ref:'site.textOverrides.brand'}
 else if(!site.logo&&site.buildPhase!=='awaiting-clarification'&&site.sourceKind!=='axiom.local-text-site.v1'&&!site.branding?.wordmarkOnly)logo={kind:'legacy-demo',label:label||'Legacy example mark',ref:null}
 else logo={kind:'unknown',label:'Owner mark or wordmark needed',ref:null}
 if(logo.kind==='unknown')issue('logo','Confirm a wordmark or upload a logo.')
 if(logo.kind==='legacy-demo')issue('logo','Legacy renderer mark is not an owner-confirmed logo; replace or keep explicitly.',false)
 const contrast:Array<{field:string;ratio:number|null;status:'declared-pass'|'low'|'unmeasured'}>=[]
 const pair=(field:string,fg:string,bg:string,known=true)=>{
  const ratio=known&&validHex(fg)&&validHex(bg)?contrastRatio(fg,bg):null
  contrast.push({field,ratio,status:ratio===null?'unmeasured':ratio>=4.5?'declared-pass':'low'})
  if(ratio!==null&&ratio<4.5)issue(field,'Declared text/background contrast is below 4.5:1; adjust the exact brand tokens.')
 }
 pair('body',t.colors.bodyText,t.colors.bodyBg)
 pair('header',t.colors.headerText,t.colors.headerBg)
 const solidHero=(site.sourceKind==='axiom.local-text-site.v1'||site.sourceKind==='axiom.local-preview.v2')&&!site.mediaOverrides['hero-img']
 pair('hero',t.colors.heroText,t.colors.heroBg,solidHero)
 pair('hero button',t.cta.color,t.cta.background==='transparent'?t.colors.heroBg:t.cta.background,t.cta.background!=='transparent'||solidHero)
 pair('header button',t.headerCta.color==='inherit'?t.colors.headerText:t.headerCta.color,t.headerCta.background==='transparent'?t.colors.headerBg:t.headerCta.background)
 // Computed/hover/focus/remote font, inherited colors and responsive geometry are separate actual browser evidence.
 const {font,...tokens}=t
 return {recipe:BRAND_KIT_RECIPE,logo,tokens:{...tokens,buttonWeight:'700',buttonStates:{hover:'renderer-defined',focus:'2px currentColor outline',disabled:'capability-specific'}},contrast,issues,state:issues.some(i=>i.required)?'needs-input': 'declared-only',qualification:'Actual responsive, font loading, override and full-state contrast evidence not certified by this projection.'} as const
}
/** Canonical parameters live only in Site; this digest includes exact logo source without exposing it. */
export function brandKitRevision(site:Site):Promise<string>{return sha256(canonicalJson({recipe:BRAND_KIT_RECIPE,brand:deriveBrandKit(site),logo:site.logo??null,explicitWordmark:site.textOverrides.brand??null}))}
