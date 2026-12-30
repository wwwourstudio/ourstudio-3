/** Independent design dimensions, not fixed industry layouts.
 * A declared brief can steer any combination. Default choices are provisional. */
export type PreviewArt = {
 typeface:'editorial-serif'|'modern-sans';
 scale:'statement'|'balanced';
 alignment:'left'|'center';
 rhythm:'airy'|'compact';
 motif:'tonal'|'grid'|'plain';
 source:'explicit-style'|'provisional-direction'
 graphic?:'health'|'gallery'|'catalog'|'workspace'|'services'|'abstract'
 composition?:'split'|'stacked';
}
export function derivePreviewArt(prompt:string):PreviewArt{
 const p=prompt.replace(/"[^"]*"/g,'').toLowerCase()
 const minimal=/\b(?:minimal|minimalist|quiet|clean)\b/.test(p)
 const bold=/\b(?:bold|dramatic|expressive|oversized|brutalist)\b/.test(p)
 const editorial=/\b(?:editorial|luxury|elegant|serif|magazine)\b/.test(p)
 const technical=/\b(?:technical|modern|dashboard|web app|app|application|portal)\b/.test(p)
 const airy=/\b(?:airy|spacious|whitespace|white space|generous margins)\b/.test(p)
 const centered=/\b(?:centered|centred|center aligned)\b/.test(p)
 const left=/\b(?:left aligned|left-aligned|asymmetric|asymmetrical)\b/.test(p)
 const graphic:NonNullable<PreviewArt['graphic']>=/\b(?:doctor|clinic|medical|healthcare|dentist|dental|physician|hospital)\b/.test(p)?'health':/\b(?:photography|photographer|portfolio|gallery)\b/.test(p)?'gallery':/\b(?:product|products|catalog|store|shop|rental|rentals|listings)\b/.test(p)?'catalog':/\b(?:dashboard|web app|application|portal|app)\b/.test(p)?'workspace':/\bservices?\b/.test(p)?'services':'abstract'
 const photographic=/\b(?:photography|photographer|portfolio|gallery)\b/.test(p)
 return {
  typeface:editorial||(!technical&&!minimal&&photographic)?'editorial-serif':'modern-sans',
  scale:bold||(!technical&&!minimal&&photographic)?'statement':'balanced',
  alignment:centered&&!left?'center':'left',
  rhythm:airy||editorial||minimal||photographic?'airy':technical?'compact':'airy',
  motif:minimal?'plain':technical?'grid':'tonal',
  source:minimal||bold||editorial||airy||centered||left||/\b(?:technical|modern)\b/.test(p)?'explicit-style':'provisional-direction',
  graphic,composition:centered&&!left?'stacked':'split'
 }
}
export function validPreviewArt(a:unknown):a is PreviewArt{
 const x=a as PreviewArt|null
 return !!x&&['alignment,motif,rhythm,scale,source,typeface','alignment,composition,graphic,motif,rhythm,scale,source,typeface'].includes(Object.keys(x).sort().join(','))&&(x.graphic===undefined||(['health','gallery','catalog','workspace','services','abstract'].includes(x.graphic)&&['split','stacked'].includes(x.composition??'')))&&['editorial-serif','modern-sans'].includes(x.typeface)&&['statement','balanced'].includes(x.scale)&&['left','center'].includes(x.alignment)&&['airy','compact'].includes(x.rhythm)&&['tonal','grid','plain'].includes(x.motif)&&['explicit-style','provisional-direction'].includes(x.source)
}
/** Two compositions preserve all explicit factual and design-role inputs.
 * The second variation changes structure, not an owner's chosen colors/words. */
export function alternatePreviewArt(a:PreviewArt):PreviewArt {
 return {...a,composition:a.composition==='split'?'stacked':'split'}
}
/** Original vector linework, not a photograph, a business logo, a live chart,
 * or externally fetched media. Fixed semantic shapes do not contain facts. */
