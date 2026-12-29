/** Independent design dimensions, not fixed industry layouts.
 * A declared brief can steer any combination. Default choices are provisional. */
export type PreviewArt = {
 typeface:'editorial-serif'|'modern-sans';
 scale:'statement'|'balanced';
 alignment:'left'|'center';
 rhythm:'airy'|'compact';
 motif:'tonal'|'grid'|'plain';
 source:'explicit-style'|'provisional-direction';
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
 const photographic=/\b(?:photography|photographer|portfolio|gallery)\b/.test(p)
 return {
  typeface:editorial||(!technical&&!minimal&&photographic)?'editorial-serif':'modern-sans',
  scale:bold||(!technical&&!minimal&&photographic)?'statement':'balanced',
  alignment:centered&&!left?'center':'left',
  rhythm:airy||editorial||minimal||photographic?'airy':technical?'compact':'airy',
  motif:minimal?'plain':technical?'grid':'tonal',
  source:minimal||bold||editorial||airy||centered||left||/\b(?:technical|modern)\b/.test(p)?'explicit-style':'provisional-direction'
 }
}
export function validPreviewArt(a:unknown):a is PreviewArt{
 const x=a as PreviewArt|null
 return !!x&&Object.keys(x).sort().join(',')==='alignment,motif,rhythm,scale,source,typeface'&&['editorial-serif','modern-sans'].includes(x.typeface)&&['statement','balanced'].includes(x.scale)&&['left','center'].includes(x.alignment)&&['airy','compact'].includes(x.rhythm)&&['tonal','grid','plain'].includes(x.motif)&&['explicit-style','provisional-direction'].includes(x.source)
}
/** Inputs are enumerated primitives only; no generated arbitrary CSS, no network.
 * Inline element styles still take precedence for later owner edits. */
export function previewArtCss(raw:unknown,hasMedia:boolean){
 if(!validPreviewArt(raw))return ''
 const a=raw,serif=a.typeface==='editorial-serif',statement=a.scale==='statement',center=a.alignment==='center',airy=a.rhythm==='airy'
 const font=serif?'Georgia, "Times New Roman", serif':'Arial, Helvetica, sans-serif'
 const motif=hasMedia||a.motif==='plain'?'':a.motif==='grid'?
  'background-image:linear-gradient(to right,color-mix(in srgb,currentColor 7%,transparent) 1px,transparent 1px),linear-gradient(to bottom,color-mix(in srgb,currentColor 7%,transparent) 1px,transparent 1px);background-size:44px 44px;mask-image:radial-gradient(ellipse at 90% 30%,black,transparent 72%);':
  'background:radial-gradient(ellipse at 95% 14%,color-mix(in srgb,currentColor 8%,transparent),transparent 54%),radial-gradient(ellipse at 80% 85%,color-mix(in srgb,currentColor 5%,transparent),transparent 45%);'
 return `
 .hero{min-height:${airy?'clamp(460px,72vh,780px)':'clamp(410px,60vh,650px)'};padding-block:${airy?'clamp(64px,9vw,132px)':'clamp(42px,7vw,88px)'};overflow:hidden}
 .hero::before{content:'';position:absolute;inset:0;pointer-events:none;z-index:-1;${motif}}
 .hero-copy{align-items:${center?'center':'flex-start'};text-align:${center?'center':'left'};gap:0}
 .hero-copy h1{font-family:${font};font-weight:${serif?'400':'750'};font-size:${statement?'clamp(48px,8vw,118px)':'clamp(42px,6.1vw,88px)'};letter-spacing:${serif?'-.045em':'-.062em'};line-height:${serif?'1.02':'.96'};max-width:${statement?'15ch':'19ch'};margin:clamp(18px,3vw,35px) 0 clamp(18px,2.5vw,30px);text-wrap:balance}
 .hero-copy .kicker{font-weight:600;letter-spacing:.17em;font-size:10.5px}
 .hero-copy .intro{font-size:clamp(15px,1.45vw,19px);max-width:48ch;line-height:1.65}
 .hero-copy .cta{border-radius:999px;min-height:48px;padding:12px 22px;margin-top:32px}
 .section-head{margin-bottom:clamp(24px,4vw,52px)}
 main h2{font-family:${font};font-weight:${serif?'400':'700'};letter-spacing:${serif?'-.035em':'-.045em'};font-size:clamp(30px,4.2vw,64px);line-height:1.04}
 .os-preview-slot{border:1px solid color-mix(in srgb,currentColor 20%,transparent);border-radius:${a.motif==='grid'?'8px':'2px'};min-height:clamp(170px,24vw,320px);opacity:.85;background:color-mix(in srgb,currentColor 4%,transparent);font-size:12px;letter-spacing:.06em;text-transform:uppercase}
 main>section,main>[data-export-page]>section{padding-block:${airy?'clamp(64px,9vw,132px)':'clamp(38px,6vw,88px)'}}
 header .brand{font-weight:700;font-size:14px;letter-spacing:0}
 @media(max-width:680px){.hero{min-height:390px;padding-block:56px}.hero-copy h1{font-size:clamp(36px,10.5vw,64px);letter-spacing:-.04em}.hero-copy .cta{margin-top:24px}.os-preview-slot{min-height:150px}}
 `
}
