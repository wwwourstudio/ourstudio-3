import {X} from 'lucide-react'
import {MediaUploadRow} from './MediaUploadRow'
import type {MediaStudioModel} from './useMediaStudio'
export function MediaLibraryTab({model}:{model:Pick<MediaStudioModel,'fileRef'|'videoFileRef'|'urlDraft'|'setUrlDraft'|'handleUpload'|'handleApplyUrl'|'libraryItems'|'brokenPresets'|'currentSrc'|'onMediaUrl'|'mediaTargetId'|'setBrokenPresets'|'removeLibraryItem'|'setSubTab'|'hiddenPresets'|'restoreDefaults'>}){
 const {fileRef,libraryItems,brokenPresets,currentSrc,onMediaUrl,mediaTargetId,setBrokenPresets,removeLibraryItem,setSubTab,hiddenPresets,restoreDefaults}=model
 return (
        <div className="space-y-2.5">
          <MediaUploadRow kind="library" model={model}/>

          {libraryItems.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {libraryItems.map((item, idx) => {
                const failed = Boolean(brokenPresets[item.src])
                const isActive = currentSrc === item.src
                return (
                  <div key={item.id} className="group relative aspect-square">
                    <button
                      type="button"
                      title={`Use ${item.label}`}
                      aria-pressed={isActive}
                      onClick={() => onMediaUrl(mediaTargetId, item.src)}
                      className={`relative size-full overflow-hidden rounded-lg bg-white/[0.05] transition-transform duration-150 hover:scale-[1.03] ${
                        isActive ? 'brightness-125 bg-white/15' : 'hover:brightness-110'
                      }`}
                    >
                      {item.kind === 'video' ? (
                        <div className="relative flex size-full items-center justify-center bg-black">
                          <video src={item.src} muted playsInline className="size-full object-cover opacity-80" />
                          <span className="absolute bottom-1 left-1 rounded bg-black/80 px-1 py-0.5 text-[8px] font-semibold uppercase text-white">
                            Vid
                          </span>
                        </div>
                      ) : failed ? (
                        <span className="flex size-full items-center justify-center text-[10px] font-medium text-muted/70">
                          #{idx + 1}
                        </span>
                      ) : (
                        <img
                          src={item.src}
                          alt={item.label}
                          onError={() => setBrokenPresets(prev => ({ ...prev, [item.src]: true }))}
                          className="size-full object-cover"
                        />
                      )}
                    </button>
                    <button
                      type="button"
                      title={`Remove ${item.label}`}
                      aria-label={`Remove ${item.label}`}
                      onClick={e => {
                        e.stopPropagation()
                        removeLibraryItem(item)
                      }}
                      className="absolute -top-1 -right-1 inline-flex size-4 items-center justify-center rounded-full border border-white/25 bg-black text-white opacity-0 transition-opacity duration-150 hover:bg-white hover:text-black focus:opacity-100 group-hover:opacity-100"
                    >
                      <X className="size-2.5" />
                    </button>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-black px-3 py-3 text-center">
              <p className="text-[11px] text-white/70">No media in library.</p>
              <div className="mt-2 flex items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSubTab('generate')}
                  className="rounded border border-white/20 px-2 py-1 text-[10px] font-medium text-white hover:bg-white hover:text-black"
                >
                  AI image
                </button>
                <button
                  type="button"
                  onClick={() => setSubTab('video')}
                  className="rounded border border-white/20 px-2 py-1 text-[10px] font-medium text-white hover:bg-white hover:text-black"
                >
                  Video
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="rounded border border-white/20 px-2 py-1 text-[10px] font-medium text-white hover:bg-white hover:text-black"
                >
                  Upload
                </button>
              </div>
            </div>
          )}

          {hiddenPresets.length > 0 && (
            <div className="flex items-center justify-between text-[10px] text-muted/65">
              <span>{hiddenPresets.length} default removed</span>
              <button
                type="button"
                onClick={restoreDefaults}
                className="font-medium text-white/80 underline-offset-2 hover:text-white hover:underline"
              >
                Restore defaults
              </button>
            </div>
          )}
        </div>
 )
}
