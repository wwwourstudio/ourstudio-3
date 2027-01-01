import {Upload} from 'lucide-react'
import type {MediaStudioModel} from './useMediaStudio'
const uploadOptions={
 library:{label:'Upload',accept:'image/*,video/*',placeholder:'Paste URL & press Enter…',ariaLabel:'Image or video URL'},
 video:{label:'Upload MP4',accept:'video/mp4,video/webm,video/*',placeholder:'Paste .mp4 / .webm URL…',ariaLabel:'Video URL'}
} as const
/** Media file and URL admission controls; target selection remains scoped by the library model. */
export function MediaUploadRow({kind,model}:{kind:keyof typeof uploadOptions;model:Pick<MediaStudioModel,'fileRef'|'videoFileRef'|'urlDraft'|'setUrlDraft'|'handleUpload'|'handleApplyUrl'>}){
 const {fileRef,videoFileRef,urlDraft,setUrlDraft,handleUpload,handleApplyUrl}=model
 const options=uploadOptions[kind],inputRef=kind==='library'?fileRef:videoFileRef
 return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className={`inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-white/[0.08] px-3 text-[11px] font-medium text-white transition-colors ${kind==='library'?'duration-150 ':''}hover:bg-white/[0.14]`}
            >
              <Upload className="size-3" />
              <span>{options.label}</span>
            </button>
            <input
              ref={inputRef}
              type="file"
              accept={options.accept}
              className="hidden"
              onChange={e => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) handleUpload(file)
              }}
            />
            <input
              type="url"
              value={urlDraft}
              onChange={e => setUrlDraft(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter' && urlDraft.trim()) {
                  e.preventDefault()
                  handleApplyUrl(urlDraft)
                  setUrlDraft('')
                }
              }}
              placeholder={options.placeholder}
              aria-label={options.ariaLabel}
              className="h-8 min-w-0 flex-1 rounded-lg bg-white/[0.04] px-2.5 text-[11px] text-white outline-none transition-colors duration-150 placeholder:text-muted/50 focus-visible:bg-white/[0.06] "
            />
          </div>
 )
}
