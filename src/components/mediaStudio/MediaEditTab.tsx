import {Loader2,Wand2} from 'lucide-react'
import {PromptAssistActions} from '../PromptAssistActions'
import {IMAGE_APPEARANCE_PRESETS} from '../../localImageAppearance'
import type {MediaStudioModel} from './useMediaStudio'
export function MediaEditTab({model}:{model:Pick<MediaStudioModel,'currentSrc'|'currentKind'|'editPrompt'|'setEditPrompt'|'handleEditCurrent'|'busy'>}){
 const {currentSrc,currentKind,editPrompt,setEditPrompt,handleEditCurrent,busy}=model
 return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-lg bg-white/[0.03] p-1.5">
            <div className="size-10 shrink-0 overflow-hidden rounded-md bg-white/[0.06]">
              {currentSrc && currentKind !== 'video' ? (
                <img src={currentSrc} alt="Active media" className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-[9px] text-muted/60">
                  {currentKind === 'video' ? 'VID' : 'IMG'}
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[11px] font-medium text-white">Edit active image</div>
              <div className="truncate text-[10px] text-muted/65">
                {currentKind === 'video' ? 'Switch to an image first' : 'Adjust color, brightness or contrast'}
              </div>
            </div>
          </div>
          <div className="flex items-end gap-1 min-w-0"><textarea
            value={editPrompt}
            onChange={e => setEditPrompt(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void handleEditCurrent()
              }
            }}
            rows={2}
            placeholder="Brighten image or make it black and white…"
            aria-label="AI image edit instruction"
            className="flex-1 min-w-0 resize-none rounded-xl bg-white/[0.04] px-2.5 py-2 text-[11.5px] leading-relaxed text-white outline-none placeholder:text-muted/45 focus-visible:bg-white/[0.06] "
          /><PromptAssistActions draft={editPrompt}/></div>
          <div className="flex flex-wrap gap-1">
            {IMAGE_APPEARANCE_PRESETS.map(preset => (
              <button
                key={preset.prompt}
                type="button"
                onClick={() => setEditPrompt(preset.prompt)}
                className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] text-muted/80 transition-colors hover:bg-white/[0.1] hover:text-white"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={busy !== null || currentKind === 'video'}
            onClick={() => void handleEditCurrent()}
            className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg bg-white px-3 text-[11px] font-semibold text-black transition-colors hover:bg-white/90 disabled:opacity-45"
          >
            {busy === 'edit' ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
            <span>{busy === 'edit' ? 'Editing image…' : 'Apply AI edit'}</span>
          </button>
          <p className="text-[10.5px] leading-snug text-muted/75">
            Local image adjustments preserve the original image. Generating or replacing objects is not available yet.
          </p>
        </div>
 )
}
