import {createLocalLogoConcepts, type LocalLogoMotif} from './localLogoStudio'
import {renderLogoShapesInner} from './logoStudio'
import type {Site} from './builderData'

/** Original, locally generated illustration primitives. Nothing in these
 * samples is an actual customer's photograph, product, employee or address.
 * The empty owner content records stay empty until the owner supplies them. */
const scenes=[
 {name:'Light and form',bg:'#d2bca5',shapes:'<rect x="42" y="20" width="220" height="400" fill="#b5a08b"/><path d="M70 302V145a82 82 0 0 1 164 0v157" fill="#f8e8d3"/><path d="M234 60 420 155v245H225z" fill="#675847" opacity=".72"/><rect x="0" y="306" width="420" height="94" fill="#8e7965"/><ellipse cx="164" cy="280" rx="60" ry="14" fill="#5e4b3a" opacity=".35"/><circle cx="164" cy="218" r="57" fill="#6d766d"/><path d="M119 190q32-35 72-13" stroke="#9ba69a" stroke-width="5" fill="none"/>'},
 {name:'Quiet geometry',bg:'#687b81',shapes:'<path d="M0 0h282l-94 400H0z" fill="#96acaf"/><path d="M112 400 220 118l200-92v374z" fill="#40504f"/><path d="M230 400V118L420 28v372z" fill="#bcc1b5"/><path d="M260 400V153l120-58v305z" fill="#3e4a47"/><path d="M275 400V186l90-44v258z" fill="#dee0cf"/><path d="M0 390 420 350v50H0z" fill="#2a3939" opacity=".55"/>'},
 {name:'Open horizon',bg:'#d9c9b5',shapes:'<circle cx="302" cy="108" r="66" fill="#f4eee1"/><path d="M0 228 81 151l112 83 108-69 119 84v151H0z" fill="#a89d82"/><path d="M0 277 117 221l83 42 91-50 129 64v123H0z" fill="#858c80"/><path d="M0 323q155-89 420-34v111H0z" fill="#465c58"/><path d="M0 352q220-44 420 8v40H0z" fill="#2f4340"/><path d="M30 290h132M265 321h85M150 352h61" stroke="#c9d1bc" stroke-width="2" opacity=".4"/>'},
 {name:'Tonal object',bg:'#b6a8a3',shapes:'<rect x="0" y="282" width="420" height="118" fill="#8f807b"/><ellipse cx="212" cy="302" rx="115" ry="19" fill="#4f4140" opacity=".28"/><path d="M158 76h102v82q64 34 64 94c0 46-39 77-112 77s-111-31-111-77q0-61 57-94z" fill="#e1d2c1"/><path d="M158 76v82q-57 33-57 94c0 37 25 68 64 68-29-39-27-86 1-129l21-33V76z" fill="#ac9b8b"/><ellipse cx="211" cy="77" rx="51" ry="12" fill="#7f7062"/><path d="M250 167q52 43 46 99" stroke="#f0e4d7" opacity=".66" stroke-width="8" fill="none"/>'},
 {name:'Film rhythm',bg:'#838779',shapes:'<path d="M0 0h130v400H0z" fill="#4f5b50"/><path d="M142 0h115v400H142z" fill="#a6b0a0"/><path d="M270 0h150v400H270z" fill="#c7c6b4"/><circle cx="67" cy="116" r="32" fill="#d6c8ac"/><circle cx="199" cy="247" r="47" fill="#546455"/><circle cx="340" cy="94" r="50" fill="#b28b67"/><path d="M0 314Q208 269 420 324v76H0z" fill="#33433d"/>'},
 {name:'Material study',bg:'#8d8985',shapes:'<path d="M0 0h420v400H0z" fill="#aaa49e"/><path d="M70-20 170-20 30 420H-70zM230-20h70L160 420H90zM380-20h80L320 420h-80z" fill="#6b625c"/><path d="M40 90h340v220H40z" fill="#ece3d8" opacity=".85"/><path d="M74 125h272v150H74z" fill="#797771"/><circle cx="210" cy="200" r="59" fill="#d6c6a8"/><path d="M210 141v118M151 200h118" stroke="#293a35" stroke-width="1" opacity=".52"/>'}
] as const
const shapes=(index:number)=>{
 const scene=scenes[index%scenes.length]
 return `<svg class="os-draft-image" viewBox="0 0 420 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="420" height="400" fill="${scene.bg}"/>${scene.shapes}</svg>`
}

