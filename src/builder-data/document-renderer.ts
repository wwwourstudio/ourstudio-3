import {NEO_TECHNIQUE_CSS} from '../neoTechnique'
import {DRAFT_DETAIL_CSS} from '../initialPreviewDetails'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import {LOCAL_PEEL_CSS,LOCAL_PEEL_SCRIPT} from '../localPeelPreview'
import {LOCAL_MOTION_CSS,LOCAL_MOTION_SCRIPT} from '../localMotionPreview'
import {CONTEXT_CONTRAST_CSS,CONTEXT_CONTRAST_SCRIPT} from '../contextContrast'
import {previewArtCss} from '../initialPreviewArt'
import {renderFooterSocialLinks} from '../footerSocial'
import {hiddenElementCss} from '../elementVisibility'
import {RESPONSIVE_SITE_CSS} from '../responsiveCss'
import {BRAND_LAYOUT,getBrandingPreviewCss} from '../branding'
import {getModulesPreviewCss} from '../site-modules/preview-styles'
import {MODULES_PREVIEW_SCRIPT} from '../site-modules/preview-script'
import {MOTION_CSS,MOTION_SCRIPT} from '../motionRuntime'
import {GENIE_SCROLL_CSS,GENIE_SCROLL_SCRIPT} from '../genieScrollEffect'
import {SCROLL_VIDEO_SCRIPT} from '../scrollVideoEffect'
import {usesOwnerContent} from './site-model'
import {escapeHtml} from './render-style'
import {pixelWaveScript} from './pixel-wave-script'
import {editScript} from './edit-script'
import {prepareDocumentContext,type DocumentRenderOptions} from './document-context'
import type {Site} from './site-types'

