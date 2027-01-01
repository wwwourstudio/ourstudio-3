import type {InspectorPanelContext} from './useInspectorModel'
import {PADDING_PRESETS,MARGIN_PRESETS,ASPECT_PRESETS,chipClass} from './presets'
import {SpacingControl} from './SpacingControl'

type Props=Pick<InspectorPanelContext,'isMedia'|'onCommitStyle'|'onPreviewStyle'|'selected'|'styleState'|'tab'>

export function MediaLayoutPanel({isMedia,onCommitStyle,onPreviewStyle,selected,styleState,tab}:Props){
  return <>
        {tab === 'layout' && isMedia && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Ratio</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                {ASPECT_PRESETS.map(p => (
                  <button
                    key={p.label}
                    type="button"
                    aria-pressed={(styleState.aspectRatio || '') === p.value}
                    onClick={() => onCommitStyle(selected.id, { aspectRatio: p.value || undefined }, selected.label)}
                    className={chipClass((styleState.aspectRatio || '') === p.value)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-muted/80">Fit</span>
              <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                {(['cover', 'contain'] as const).map(fit => (
                  <button
                    key={fit}
                    type="button"
                    aria-pressed={(styleState.objectFit || 'cover') === fit}
                    onClick={() => onCommitStyle(selected.id, { objectFit: fit }, selected.label)}
                    className={`capitalize ${chipClass((styleState.objectFit || 'cover') === fit)}`}
                  >
                    {fit}
                  </button>
                ))}
              </div>
            </div>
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
          </>
        )}
  </>
}
