import {MediaUploadRow} from './MediaUploadRow'
import {MEDIA_MOTION_OPTIONS} from './mediaStudioOptions'
import type {MediaStudioModel} from './useMediaStudio'
export function MediaVideoTab({model}:{model:Pick<MediaStudioModel,'fileRef'|'videoFileRef'|'handleUpload'|'urlDraft'|'setUrlDraft'|'handleApplyUrl'|'onApplyMotionLoop'|'mediaTargetId'>}){
 const {onApplyMotionLoop,mediaTargetId}=model
 return (
        <div className="space-y-2.5">
          <MediaUploadRow kind="video" model={model}/>

          {onApplyMotionLoop && (
            <div className="space-y-1.5 border-t border-white/[0.06] pt-2">
              <div className="text-[10.5px] text-muted/75">Instant ambient motion on current media</div>
              <div className="grid grid-cols-2 gap-1.5">
                {MEDIA_MOTION_OPTIONS.map(opt => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => onApplyMotionLoop(mediaTargetId, opt.anim)}
                    className="rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-left text-[11px] font-medium text-white/90 transition-colors hover:bg-white/[0.12]"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] leading-relaxed text-muted/65">
            Dojo video generation is not qualified yet. Upload an MP4/WebM or use ambient motion loops above right away.
          </p>
        </div>
 )
}
