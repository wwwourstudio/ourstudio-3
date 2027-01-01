import {createPortal} from 'react-dom'
import {BrandKitParameterEditor} from './components/BrandKitParameterEditor'
import './SiteDna.css'
import {pickBrandingProps,type SiteBrandingCardProps} from './components/siteBranding/types'
import {useSiteBrandingModel,type BrandingContext} from './components/siteBranding/useSiteBrandingModel'
export type {BrandingTabId} from './components/siteBranding/types'
import {BrandReviewHeader} from './components/siteBranding/BrandReviewHeader'
import {BrandPreviewPanel} from './components/siteBranding/BrandPreviewPanel'
import {BrandIdentityPanel} from './components/siteBranding/BrandIdentityPanel'
import {LogoIdentityPanel} from './components/siteBranding/LogoIdentityPanel'
import {LogoConceptPanel} from './components/siteBranding/LogoConceptPanel'
import {BrandColorPanel} from './components/siteBranding/BrandColorPanel'
import {BrandFontPanel} from './components/siteBranding/BrandFontPanel'
import {BrandButtonPanel} from './components/siteBranding/BrandButtonPanel'
import {BrandLayoutPanel} from './components/siteBranding/BrandLayoutPanel'

/** Canonical Site DNA modal; the exact scoped draft save and hidden parameter editor remain at this boundary. */
export function SiteBrandingCard(props:SiteBrandingCardProps){
  const model=useSiteBrandingModel(props)
  const context:BrandingContext={...props,...model}
  const {site,onApplyParameters,scopeKey}=props
  const {tab,tabId,dialogRef,closeReview,onPreviewSite,setParameterPreview}=model
  return createPortal(
    <dialog
      ref={dialogRef}
      aria-label="Site DNA"
      className="os-site-dna fixed inset-0 m-auto overflow-hidden rounded-2xl border border-white/15 bg-[#111112] p-0 text-white shadow-2xl backdrop:bg-black/70 open:flex open:flex-col"
      onCancel={event=>{event.preventDefault();closeReview()}}
      onClick={event=>{if(event.target===event.currentTarget){const r=event.currentTarget.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeReview()}}}
      onMouseLeave={() => onPreviewSite(null)}
      onKeyDown={event=>event.stopPropagation()}
    >
      <BrandReviewHeader {...pickBrandingProps(context,
          'actualBrand','closeRef','closeReview','dialogRef','onCommitSite','onPreviewSite',
          'setTab','site','tab','tabId'
        )}/>

      <div className="os-dna-body">
        <BrandPreviewPanel {...pickBrandingProps(context,
          'actualBrand','actualButton','actualSubtitle','actualTitle','fontLabel','hoverSite',
          'modules','pages','parameterPreview','shown','tab','tokens'
        )}/>
        <div className="os-dna-tabpanel" id={tabId+'-panel'} role="tabpanel" aria-labelledby={tabId+'-'+tab}>
        <div hidden={tab!=='parameters'} className="os-dna-parameter-host">
          {onApplyParameters
            ? <BrandKitParameterEditor key={scopeKey} site={site} onApply={onApplyParameters} onDraftPreview={setParameterPreview}/>
            : <p role="status" className="rounded-lg bg-white/[0.06] p-3 text-white/75">Site DNA saving is available once your private draft has synced. Your current styles are preserved.</p>}
        </div>
        <div hidden={tab==='parameters'} className="os-dna-controls-scroll" key={tab} data-dna-scroll="controls">
        <BrandIdentityPanel {...pickBrandingProps(context,
          'actualBrand','actualTitle','declaredInstalled','dna','featureLabel','modules',
          'onPreviewSite','pages','planned','setTab','tab'
        )}/>
        {tab==='logo'&&<>
          <LogoIdentityPanel {...pickBrandingProps(context,
          'activeLogoFontObj','commitBranding','currentLogo','fileRef','headerBg','logoAccent',
          'logoFont','logoText','logoTextColor','onCommitSite','onExportStatus','onPreviewSite',
          'onResetLogo','onUploadLogo','previewLogoSpec','setLogoAccent','setLogoFont','setLogoText',
          'setLogoTextColor','site','syncCustomLogoField','tokens'
        )}/>
          <LogoConceptPanel {...pickBrandingProps(context,
          'activeLogoFontObj','buildSpecFromConcept','currentLogo','handleGenerateSvgConcepts','headerBg','logoAccent',
          'logoFont','logoText','logoTextColor','onCommitSite','onExportStatus','onGenerateLogoPair',
          'onPreviewSite','setSvgConcepts','setSvgError','setSvgMotif','setSvgStyle','site',
          'svgConcepts','svgError','svgMotif','svgStyle','svgVariation'
        )}/>
        </>}
        <BrandColorPanel {...pickBrandingProps(context,
          'accent','bodyBg','bodyContrast','bodyGrade','headerBg','onCommitSite',
          'onPreviewSite','site','tab'
        )}/>
        <BrandFontPanel {...pickBrandingProps(context,
          'activeDisplayFont','commitBranding','onPreviewSite','site','tab'
        )}/>
        <BrandButtonPanel {...pickBrandingProps(context,
          'accent','activeBtnShape','activeBtnStyle','commitBranding','ctaText','onPreviewSite',
          'site','tab'
        )}/>
        <BrandLayoutPanel {...pickBrandingProps(context,
          'activeRadius','commitBranding','onCommitSite','onPreviewSite','site','tab'
        )}/>
        </div>
        </div>
      </div>
    </dialog>,
    document.body
  )
}