export function renderLocalPreviewMark(site:Site):string{
 const kind=site.previewCopyKind
 const motif:LocalLogoMotif=kind==='photography'||kind==='gallery'||kind==='portfolio'?'aperture':kind==='architecture'?'diamond':kind==='products'||kind==='rentals'||kind==='listings'?'hexagon':kind==='bakery'?'wave':'ring'
 const style=site.previewArt?.scale==='statement'?'geometric':'minimal'
 const [mark]=createLocalLogoConcepts(motif,style,site.previewArt?.alignment==='center'?1:0)
 return `<svg data-preview-generated-logo="${motif}" width="30" height="30" viewBox="0 0 28 28" fill="none" aria-hidden="true" focusable="false">${renderLogoShapesInner(mark.shapes,'currentColor','currentColor')}</svg>`
}

export function renderDraftCollection(site:Site,compact:boolean,pageId?:string):string{
 const visual=pageId==='portfolio'?'mosaic':site.previewLayout?.horizontal?'horizontal':site.previewArt?.composition==='stacked'?'sequence':'mosaic'
 const photographic=['photography','gallery','portfolio','architecture'].includes(site.previewCopyKind??'')
 const count=compact?3:6
 return `<div class="os-draft-collection" data-preview-collection="illustrated-layout" data-preview-grid-mode="${visual}"${visual==='horizontal'?' tabindex="0" aria-label="Horizontal portfolio, scroll to explore"':''}>
  ${(pageId==='portfolio'?[...scenes].reverse():scenes).slice(0,count).map((scene,i)=>`<figure class="os-draft-frame" data-preview-frame="${i+1}">${shapes(pageId==='portfolio'?scenes.length-1-i:i)}<figcaption><span>${String(i+1).padStart(2,'0')}</span><span>${photographic?scene.name:'Layout study '+(i+1)}</span></figcaption></figure>`).join('')}
 </div><p class="os-draft-disclosure">${photographic?'Original illustrations of the portfolio layout — replace with your own photographs.':'Original illustrations of the collection layout — replace with your own images and details.'}</p>`
}

export function renderDraftAboutArtwork(site:Site):string{
 const photo=['photography','gallery','portfolio','architecture'].includes(site.previewCopyKind??'')
 return `<figure class="os-draft-about-art" data-preview-original-art="about-study">${shapes(photo?3:4)}<figcaption>Illustrated layout sample</figcaption></figure>`
}

