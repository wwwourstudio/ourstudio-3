import type {BrandingContext} from './useSiteBrandingModel'
import {renderLogoMarkSvg} from '../../logoStudio'
import type {CSSProperties} from 'react'

type Props=Pick<BrandingContext,'actualBrand'|'actualButton'|'actualSubtitle'|'actualTitle'|'fontLabel'|'hoverSite'|'modules'|'pages'|'parameterPreview'|'shown'|'tab'|'tokens'>

export function BrandPreviewPanel({actualBrand,actualButton,actualSubtitle,actualTitle,fontLabel,hoverSite,modules,pages,parameterPreview,shown,tab,tokens}:Props){
  return <>
        <section aria-label="Brand DNA preview" className="os-dna-preview">
          <div className="os-dna-preview-top"><h3>Brand preview</h3><span>{hoverSite||tab==='parameters'&&parameterPreview?'Unsaved preview':'Saved style'}</span></div>
          <div className="os-dna-specimen" style={{borderRadius:tokens.cardRadius,backgroundColor:tokens.colors.bodyBg,color:tokens.colors.bodyText,fontFamily:tokens.bodyFamily}}>
            <div className="os-dna-specimen-header" style={{backgroundColor:tokens.colors.headerBg,color:tokens.colors.headerText}}>
              {shown.logo?.kind==='upload'?<img src={shown.logo.src} alt="Saved brand mark" referrerPolicy="no-referrer" className="max-h-7 max-w-24 object-contain"/>:shown.logo?.kind==='custom'?<span className="shrink-0" aria-hidden="true" dangerouslySetInnerHTML={{__html:renderLogoMarkSvg(shown.logo,26,tokens.colors.headerBg)}}/>:null}
              <span className="min-w-0 truncate text-xs font-semibold">{actualBrand||'Site name needed'}</span>
            </div>
            <div className="os-dna-specimen-hero" style={{backgroundColor:tokens.colors.heroBg,color:tokens.colors.heroText}}>
              <div className="min-w-0"><p className="os-dna-specimen-title" style={{fontFamily:tokens.displayFamily,fontWeight:tokens.displayWeight,'--dna-display-scale':tokens.scale,fontStyle:shown.branding?.displayItalic?'italic':'normal'} as CSSProperties}>{actualTitle||'Heading preview'}</p><p className="os-dna-specimen-sub">{actualSubtitle||'Body type preview'}</p></div>
              <span className="os-dna-specimen-button" style={{background:tokens.cta.background,color:tokens.cta.color,border:tokens.cta.border,borderRadius:tokens.btnRadius}}>{actualButton}</span>
            </div>
            <div className="os-dna-specimen-body"><span>Aa</span><div><strong>Body text</strong><p>{fontLabel(tokens.bodyFamily)}</p></div></div>
          </div>
          <div className="os-dna-preview-palette" aria-label="Actual brand swatches">{Object.entries(tokens.colors).map(([key,color])=><span key={key} title={key+': '+color} style={{backgroundColor:color}}/>)}</div>
          <dl className="os-dna-preview-facts"><div><dt>Typography</dt><dd>{fontLabel(tokens.displayFamily)} · {fontLabel(tokens.bodyFamily)}</dd></div><div><dt>Button</dt><dd>{shown.branding?.buttonShape??'rounded'} · {shown.branding?.buttonStyle??'solid'}</dd></div><div><dt>Scope</dt><dd>{pages.length} {pages.length===1?'page':'pages'} · {modules.length} {modules.length===1?'module':'modules'}</dd></div></dl>
        </section>
  </>
}
