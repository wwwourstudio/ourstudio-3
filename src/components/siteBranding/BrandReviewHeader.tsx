import type {BrandingContext} from './useSiteBrandingModel'
import {RotateCcw,Shapes,X} from 'lucide-react'
import {TABS} from './presets'

type Props=Pick<BrandingContext,'actualBrand'|'closeRef'|'closeReview'|'dialogRef'|'onCommitSite'|'onPreviewSite'|'setTab'|'site'|'tab'|'tabId'>

export function BrandReviewHeader({actualBrand,closeRef,closeReview,dialogRef,onCommitSite,onPreviewSite,setTab,site,tab,tabId}:Props){
  return <>
      <div className="os-dna-header">
        <div className="min-w-0 flex items-center gap-3">
          <span className="os-dna-header-mark" aria-hidden="true"><Shapes size={17}/></span>
          <div className="min-w-0"><h2 className="text-sm font-semibold text-white/95">Site DNA</h2><p className="os-dna-header-sub text-xs text-muted truncate">{actualBrand||'Your site'} · All pages</p></div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {site.branding && (
            <button
              type="button"
              onClick={() => {
                onPreviewSite(null)
                onCommitSite({ ...site, branding: site.branding?.wordmarkOnly?{wordmarkOnly:true}:undefined }, 'Reset Brand Kit', 'Restored default typography, buttons, and corners.')
              }}
              title="Reset Brand Kit styles"
              className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted/75 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <RotateCcw className="size-3" />
              <span>Reset</span>
            </button>
          )}
          <button
            type="button"
            onClick={closeReview}
            ref={closeRef}
            title="Close Site DNA"
            aria-label="Close Site DNA"
            className="inline-flex size-10 items-center justify-center rounded-md text-muted/80 transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            <X className="size-5" />
          </button>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Site DNA sections"
        className="os-dna-tabs"
        onKeyDown={event=>{const at=TABS.findIndex(t=>t.id===tab);const next=event.key==='ArrowRight'?(at+1)%TABS.length:event.key==='ArrowLeft'?(at+TABS.length-1)%TABS.length:event.key==='Home'?0:event.key==='End'?TABS.length-1:-1;if(next<0)return;event.preventDefault();onPreviewSite(null);setTab(TABS[next].id);dialogRef.current?.querySelector<HTMLButtonElement>('[data-brand-tab="'+TABS[next].id+'"]')?.focus()}}
      >
        {TABS.map(t => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              id={tabId+'-'+t.id}
              aria-controls={tabId+'-panel'}
              data-brand-tab={t.id}
              tabIndex={active?0:-1}
              onClick={() => {onPreviewSite(null);setTab(t.id)}}
              className="os-dna-tab"
            >
              {t.label}
            </button>
          )
        })}
      </div>
  </>
}
