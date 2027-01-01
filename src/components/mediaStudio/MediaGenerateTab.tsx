import {Sparkles,Loader2} from 'lucide-react'
import {PromptAssistActions} from '../PromptAssistActions'
import {STYLE_DIRECTIONS} from './mediaStudioOptions'
import type {MediaStudioModel} from './useMediaStudio'
export function MediaGenerateTab({model}:{model:Pick<MediaStudioModel,'genPrompt'|'setGenPrompt'|'handleGenerateSingle'|'isHero'|'genStyle'|'setGenStyle'|'genAspect'|'setGenAspect'|'busy'|'onRequestImagePair'>}){
 const {genPrompt,setGenPrompt,handleGenerateSingle,isHero,genStyle,setGenStyle,genAspect,setGenAspect,busy,onRequestImagePair}=model
 return (
        <div className="space-y-2">
          <div className="flex items-end gap-1 min-w-0"><textarea
            value={genPrompt}
            onChange={e => setGenPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void handleGenerateSingle()
              }
            }}
            rows={2}
            placeholder={isHero ? 'Describe the main image, subject, and lighting…' : 'Describe the image, composition, and mood…'}
            aria-label="AI image prompt"
            className="flex-1 min-w-0 resize-none rounded-xl bg-white/[0.04] px-2.5 py-2 text-[11.5px] leading-relaxed text-white outline-none placeholder:text-muted/45 focus-visible:bg-white/[0.06] "
          /><PromptAssistActions draft={genPrompt}/></div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {STYLE_DIRECTIONS.map(dir => (
                <button
                  key={dir.label}
                  type="button"
                  aria-pressed={genStyle === dir.value}
                  onClick={() => setGenStyle(dir.value)}
                  className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-medium transition-colors ${
                    genStyle === dir.value
                      ? 'bg-white/[0.16] text-white'
                      : 'bg-white/[0.04] text-muted/75 hover:text-white'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>
            <div className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5">
              {(['16:9', '4:3', '1:1'] as const).map(ratio => (
                <button
                  key={ratio}
                  type="button"
                  aria-pressed={genAspect === ratio}
                  onClick={() => setGenAspect(ratio)}
                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-medium tabular-nums transition-colors ${
                    genAspect === ratio ? 'bg-white text-black' : 'text-muted/70 hover:text-white'
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void handleGenerateSingle()}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-[11px] font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-50"
            >
              {busy === 'generate' ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
              <span>{busy === 'generate' ? 'Generating…' : 'Generate image'}</span>
            </button>
            {onRequestImagePair && (
              <button
                type="button"
                disabled={busy !== null || !genPrompt.trim()}
                onClick={() => onRequestImagePair(genPrompt.trim(), genAspect)}
                className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg border border-white/20 bg-black px-2.5 text-[11px] font-medium text-white transition-colors hover:bg-white hover:text-black disabled:opacity-40"
              >
                A/B pair
              </button>
            )}
          </div>
          <p className="text-[10.5px] leading-snug text-muted/75">
            AI image generation requires a qualified local model. Upload or choose an image in Library in the meantime.
          </p>
        </div>
 )
}
