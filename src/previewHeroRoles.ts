import type {ElementStyle,Site} from './builderData'
import {paletteFromAccent} from './brandPalette'
/** Only pre-provenance, byte-identical role pairs from the old local preview
 * recipe are migrated. Distinct values, additional style properties and any
 * explicit owner provenance remain untouched. An old owner re-selecting the
 * exact same generated pair was indistinguishable in the original schema. */
export function legacyGeneratedHeroPair(site:Site):boolean{
 if(site.sourceKind!=='axiom.local-preview.v2')return false
 const a=site.styles['hero-kicker'],b=site.styles['hero-subtitle']
 if(!a||!b||Object.keys(a).length!==1||Object.keys(b).length!==1||typeof a.color!=='string'||a.color!==b.color)return false
 const seeds=site.previewVisual?.roles
 if(seeds){try{return a.color===paletteFromAccent(seeds.secondarySeed).heroText}catch{return false}}
 return a.color==='#151515'||a.color==='#f6f6f6'
}
export function inheritedPreviewHeroText(site:Site,id:'hero-kicker'|'hero-subtitle'):ElementStyle|undefined{
 const local=site.styles[id]
 return site.sourceKind==='axiom.local-preview.v2'&&legacyGeneratedHeroPair(site)?undefined:local
}
export function automaticPreviewHero(site:Site):boolean{
 if(site.sourceKind!=='axiom.local-preview.v2')return false
 const hero=site.styles['section-hero']
 return !hero?.contrastMode&&hero?.colorSource!=='owner'&&(hero?.colorSource==='preview-role'||legacyGeneratedHeroPair(site))
}

export function materializeLegacyHeroRoles(site:Site):Site['styles']{
 if(!legacyGeneratedHeroPair(site))return site.styles
 const styles={...site.styles}
 delete styles['hero-kicker'];delete styles['hero-subtitle']
 if(automaticPreviewHero(site))styles['section-hero']={...styles['section-hero'],colorSource:'preview-role'}
 return styles
}

type ContrastFailure={id:string;message:string}
/** Conservative source qualification for the generated hero only. A failing
 * bound or unmeasurable media must never be treated as a verified release leaf. */
export function previewHeroContrastFailures(site:Site):ContrastFailure[]{
 if(site.sourceKind!=='axiom.local-preview.v2')return []
 const hero=site.styles['section-hero'],copy=site.styles['hero-copy']
 const unsupported=(s?:ElementStyle)=>Boolean(s?.filter&&s.filter!=='none'||s?.opacity&&Number(s.opacity)!==1)
 const parse=(s?:string)=>{const m=s?.match(/^#([\da-f]{6}|[\da-f]{3})$/i);if(!m)return null;const hex=m[1].length===3?m[1].split('').map(x=>x+x).join(''):m[1];return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))}
 const lum=(rgb:number[])=>rgb.reduce((sum,x,i)=>{const v=x/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0)
 const worst=(fg:number[],bg:number[],alpha:number)=>{const lo=lum(alpha===0?bg:bg.map(v=>Math.max(0,Math.floor(v*(1-alpha))-1))),hi=lum(alpha===0?bg:bg.map(v=>Math.min(255,Math.ceil(v*(1-alpha)+255*alpha)+1))),f=lum(fg);return f>=lo&&f<=hi?1:Math.min((Math.max(f,lo)+.05)/(Math.min(f,lo)+.05),(Math.max(f,hi)+.05)/(Math.min(f,hi)+.05))}
 const motif=site.previewArt?.motif,alpha=motif==='tonal'?1-(1-.08)*(1-.05):motif==='grid'?1-(1-.07)**2:0
 const auto=hero?.contrastMode==='auto'||automaticPreviewHero(site)
 const rootMode=hero?.contrastMode
 const failures:ContrastFailure[]=[]
 for(const id of ['hero-kicker','hero-title','hero-subtitle','hero-cta']){
  if(!site.heroOrder.includes(id.replace('hero-','') as 'kicker'|'title'|'subtitle'|'cta'))continue
  const style=id==='hero-kicker'||id==='hero-subtitle'?inheritedPreviewHeroText(site,id):site.styles[id]
  const ownBg=style?.backgroundColor??(id==='hero-cta'?site.accent:undefined)
  const solid=ownBg??copy?.backgroundColor
  const bg=parse(solid??hero?.backgroundColor)
  if(!bg||unsupported(hero)||unsupported(copy)||unsupported(style)||(!solid&&site.mediaOverrides['hero-img']?.src)){
   failures.push({id,message:'Contrast cannot be qualified from the declared media or surface. Verify the rendered text before release.'});continue
  }
  const mode=style?.contrastMode??(id==='hero-cta'&&style?.backgroundColor&&style?.color?undefined:rootMode)
  const fg=parse(style?.color??copy?.color??hero?.color??'#ffffff')
  const derived=!style?.color&&(!copy?.color||copy.colorSource==='preview-role')||style?.colorSource==='preview-role'
  const a=solid?0:alpha
  const ratio=mode==='light'?worst([255,255,255],bg,a):mode==='dark'?worst([0,0,0],bg,a):((auto||mode==='auto')&&derived)?Math.max(worst([0,0,0],bg,a),worst([255,255,255],bg,a)):fg?worst(fg,bg,a):0
  if(ratio<4.5)failures.push({id,message:'The declared foreground cannot guarantee 4.5:1 on this surface. Keep the owner color or choose Auto; verify before release.'})
 }
 return failures
}