export function renderPreviewArtwork(raw:unknown):string{
 if(!validPreviewArt(raw)||!raw.graphic||!raw.composition)return ''
 const shapes:Record<NonNullable<PreviewArt['graphic']>,string>={
  health:'<circle cx="240" cy="180" r="120"/><path d="M240 104v152M164 180h152" stroke-width="20" stroke-linecap="round"/><path d="M50 300h90l25-32 25 52 30-80 26 60h54l24-26 28 26h78" stroke-width="5" stroke-linejoin="round"/>',
  gallery:'<g stroke="none"><rect x="24" y="18" width="310" height="314" fill="#bba48f"/><path d="M52 296V120a112 112 0 0 1 224 0v176z" fill="#f2e1c8"/><path d="M276 18h58v314H199l77-173z" fill="#827260"/><rect x="24" y="276" width="310" height="56" fill="#95816d"/><ellipse cx="154" cy="268" rx="67" ry="14" fill="#5f5144" opacity=".32"/><circle cx="154" cy="199" r="68" fill="#68796e"/><path d="M102 158q36-35 76-15" fill="none" stroke="#94a496" stroke-width="6"/><rect x="267" y="122" width="188" height="236" fill="#e7dfcf" stroke="#f2eee7" stroke-width="6"/><path d="M270 245 455 144v211H270z" fill="#365450"/><path d="M300 358V258l127-69v169z" fill="#829a91"/><path d="M327 358V278l73-40v120z" fill="#cbdcc9"/><circle cx="367" cy="183" r="23" fill="#f5e9ce"/></g>',
  catalog:'<path d="M80 125l80-45 80 45v95l-80 45-80-45zM240 165l80-45 80 45v95l-80 45-80-45z"/><path d="M80 125l80 45 80-45M160 170v95M240 165l80 45 80-45M320 210v95"/>',
  workspace:'<rect x="48" y="62" width="384" height="252" rx="24"/><path d="M48 116h384M145 116v198M175 148h218M175 182h95M175 214h155" stroke-width="5"/><circle cx="90" cy="90" r="8" fill="currentColor"/><circle cx="115" cy="90" r="8"/><path d="M175 274h60l30-18 36 18 34-42 33 42h25"/>',
  services:'<circle cx="240" cy="184" r="78"/><circle cx="112" cy="110" r="38"/><circle cx="368" cy="110" r="38"/><circle cx="240" cy="318" r="38"/><path d="M147 132l26 15M333 132l-26 15M240 262v18" stroke-width="7" stroke-linecap="round"/>',
  abstract:'<circle cx="240" cy="180" r="126"/><ellipse cx="240" cy="180" rx="175" ry="78" transform="rotate(-32 240 180)"/><ellipse cx="240" cy="180" rx="175" ry="78" transform="rotate(32 240 180)"/><circle cx="240" cy="180" r="40" fill="currentColor" fill-opacity=".16"/>'
 }
 return `<svg class="os-purpose-art" data-original-art="${raw.graphic}" data-art-composition="${raw.composition}" viewBox="0 0 480 380" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="3" opacity="${raw.graphic==='gallery'?'1':'.65'}">${shapes[raw.graphic]}</g></svg>`
}
/** Inputs are enumerated primitives only; no generated arbitrary CSS, no network.
 * Inline element styles still take precedence for later owner edits. */