export function documentFor(rawSite:Site,images:string[],options?:DocumentRenderOptions) {
  const {site, pages, activePage, txt, logoFontImport, elementFontImports, localPreview, ctaTextColor, cascadeRules, hasModules, contextual, baseTransitionCss, spotlightCss, includeMotion, visualArt, artTypography, localMotion, localPeel, hasSpotlight, styleAttr, renderedBody, linkAttrs, headerBrandInner, navLinksHtml, mainContentHtml, footerBrandInner, mobileNavScript, navScript, scrollRestoreScript, spotlightScript}=prepareDocumentContext(rawSite,images,options)
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(txt('brand', 'Northline'))} — ${escapeHtml(activePage.name)}</title><style>
  ${usesOwnerContent(site) ? '' : "@import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');"}
  ${logoFontImport}
  ${elementFontImports}
  *{box-sizing:border-box}
  html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
  body{margin:0;color:#1d221c;background:#f3f3eb;font:${BRAND_LAYOUT.bodySize}/${BRAND_LAYOUT.bodyLineHeight} Manrope,Arial,sans-serif;overflow-x:hidden}
  a{color:inherit;text-decoration:none}
  a:focus-visible,summary:focus-visible,button:focus-visible{outline:2px solid currentColor;outline-offset:3px}
  h1,h2,h3,p,blockquote{margin:0}
  svg{vertical-align:middle;flex-shrink:0}
  span[data-os-sized],strong[data-os-sized],em[data-os-sized]{display:inline-block}
  header{position:relative;z-index:50;min-height:${BRAND_LAYOUT.headerHeight};background:#111512;color:#f6f7f2;padding:0 ${BRAND_LAYOUT.pageGutter};border-bottom:1px solid rgba(255,255,255,.08)}
  .header-inner{max-width:${BRAND_LAYOUT.contentMax};margin:0 auto;min-height:${BRAND_LAYOUT.headerHeight};display:flex;align-items:center;justify-content:space-between;gap:24px}
  header a,nav a{min-height:40px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
  .brand{font-size:15px;font-weight:800;letter-spacing:.12em;gap:10px;flex-shrink:0}
  nav{display:flex;align-items:center;gap:clamp(16px,2.6vw,32px);font-size:14px;font-weight:500;color:rgba(246,247,242,.72)}
  nav a{transition:color 180ms ease}
  nav a:hover{color:#fff}
  nav a.active-nav{color:#fff;font-weight:600;text-decoration:underline;text-underline-offset:8px;text-decoration-thickness:1.5px}
  .header-cta{border:1px solid color-mix(in srgb,currentColor 28%,transparent);border-radius:8px;padding:${BRAND_LAYOUT.headerCtaPadding};height:${BRAND_LAYOUT.headerCtaHeight};font-size:13px;font-weight:700;flex-shrink:0;transition:background-color 180ms ease,color 180ms ease,border-color 180ms ease,transform 180ms ease}
  .mobile-nav-toggle{display:none;border:1px solid color-mix(in srgb,currentColor 28%,transparent);background:transparent;color:inherit;border-radius:8px;min-width:44px;min-height:44px;align-items:center;justify-content:center;flex-shrink:0;cursor:pointer}
  .header-cta:hover{background:color-mix(in srgb,currentColor 10%,transparent);border-color:color-mix(in srgb,currentColor 55%,transparent)}
  .hero{min-height:${site.compact ? 'clamp(340px,46vh,460px)' : 'clamp(440px,64vh,620px)'};position:relative;isolation:isolate;display:flex;align-items:flex-end;color:#fff;padding:clamp(48px,7vw,88px) ${BRAND_LAYOUT.pageGutter};background:#16201c}
  .hero-media,.hero:after{z-index:-1;position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 55%}
  .hero:after{content:"";pointer-events:none;background:linear-gradient(90deg,rgba(8,14,11,.84),rgba(8,14,11,.46) 55%,rgba(8,14,11,.14)),linear-gradient(0deg,rgba(8,14,11,.62),transparent 62%)}
  ${usesOwnerContent(site) && !site.mediaOverrides['hero-img'] ? '.hero:after{display:none}.hero{align-items:center}.hero-copy h1{max-width:24ch}.footer-inner{flex-wrap:wrap}.footer-inner [data-el=footer-tagline]{overflow-wrap:anywhere}.header-inner>.brand{white-space:normal;overflow-wrap:anywhere}' : ''}
  ${localPreview ? '.os-preview-slot{min-height:180px;display:grid;place-items:center;text-align:center;padding:16px;border:1px dashed currentColor;border-radius:10px;opacity:.66}.hero-copy,.header-inner{min-width:0}.header-inner .brand{letter-spacing:0;flex-shrink:1}.section-label{color:inherit}.all{color:inherit}' : ''}
  .hero-copy{position:relative;z-index:1;width:100%;max-width:${BRAND_LAYOUT.contentMax};margin:0 auto;display:flex;flex-direction:column;align-items:flex-start}
  .kicker{text-transform:uppercase;font-size:11.5px;font-weight:700;letter-spacing:.14em;color:${site.accent};display:inline-flex;align-items:center;gap:10px}
  .kicker:before{content:"";width:20px;height:1px;background:currentColor;opacity:.85}
  h1{font-size:${BRAND_LAYOUT.h1Base};line-height:1.04;letter-spacing:-.035em;font-weight:800;max-width:16ch;margin:16px 0 18px;white-space:pre-line;overflow-wrap:anywhere;text-wrap:balance}
  .intro{max-width:48ch;color:rgba(245,247,241,.9);line-height:1.65;font-size:clamp(15px,1.25vw,17px)}
  .cta{min-height:${BRAND_LAYOUT.ctaMinHeight};display:inline-flex;align-items:center;gap:14px;margin-top:26px;padding:${BRAND_LAYOUT.ctaPadding};background:${site.accent};color:${ctaTextColor};border-radius:8px;font-size:14px;font-weight:700;transition:transform 180ms cubic-bezier(.16,1,.3,1),filter 180ms ease}
  .cta:hover{transform:translateY(-1px);filter:brightness(1.04)}
  .arrow{font-size:16px;line-height:1}
  main > section,main > [data-export-page] > section{padding:${BRAND_LAYOUT.sectionPadding} ${BRAND_LAYOUT.pageGutter};border-radius:0}
  main > section:not([data-inset]),main > .hero:not([data-inset]),header:not([data-inset]),footer:not([data-inset]){border-radius:0!important}
  main > section > *,main > [data-export-page] > section > *{max-width:${BRAND_LAYOUT.contentMax};margin-left:auto;margin-right:auto}
  .section-label{font-size:11.5px;font-weight:700;letter-spacing:.13em;text-transform:uppercase;color:color-mix(in srgb,currentColor 62%,transparent);margin-bottom:10px}
  .section-head{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:clamp(24px,3.2vw,36px);flex-wrap:wrap}
  h2{font-size:${BRAND_LAYOUT.h2Base};letter-spacing:-.025em;line-height:1.12;font-weight:700;text-wrap:balance}
  .sub{color:color-mix(in srgb,currentColor 72%,transparent);margin-top:12px;max-width:58ch;line-height:1.65;font-size:15.5px}
  section p{line-height:1.68;margin-top:14px;max-width:60ch;font-size:15.5px;color:color-mix(in srgb,currentColor 80%,transparent)}
  .about-inner{max-width:740px}
  .about-inner h2{font-size:clamp(30px,4vw,48px);line-height:1.1}
  .about-inner p{font-size:clamp(16px,1.35vw,18px);line-height:1.72;margin-top:18px;max-width:60ch}
  section[style*="text-align:center"],section[style*="text-align: center"],
  main[style*="text-align:center"],main[style*="text-align: center"],
  body[style*="text-align:center"],body[style*="text-align: center"],
  div[style*="text-align:center"],div[style*="text-align: center"],
  .hero[style*="text-align:center"],.hero[style*="text-align: center"],
  .hero-copy[style*="text-align:center"],.hero-copy[style*="text-align: center"]{text-align:center}
  section[style*="text-align:center"] .hero-copy,section[style*="text-align: center"] .hero-copy,
  main[style*="text-align:center"] .hero-copy,main[style*="text-align: center"] .hero-copy,
  body[style*="text-align:center"] .hero-copy,body[style*="text-align: center"] .hero-copy,
  .hero[style*="text-align:center"] .hero-copy,.hero[style*="text-align: center"] .hero-copy,
  .hero-copy[style*="text-align:center"],.hero-copy[style*="text-align: center"]{align-items:center!important;text-align:center!important}
  section[style*="text-align:center"] .kicker,section[style*="text-align: center"] .kicker,
  main[style*="text-align:center"] .kicker,main[style*="text-align: center"] .kicker,
  body[style*="text-align:center"] .kicker,body[style*="text-align: center"] .kicker,
  div[style*="text-align:center"] .kicker,div[style*="text-align: center"] .kicker,
  .hero[style*="text-align:center"] .kicker,.hero[style*="text-align: center"] .kicker{justify-content:center;margin-left:auto;margin-right:auto}
  section[style*="text-align:center"] h1,section[style*="text-align: center"] h1,
  section[style*="text-align:center"] h2,section[style*="text-align: center"] h2,
  section[style*="text-align:center"] h3,section[style*="text-align: center"] h3,
  section[style*="text-align:center"] p,section[style*="text-align: center"] p,
  section[style*="text-align:center"] .intro,section[style*="text-align: center"] .intro,
  section[style*="text-align:center"] .sub,section[style*="text-align: center"] .sub,
  section[style*="text-align:center"] .about-inner,section[style*="text-align: center"] .about-inner,
  section[style*="text-align:center"] .cta,section[style*="text-align: center"] .cta,
  section[style*="text-align:center"] .all,section[style*="text-align: center"] .all,
  div[style*="text-align:center"] > h1,div[style*="text-align: center"] > h1,
  div[style*="text-align:center"] > h2,div[style*="text-align: center"] > h2,
  div[style*="text-align:center"] > h3,div[style*="text-align: center"] > h3,
  div[style*="text-align:center"] > p,div[style*="text-align: center"] > p,
  div[style*="text-align:center"] > .intro,div[style*="text-align: center"] > .intro,
  div[style*="text-align:center"] > .sub,div[style*="text-align: center"] > .sub,
  div[style*="text-align:center"] > .cta,div[style*="text-align: center"] > .cta,
  div[style*="text-align:center"] > .all,div[style*="text-align: center"] > .all,
  main[style*="text-align:center"] h1,main[style*="text-align: center"] h1,
  main[style*="text-align:center"] h2,main[style*="text-align: center"] h2,
  main[style*="text-align:center"] p,main[style*="text-align: center"] p,
  main[style*="text-align:center"] .intro,main[style*="text-align: center"] .intro,
  main[style*="text-align:center"] .sub,main[style*="text-align: center"] .sub,
  main[style*="text-align:center"] .cta,main[style*="text-align: center"] .cta,
  body[style*="text-align:center"] h1,body[style*="text-align: center"] h1,
  body[style*="text-align:center"] h2,body[style*="text-align: center"] h2,
  body[style*="text-align:center"] p,body[style*="text-align: center"] p,
  body[style*="text-align:center"] .intro,body[style*="text-align: center"] .intro,
  body[style*="text-align:center"] .sub,body[style*="text-align: center"] .sub,
  body[style*="text-align:center"] .cta,body[style*="text-align: center"] .cta{margin-left:auto;margin-right:auto}
  section[style*="text-align:center"] .section-head,section[style*="text-align: center"] .section-head,
  main[style*="text-align:center"] .section-head,main[style*="text-align: center"] .section-head,
  body[style*="text-align:center"] .section-head,body[style*="text-align: center"] .section-head{flex-direction:column;align-items:center;justify-content:center;text-align:center}
  section[style*="text-align:center"] .card-copy,section[style*="text-align: center"] .card-copy,
  div[style*="text-align:center"] .card-copy,div[style*="text-align: center"] .card-copy{align-items:center;text-align:center}
  section[style*="text-align:center"] .card-meta,section[style*="text-align: center"] .card-meta,
  div[style*="text-align:center"] .card-meta,div[style*="text-align: center"] .card-meta{justify-content:center}
  section[style*="text-align:center"] .plan-card,section[style*="text-align: center"] .plan-card,
  div[style*="text-align:center"] .plan-card,div[style*="text-align: center"] .plan-card{align-items:center;text-align:center}
  section[style*="text-align:center"] .plan-top,section[style*="text-align: center"] .plan-top,
  section[style*="text-align:center"] .plan-price,section[style*="text-align: center"] .plan-price,
  section[style*="text-align:center"] .plan-list li,section[style*="text-align: center"] .plan-list li,
  div[style*="text-align:center"] .plan-top,div[style*="text-align: center"] .plan-top,
  div[style*="text-align:center"] .plan-price,div[style*="text-align: center"] .plan-price,
  div[style*="text-align:center"] .plan-list li,div[style*="text-align: center"] .plan-list li{justify-content:center}
  section[style*="text-align:center"] .plan-cta,section[style*="text-align: center"] .plan-cta,
  div[style*="text-align:center"] .plan-cta,div[style*="text-align: center"] .plan-cta{align-self:center}
  section[style*="text-align:center"] .quote-card,section[style*="text-align: center"] .quote-card,
  section[style*="text-align:center"] .quote-card footer,section[style*="text-align: center"] .quote-card footer,
  div[style*="text-align:center"] .quote-card,div[style*="text-align: center"] .quote-card,
  div[style*="text-align:center"] .quote-card footer,div[style*="text-align: center"] .quote-card footer{align-items:center;text-align:center}
  header[style*="text-align:center"] .header-inner,header[style*="text-align: center"] .header-inner,
  footer[style*="text-align:center"] .footer-inner,footer[style*="text-align: center"] .footer-inner{flex-direction:column;justify-content:center;text-align:center;padding:12px 0}
  .all{display:inline-flex;align-items:center;gap:8px;min-height:40px;font-size:14px;font-weight:700;white-space:nowrap;border-bottom:1px solid color-mix(in srgb,currentColor 28%,transparent);transition:border-color 180ms ease}
  .all:hover{border-color:currentColor}
  .cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${BRAND_LAYOUT.cardGap};align-items:stretch}
  .cards details{min-width:0;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent);transition:border-color 180ms ease,transform 200ms cubic-bezier(.16,1,.3,1)}
  .cards details:hover{border-color:color-mix(in srgb,currentColor 24%,transparent);transform:translateY(-2px)}
  details img,details video{width:100%;aspect-ratio:1.55;object-fit:cover;display:block;background:#2b3a32;color:#fff}
  summary{cursor:pointer;list-style:none}
  summary::-webkit-details-marker{display:none}
  .card-copy{padding:18px;display:flex;flex-direction:column;gap:5px}
  .card-copy small{font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:color-mix(in srgb,currentColor 60%,transparent)}
  .card-copy strong{display:block;font-size:18px;font-weight:700;letter-spacing:-.015em;line-height:1.25}
  .card-meta{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:6px;font-size:13px;color:color-mix(in srgb,currentColor 72%,transparent);font-variant-numeric:tabular-nums}
  .toggle-icon{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;flex-shrink:0;font-size:19px;font-weight:400;line-height:1;color:color-mix(in srgb,currentColor 72%,transparent);transition:transform 200ms cubic-bezier(.16,1,.3,1),color 180ms ease}
  details[open] > summary .toggle-icon{transform:rotate(45deg);color:currentColor}
  .details{padding:0 18px 20px;margin-top:0;line-height:1.65;font-size:14px;color:color-mix(in srgb,currentColor 78%,transparent);max-width:none}
  .plans{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${BRAND_LAYOUT.cardGap};align-items:stretch}
  .plan-card{display:flex;flex-direction:column;gap:14px;border-radius:14px;padding:28px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent)}
  .plan-card.plan-featured{background:#121713;color:#f5f7f0;border-color:#121713}
  .plan-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
  .plan-top strong{font-size:16px;font-weight:700;letter-spacing:-.01em}
  .plan-badge{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${site.accent}}
  .plan-price{display:flex;align-items:baseline;gap:8px;font-variant-numeric:tabular-nums;padding-top:4px}
  .plan-price span{font-size:38px;font-weight:800;letter-spacing:-.03em;line-height:1}
  .plan-price small{font-size:13px;color:color-mix(in srgb,currentColor 62%,transparent)}
  .plan-desc{font-size:14px;line-height:1.6;color:color-mix(in srgb,currentColor 74%,transparent);margin-top:0}
  .plan-list{list-style:none;padding:14px 0 0;margin:2px 0 8px;border-top:1px solid color-mix(in srgb,currentColor 11%,transparent);display:flex;flex-direction:column;gap:10px;font-size:13.5px}
  .plan-list li{display:flex;align-items:center;gap:10px;color:color-mix(in srgb,currentColor 85%,transparent)}
  .plan-list .dot{width:5px;height:5px;border-radius:50%;background:currentColor;opacity:.45;flex-shrink:0}
  .plan-cta{margin-top:auto;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border-radius:8px;font-size:14px;font-weight:700;background:#121713;color:#f5f7f0;padding:0 18px;transition:transform 180ms ease,filter 180ms ease}
  .plan-cta:hover{transform:translateY(-1px);filter:brightness(1.06)}
  .plan-featured .plan-cta{background:${site.accent};color:${ctaTextColor}}
  .quotes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:${BRAND_LAYOUT.cardGap};align-items:stretch}
  .quote-card{display:flex;flex-direction:column;justify-content:space-between;gap:24px;border-radius:14px;padding:28px;background:color-mix(in srgb,currentColor 5%,transparent);border:1px solid color-mix(in srgb,currentColor 11%,transparent)}
  .quote-card p{font-size:15px;line-height:1.68;margin-top:0;color:color-mix(in srgb,currentColor 88%,transparent)}
  .quote-card footer{background:transparent;border-top:1px solid color-mix(in srgb,currentColor 11%,transparent);padding:14px 0 0;color:color-mix(in srgb,currentColor 68%,transparent);display:flex;flex-direction:column;align-items:flex-start;gap:2px;font-size:12.5px}
  .quote-card footer strong{color:currentColor;font-size:13.5px;font-weight:700}
  .faq-layout{display:grid;grid-template-columns:minmax(0,0.85fr) minmax(0,1.15fr);gap:clamp(28px,5vw,72px);align-items:start}
  .faq-head{position:sticky;top:24px}
  .faq-list{display:flex;flex-direction:column;width:100%;border-top:1px solid color-mix(in srgb,currentColor 15%,transparent)}
  .faq-item{background:transparent;border-radius:0;border-bottom:1px solid color-mix(in srgb,currentColor 15%,transparent)}
  .faq-item summary{display:flex;align-items:center;justify-content:space-between;gap:20px;padding:20px 0;font-weight:600;font-size:16px;line-height:1.4;transition:color 180ms ease}
  .faq-item summary:hover .toggle-icon{color:currentColor}
  .faq-item .details{padding:0 0 22px;margin-top:0;font-size:14.5px;line-height:1.68;color:color-mix(in srgb,currentColor 72%,transparent);max-width:62ch}
  section[style*="text-align:center"] .faq-layout,section[style*="text-align: center"] .faq-layout{grid-template-columns:1fr;max-width:780px}
  section[style*="text-align:center"] .faq-head,section[style*="text-align: center"] .faq-head{position:static;text-align:center}
  section[style*="text-align:center"] .faq-item summary,section[style*="text-align: center"] .faq-item summary{justify-content:center;text-align:center}
  section[style*="text-align:center"] .faq-item .details,section[style*="text-align: center"] .faq-item .details{text-align:center;margin-left:auto;margin-right:auto}
  footer{padding:32px ${BRAND_LAYOUT.pageGutter};background:#111512;color:rgba(246,247,242,.82);border-top:1px solid rgba(255,255,255,.08)}
  .footer-inner{max-width:${BRAND_LAYOUT.contentMax};margin:0 auto;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;font-size:14px}
  .footer-inner strong{color:#fff;font-weight:800;letter-spacing:.1em;font-size:13px}
  footer a{display:inline-flex;align-items:center;min-height:40px;color:#fff;font-weight:600;border-bottom:1px solid rgba(255,255,255,.3);transition:border-color 180ms ease}
  footer a:hover{border-color:#fff}
  .footer-socials{display:flex;align-items:center;flex-wrap:wrap;gap:4px;min-width:0}
  footer .footer-social-link{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;border:0;border-radius:8px;text-decoration:none}
  footer .footer-social-link:hover,footer .footer-social-link:focus-visible{outline:2px solid currentColor;outline-offset:-3px}
  ${cascadeRules}
  ${localPreview?'.hero .kicker,.hero .intro{color:inherit}.hero .cta:hover{filter:none}':''}
  ${hasModules ? getModulesPreviewCss(site.accent, ctaTextColor) : ''}
  ${getBrandingPreviewCss(site, ctaTextColor)}
  ${contextual ? CONTEXT_CONTRAST_CSS : ''}
  ${baseTransitionCss}
  ${spotlightCss}
  ${GENIE_SCROLL_CSS}
  ${includeMotion ? MOTION_CSS : ''}
  @media(max-width:920px){.faq-layout{grid-template-columns:1fr;gap:28px}.faq-head{position:static}.plans,.quotes{grid-template-columns:1fr 1fr}}
  @media(max-width:920px){.header-inner{gap:8px;flex-wrap:wrap;padding:10px 0}.header-inner>.brand{margin-right:auto;min-width:0;max-width:100%;flex-shrink:1;white-space:normal;overflow-wrap:anywhere}.header-inner>.header-cta{order:1;padding:0 10px;font-size:12px;min-height:44px;white-space:normal;text-align:center}.mobile-nav-toggle{display:inline-flex;order:2}.header-inner>nav{display:none!important;order:3;flex-basis:100%;flex-direction:column;align-items:stretch;gap:4px;padding:8px 0 4px;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent)}.header-inner>nav[data-mobile-open="true"]{display:flex!important}.header-inner>nav a{justify-content:flex-start;min-height:44px;padding:0 8px;white-space:normal}.header-inner{min-height:64px}header{min-height:64px}}
  @media(max-width:680px){.hero{min-height:390px}.section-head{align-items:flex-start}}
  ${usesOwnerContent(site)&&visualArt?previewArtCss(visualArt,Boolean(site.mediaOverrides['hero-img']),artTypography):''}
  ${localPreview?DRAFT_DETAIL_CSS:''}
  ${NEO_TECHNIQUE_CSS}
  ${localMotion?LOCAL_MOTION_CSS:''}
  ${localPeel?LOCAL_PEEL_CSS:''}
  ${RESPONSIVE_SITE_CSS}
  ${hiddenElementCss(site, pages, activePage.id, Boolean(options?.exportMultiPage))}
  </style></head><body data-el="body"${options?.editMode ? ' data-os-editing="true"' : ''}${hasSpotlight ? ' class="os-ab-focus"' : ''}${styleAttr(renderedBody)}>
  <header data-el="header"${styleAttr(site.styles.header)}><div class="header-inner"><a data-el="brand" class="brand" ${linkAttrs('brand', `#page-${pages[0].slug}`, pages[0].id)}${styleAttr(site.styles.brand)}>${headerBrandInner}</a><nav id="os-site-nav" data-el="header-nav" aria-label="Website" data-mobile-open="false"${styleAttr(site.styles['header-nav'])}>${navLinksHtml}</nav><button type="button" class="mobile-nav-toggle" id="os-mobile-nav-toggle" aria-label="Website menu" aria-controls="os-site-nav" aria-expanded="false"><svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 7h14M5 12h14M5 17h14"/></svg></button><a data-el="header-cta" class="header-cta" ${linkAttrs('header-cta', '#contact')}${styleAttr(site.styles['header-cta'])}>${escapeHtml(txt('header-cta', 'Find a trip'))} <span aria-hidden="true">&nbsp;↗</span></a></div></header>
  <main data-el="main"${styleAttr(site.styles.main)}>${mainContentHtml}</main><footer data-el="footer" id="contact"${styleAttr(site.styles.footer)}><div class="footer-inner"><strong data-el="footer-brand"${styleAttr(site.styles['footer-brand'])}>${footerBrandInner}</strong><span data-el="footer-tagline"${styleAttr(site.styles['footer-tagline'])}>${escapeHtml(txt('footer-tagline', 'Small groups. Wild places.'))}</span>${renderFooterSocialLinks(site.footerSocialLinks,site.styles.footer?.backgroundColor)}<a data-el="footer-top" ${linkAttrs('footer-top', '#top')}${styleAttr(site.styles['footer-top'])}>${escapeHtml(txt('footer-top', 'Back to top ↑'))}</a></div></footer>${options?.scriptlessGeometry ? '' : mobileNavScript+navScript+(hasModules ? MODULES_PREVIEW_SCRIPT : '')+scrollRestoreScript+spotlightScript+(includeMotion ? MOTION_SCRIPT+GENIE_SCROLL_SCRIPT+SCROLL_VIDEO_SCRIPT : '')+(options?.exportMultiPage ? '' : pixelWaveScript(site.accent))+(contextual ? CONTEXT_CONTRAST_SCRIPT : '')+(options?.exportMultiPage ? '' : editScript(options?.selectedIds ?? (options?.selectedId ? [options.selectedId] : []), Boolean(options?.editMode)))+(localMotion?LOCAL_MOTION_SCRIPT:'')+(localPeel?LOCAL_PEEL_SCRIPT:'')}</body></html>`
  return OWNER_LOCAL_ONLY?html.replace(/@import\s+url\(\s*['"]?https?:[^)]*\)\s*;/gi,''):html
}
