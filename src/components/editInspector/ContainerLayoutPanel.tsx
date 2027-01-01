import type {InspectorPanelContext} from './useInspectorModel'
import {PADDING_PRESETS,MARGIN_PRESETS,chipClass} from './presets'
import {SpacingControl} from './SpacingControl'
import {SectionHeightControl} from './SectionHeightControl'

type Props=Pick<InspectorPanelContext,'draftSize'|'hasAbout'|'isButton'|'isContainer'|'isSection'|'onAddCard'|'onAddFaq'|'onAddPlan'|'onAddTestimonial'|'onCommitStyle'|'onDeleteCard'|'onDeleteFaq'|'onDeletePlan'|'onDeleteTestimonial'|'onDuplicateCard'|'onDuplicateFaq'|'onDuplicatePlan'|'onDuplicateTestimonial'|'onPreviewStyle'|'onToggleAbout'|'selected'|'selectedGridCols'|'setDraftSize'|'site'|'styleState'|'tab'>

export function ContainerLayoutPanel({draftSize,hasAbout,isButton,isContainer,isSection,onAddCard,onAddFaq,onAddPlan,onAddTestimonial,onCommitStyle,onDeleteCard,onDeleteFaq,onDeletePlan,onDeleteTestimonial,onDuplicateCard,onDuplicateFaq,onDuplicatePlan,onDuplicateTestimonial,onPreviewStyle,onToggleAbout,selected,selectedGridCols,setDraftSize,site,styleState,tab}:Props){
  return <>
        {tab === 'layout' && (isContainer || isButton) && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Align</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Text alignment">
                {(['left', 'center', 'right'] as const).map(align => (
                  <button
                    key={align}
                    type="button"
                    aria-pressed={styleState.textAlign === align}
                    onClick={() => onCommitStyle(selected.id, { textAlign: align }, selected.label)}
                    className={`capitalize ${chipClass(styleState.textAlign === align)}`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>
            {isButton && (
              <label className="flex items-center gap-3">
                <span className="w-12 shrink-0 text-[11px] text-muted/80">Size</span>
                <input
                  type="range"
                  min={11}
                  max={28}
                  value={draftSize}
                  onInput={e => {
                    const val = Number((e.target as HTMLInputElement).value)
                    setDraftSize(val)
                    onPreviewStyle(selected.id, { fontSize: `${val}px` })
                  }}
                  onMouseUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                  onTouchEnd={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                  onKeyUp={() => onCommitStyle(selected.id, { fontSize: `${draftSize}px` }, selected.label)}
                  className="h-1 flex-1 cursor-pointer accent-white"
                />
                <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftSize}px</span>
              </label>
            )}
            {isSection && (
              <SectionHeightControl
                value={styleState.minHeight}
                elementId={selected.id}
                onPreview={css => onPreviewStyle(selected.id, { minHeight: css })}
                onCommit={css => onCommitStyle(selected.id, { minHeight: css }, selected.label)}
                onReset={() => onCommitStyle(selected.id, { minHeight: undefined }, selected.label)}
              />
            )}
            <SpacingControl
              label="Padding"
              value={styleState.padding}
              presets={PADDING_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { padding: css })}
              onCommit={css => onCommitStyle(selected.id, { padding: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { padding: undefined }, selected.label)}
            />
            <SpacingControl
              label="Margin"
              value={styleState.margin}
              presets={MARGIN_PRESETS}
              elementId={selected.id}
              onPreview={css => onPreviewStyle(selected.id, { margin: css })}
              onCommit={css => onCommitStyle(selected.id, { margin: css }, selected.label)}
              onReset={() => onCommitStyle(selected.id, { margin: undefined }, selected.label)}
            />
            {selectedGridCols && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted/80">Columns</span>
                <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5" role="group" aria-label="Container layout">
                  {(['1', '2', '3'] as const).map(cols => (
                    <button
                      key={cols}
                      type="button"
                      aria-pressed={selectedGridCols === cols}
                      onClick={() => onCommitStyle('journeys-grid', { gridColumns: cols }, selected.label)}
                      className={chipClass(selectedGridCols === cols)}
                    >
                      {cols === '1' ? 'Rows' : `${cols} col`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {selected.id.match(/^card-([a-z0-9-]+)$/) && (onDuplicateCard || onDeleteCard) && (() => {
              const tripId = selected.id.replace(/^card-/, '')
              const canDelete = site.journeys.length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicateCard && (
                    <button
                      type="button"
                      onClick={() => onDuplicateCard(tripId)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate card
                    </button>
                  )}
                  {onDeleteCard && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteCard(tripId)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete card
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'journeys-grid' || selected.id === 'section-journeys') && onAddCard && (
              <button
                type="button"
                onClick={onAddCard}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add journey card
              </button>
            )}
            {(() => {
              const plan = (site.pricing ?? []).find(p => `plan-${p.id}` === selected.id)
              if (!plan || (!onDuplicatePlan && !onDeletePlan)) return null
              const canDelete = (site.pricing ?? []).length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicatePlan && (
                    <button
                      type="button"
                      onClick={() => onDuplicatePlan(plan.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate tier
                    </button>
                  )}
                  {onDeletePlan && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeletePlan(plan.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete tier
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'pricing-grid' || selected.id === 'section-pricing') && onAddPlan && (
              <button
                type="button"
                onClick={onAddPlan}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add pricing tier
              </button>
            )}
            {(() => {
              const quote = (site.testimonials ?? []).find(t => `testimonial-${t.id}` === selected.id)
              if (!quote || (!onDuplicateTestimonial && !onDeleteTestimonial)) return null
              const canDelete = (site.testimonials ?? []).length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicateTestimonial && (
                    <button
                      type="button"
                      onClick={() => onDuplicateTestimonial(quote.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate quote
                    </button>
                  )}
                  {onDeleteTestimonial && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteTestimonial(quote.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete quote
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'testimonials-grid' || selected.id === 'section-testimonials') && onAddTestimonial && (
              <button
                type="button"
                onClick={onAddTestimonial}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add testimonial
              </button>
            )}
            {(() => {
              const item = (site.faq ?? []).find(f => `faq-item-${f.id}` === selected.id)
              if (!item || (!onDuplicateFaq && !onDeleteFaq)) return null
              const canDelete = (site.faq ?? []).length > 1
              return (
                <div className="flex items-center gap-1.5 pt-1">
                  {onDuplicateFaq && (
                    <button
                      type="button"
                      onClick={() => onDuplicateFaq(item.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.13]"
                    >
                      Duplicate FAQ
                    </button>
                  )}
                  {onDeleteFaq && (
                    <button
                      type="button"
                      disabled={!canDelete}
                      onClick={() => onDeleteFaq(item.id)}
                      className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-white/[0.045] px-2.5 text-[11px] font-medium text-white/75 transition-colors hover:bg-white/[0.1] hover:text-white disabled:opacity-35"
                    >
                      Delete FAQ
                    </button>
                  )}
                </div>
              )
            })()}
            {(selected.id === 'faq-list' || selected.id === 'section-faq') && onAddFaq && (
              <button
                type="button"
                onClick={onAddFaq}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.06] px-3 py-2 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.12]"
              >
                + Add FAQ item
              </button>
            )}
            {isSection && (
              <button
                type="button"
                onClick={onToggleAbout}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/[0.05] px-3 py-2 text-[11px] font-medium text-ink transition-colors duration-150 hover:bg-white/[0.1] hover:text-white"
              >
                {hasAbout ? 'Remove Our story section' : 'Add Our story section'}
              </button>
            )}
          </>
        )}
  </>
}