export function previewArtCss(raw:unknown,hasMedia:boolean,typography?:{family?:string;weight?:string;scale?:number}){
 if(!validPreviewArt(raw))return ''
 const a=raw,serif=a.typeface==='editorial-serif',statement=a.scale==='statement',center=a.alignment==='center',airy=a.rhythm==='airy'
 const font=typography?.family??(serif?'Georgia, "Times New Roman", serif':'Arial, Helvetica, sans-serif')
 const scale=typeof typography?.scale==='number'&&Number.isFinite(typography.scale)&&typography.scale>=.65&&typography.scale<=1.75?typography.scale:1
 const h=(min:number,vw:number,max:number)=>'clamp('+Math.round(min*scale)+'px,'+(vw*scale).toFixed(2)+'vw,'+Math.round(max*scale)+'px)'
 const weight=(fallback:string)=>typography?.weight??fallback
 const motif=hasMedia||a.motif==='plain'?'':a.motif==='grid'?
  'background-image:linear-gradient(to right,color-mix(in srgb,currentColor 7%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,currentColor 7%,transparent) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(ellipse at 90% 30%,black,transparent 72%);':
  'background:radial-gradient(ellipse at 95% 14%,color-mix(in srgb,currentColor 8%,transparent),transparent 54%),radial-gradient(ellipse at 80% 85%,color-mix(in srgb,currentColor 5%,transparent),transparent 45%);'
 return `
 .hero{min-height:${airy?'clamp(460px,72vh,780px)':'clamp(410px,60vh,650px)'};padding-block:${airy?'clamp(64px,9vw,132px)':'clamp(42px,7vw,88px)'};overflow:hidden}
 .hero::before{content:'';position:absolute;inset:0;pointer-events:none;z-index:-1;${motif}}
 .hero:has(.os-purpose-art){display:grid;grid-template-columns:${a.composition==='stacked'?'minmax(0,1fr)':'minmax(0,1fr) minmax(0,.78fr)'};gap:clamp(16px,4vw,56px);align-items:center}
 .hero:has(.os-purpose-art) .hero-copy{grid-column:1;grid-row:${a.composition==='stacked'?'2':'1'};min-width:0}
 .os-purpose-art{display:block;width:100%;max-width:${a.composition==='stacked'?'min(420px,85%)':'min(520px,100%)'};height:auto;grid-column:${a.composition==='stacked'?'1':'2'};grid-row:1;justify-self:center;pointer-events:none}
 .hero-copy{align-items:${center?'center':'flex-start'};text-align:${center?'center':'left'};gap:0}
 .hero-copy h1{font-family:${font};font-weight:${weight(serif?'400':'750')};font-size:${statement?h(48,8,118):h(42,6.1,88)};letter-spacing:${serif?'-.045em':'-.062em'};line-height:${serif?'1.02':'.96'};max-width:${statement?'15ch':'19ch'};margin:clamp(18px,3vw,35px) 0 clamp(18px,2.5vw,30px);text-wrap:balance}
 .hero-copy .kicker{font-weight:600;letter-spacing:.17em;font-size:10.5px}
 .hero-copy .intro{font-size:clamp(15px,1.45vw,19px);max-width:48ch;line-height:1.65}
 .hero-copy .cta{border-radius:999px;min-height:48px;padding:12px 22px;margin-top:32px}
 .section-head{margin-bottom:clamp(24px,4vw,52px)}
 main h2{font-family:${font};font-weight:${serif?'400':'700'};letter-spacing:${serif?'-.035em':'-.045em'};font-size:clamp(30px,4.2vw,64px);line-height:1.04}
 .os-preview-slot{border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:${a.motif==='grid'?'8px':'2px'};min-height:clamp(170px,24vw,320px);opacity:.85;background:color-mix(in srgb,currentColor 4%,transparent);font-size:12px;letter-spacing:.06em;text-transform:uppercase}
 main>section,main>[data-export-page]>section{padding-block:${airy?'clamp(64px,9vw,132px)':'clamp(38px,6vw,88px)'}}
 header .brand{font-weight:700;font-size:14px;letter-spacing:0}
 @media(max-width:760px){.hero:has(.os-purpose-art){grid-template-columns:minmax(0,1fr)}.os-purpose-art{grid-row:${a.composition==='stacked'?'1':'2'};grid-column:1;max-width:min(360px,95%)}}
 @media(max-width:680px){.hero{min-height:390px;padding-block:56px}.hero-copy h1{font-size:${h(36,10.5,64)};letter-spacing:-.04em}.hero-copy .cta{margin-top:24px}.os-preview-slot{min-height:150px}}
 `
}