export const DRAFT_DETAIL_CSS=`
 .os-draft-collection{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:clamp(14px,2.4vw,36px);width:100%;align-items:start}
 .os-draft-collection[data-preview-grid-mode=mosaic] .os-draft-frame{grid-column:span 2}
 .os-draft-collection[data-preview-grid-mode=mosaic] .os-draft-frame:nth-of-type(3n+1){grid-column:span 3}
 .os-draft-collection[data-preview-grid-mode=mosaic] .os-draft-frame:nth-of-type(3n+2){grid-column:span 3;margin-top:clamp(20px,5vw,72px)}
 .os-draft-collection[data-preview-grid-mode=mosaic] .os-draft-frame:nth-of-type(3n){grid-column:2/span 4}
 .os-draft-collection[data-preview-grid-mode=sequence] .os-draft-frame{grid-column:span 2}
 .os-draft-frame{min-width:0;margin:0;overflow:hidden}
 .os-draft-frame svg{width:100%;height:auto;aspect-ratio:1.2;display:block;transition:filter .35s ease}
 .os-draft-frame:nth-of-type(3n+2) svg{aspect-ratio:.96}
 .os-draft-frame:hover svg{filter:brightness(1.06)}
 .os-draft-frame figcaption{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-block:11px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;border-bottom:1px solid color-mix(in srgb,currentColor 22%,transparent)}
 .os-draft-disclosure{font-size:12px;line-height:1.5;max-width:none!important;opacity:.88;margin-top:22px!important}
 .os-draft-about-layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.72fr);gap:clamp(24px,6vw,96px);align-items:center}
 .os-draft-about-layout>div{min-width:0}
 .os-draft-about-art{min-width:0;margin:0}
 .os-draft-about-art svg{width:100%;height:auto;display:block;aspect-ratio:1.16}
 .os-draft-about-art figcaption{font-size:11px;padding:12px 0;letter-spacing:.08em;text-transform:uppercase}
 .os-draft-inquiry{max-width:var(--brand-content-max,1100px);display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:clamp(28px,6vw,96px);align-items:start;border-top:1px solid color-mix(in srgb,currentColor 28%,transparent);padding-top:clamp(30px,5vw,64px)}
 .os-draft-inquiry h2{max-width:14ch}
 .os-draft-inquiry-card{border-left:1px solid color-mix(in srgb,currentColor 25%,transparent);padding-left:clamp(18px,4vw,44px);display:flex;flex-direction:column;align-items:flex-start;min-width:0}
 .os-draft-inquiry-card .section-label{margin-bottom:0}
 .os-draft-inquiry-card .all{margin-top:14px}
 [data-preview-generated-logo]{flex:0 0 auto;display:inline-block;vertical-align:middle}
 .footer-inner strong[data-el=footer-brand]{display:inline-flex;align-items:center;gap:9px}
 @media(max-width:760px){.os-draft-collection,.os-draft-about-layout,.os-draft-inquiry{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.os-draft-collection[data-preview-grid-mode] .os-draft-frame{grid-column:auto;margin-top:0}.os-draft-collection[data-preview-grid-mode] .os-draft-frame:nth-of-type(3n){grid-column:1/-1}.os-draft-about-layout,.os-draft-inquiry{grid-template-columns:minmax(0,1fr)}.os-draft-inquiry-card{border-left:0;border-top:1px solid color-mix(in srgb,currentColor 28%,transparent);padding-left:0;padding-top:22px}}
 @media(max-width:440px){.os-draft-collection{grid-template-columns:minmax(0,1fr)}.os-draft-collection[data-preview-grid-mode] .os-draft-frame{grid-column:1/-1}.os-draft-frame svg,.os-draft-frame:nth-of-type(3n+2) svg{aspect-ratio:1.22}}
 .os-draft-collection[data-preview-grid-mode=horizontal]{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:0;align-items:start;padding-bottom:16px;overscroll-behavior-inline:contain}
 .os-draft-collection[data-preview-grid-mode=horizontal] .os-draft-frame{flex:0 0 clamp(240px,44vw,550px);scroll-snap-align:start;margin:0}
 .os-draft-collection[data-preview-grid-mode=horizontal] .os-draft-frame svg{aspect-ratio:1.24}
 .hero[data-preview-cinematic=true]{position:relative;display:flex;min-height:clamp(500px,80vh,860px);isolation:isolate;color:#fff!important;background:#172b27!important}
 .hero[data-preview-cinematic=true] .os-purpose-art{position:absolute;inset:0;width:100%;height:100%;max-width:none;z-index:-2;object-fit:cover;opacity:.35}
 .hero[data-preview-cinematic=true]::after{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(90deg,#111d1be8,#111d1b73 55%,#111d1b33);pointer-events:none}
 .hero[data-preview-cinematic=true] .hero-copy{position:relative;max-width:min(100%,850px);align-items:flex-start;text-align:left;color:#fff}
 .hero[data-preview-cinematic=true] .hero-copy h1,.hero[data-preview-cinematic=true] .hero-copy .intro,.hero[data-preview-cinematic=true] .hero-copy .kicker{color:#fff!important}
 @media(prefers-reduced-motion:reduce){.os-draft-frame svg{transition:none}}
`
