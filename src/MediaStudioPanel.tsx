import {PromptAssistActions} from './components/PromptAssistActions'
import { useEffect, useRef, useState } from 'react'
import { Film, ImagePlus, Loader2, Sparkles, Upload, Wand2, X } from 'lucide-react'
import { requestAiEditImage, requestAiSingleImage } from './aiClient'
import type { ElementAnimation } from './builderData'
import { auth } from './firebase'
import { compressImageDataUrl, estimateBytes, formatBytes } from './imageCompression'

export type MediaStudioTab = 'library' | 'generate' | 'edit' | 'video'

type LibraryItem = {
  id: string
  src: string
  kind: 'image' | 'video'
  label: string
  isPreset?: boolean
}

const HIDDEN_PRESETS_KEY = 'ourstudio.guest.media.hiddenPresets.v2'
const CUSTOM_LIBRARY_KEY = 'ourstudio.guest.media.customLibrary.v2'

function readJson<T>(key: string, fallback: T): T {
  if(auth.currentUser) return fallback
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown, guest: boolean) {
  if(!guest || auth.currentUser) return
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota errors for large inline assets.
  }
}

const STYLE_DIRECTIONS = [
  { label: 'Editorial', value: 'editorial magazine travel photography, balanced natural daylight' },
  { label: 'Golden', value: 'warm golden hour sunlight, rich amber shadows, wide lens' },
  { label: 'Moody', value: 'blue-hour twilight, dramatic cinema lighting, subtle grain' },
  { label: 'Nordic', value: 'soft overcast minimalist composition, muted slate and mist' },
]

const EDIT_PRESETS = [
  'Transform lighting to warm golden hour sunset',
  'Shift mood to cinematic blue-hour twilight',
  'Enhance crisp editorial daylight and depth',
  'Add soft atmospheric mist in the distance',
]

async function imageUrlToBase64(src: string): Promise<{ imageData: string; mimeType: string }> {
  if (src.startsWith('data:')) {
    const match = src.match(/^data:([^;]+);base64,(.+)$/)
    if (!match) throw new Error('Unsupported inline image format.')
    return { mimeType: match[1], imageData: match[2] }
  }
  const res = await fetch(src)
  if (!res.ok) throw new Error(`Could not read current image (${res.status}).`)
  const blob = await res.blob()
  const mimeType = blob.type && blob.type.startsWith('image/') ? blob.type : 'image/png'
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Failed to encode current image.'))
    reader.readAsDataURL(blob)
  })
  const base64 = dataUrl.split(',')[1] || ''
  if (!base64) throw new Error('Encoded image was empty.')
  return { imageData: base64, mimeType }
}

type MediaStudioPanelProps = {
  mediaTargetId: string
  currentSrc: string
  currentKind?: 'image' | 'video'
  imageUrls: string[]
  requestedTab?: MediaStudioTab
  requestedTabToken?: number
  onMediaFile: (id: string, file: File) => void
  onMediaUrl: (id: string, url: string) => void
  onRequestImagePair?: (prompt: string, aspectRatio: '16:9' | '4:3' | '1:1') => void
  onApplyMotionLoop?: (id: string, anim: Partial<ElementAnimation>) => void
}

export function MediaStudioPanel({
  mediaTargetId,
  currentSrc,
  currentKind,
  imageUrls,
  requestedTab,
  requestedTabToken,
  onMediaFile,
  onMediaUrl,
  onRequestImagePair,
  onApplyMotionLoop,
}: MediaStudioPanelProps) {
  const [guest] = useState(() => auth.currentUser === null)
  const isHero = mediaTargetId === 'hero-img'
  const defaultAspect: '16:9' | '4:3' | '1:1' = isHero ? '16:9' : '4:3'

  const [subTab, setSubTab] = useState<MediaStudioTab>(requestedTab ?? 'library')
  const [urlDraft, setUrlDraft] = useState('')
  const [genPrompt, setGenPrompt] = useState('')
  const [genStyle, setGenStyle] = useState(STYLE_DIRECTIONS[0].value)
  const [genAspect, setGenAspect] = useState<'16:9' | '4:3' | '1:1'>(defaultAspect)
  const [editPrompt, setEditPrompt] = useState('')
  const [busy, setBusy] = useState<null | 'generate' | 'edit'>(null)
  const [error, setError] = useState('')
  const [brokenPresets, setBrokenPresets] = useState<Record<string, boolean>>({})
  const [hiddenPresets, setHiddenPresets] = useState<string[]>(() =>
    readJson<string[]>(HIDDEN_PRESETS_KEY, []),
  )
  const [customItems, setCustomItems] = useState<LibraryItem[]>(() =>
    readJson<LibraryItem[]>(CUSTOM_LIBRARY_KEY, []),
  )
  const fileRef = useRef<HTMLInputElement>(null)
  const videoFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (requestedTab) setSubTab(requestedTab)
  }, [requestedTab, requestedTabToken])

  useEffect(() => {
    setGenAspect(mediaTargetId === 'hero-img' ? '16:9' : '4:3')
    setError('')
  }, [mediaTargetId])

  function saveToLibrary(item: Omit<LibraryItem, 'id'>) {
    setCustomItems(prev => {
      const next: LibraryItem[] = [
        { ...item, id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
        ...prev.filter(x => x.src !== item.src),
      ].slice(0, 24)
      // Persist only durable URLs / compact data URLs to avoid blowing localStorage quota.
      const persistable = next.filter(x => !x.src.startsWith('blob:') && x.src.length < 360_000)
      writeJson(CUSTOM_LIBRARY_KEY, persistable, guest)
      return next
    })
  }

  async function saveImageToLibraryCompressed(rawSrc: string, label: string) {
    if (!rawSrc.startsWith('data:image/')) {
      saveToLibrary({ src: rawSrc, kind: 'image', label })
      return
    }
    const result = await compressImageDataUrl(rawSrc, {
      maxDimension: 1200,
      targetBytes: 220_000,
    })
    if (result.compressedBytes >= 360_000) {
      setError(`Image saved for this session, but it is still ${formatBytes(result.compressedBytes)} and may not persist in the local library.`)
    }
    saveToLibrary({ src: result.dataUrl, kind: 'image', label })
  }

  function removeLibraryItem(item: LibraryItem) {
    if (item.isPreset) {
      setHiddenPresets(prev => {
        const next = prev.includes(item.src) ? prev : [...prev, item.src]
        writeJson(HIDDEN_PRESETS_KEY, next, guest)
        return next
      })
    } else {
      setCustomItems(prev => {
        const next = prev.filter(x => x.id !== item.id && x.src !== item.src)
        const persistable = next.filter(x => !x.src.startsWith('blob:') && x.src.length < 360_000)
        writeJson(CUSTOM_LIBRARY_KEY, persistable, guest)
        return next
      })
    }
  }

  function restoreDefaults() {
    setHiddenPresets([])
    writeJson(HIDDEN_PRESETS_KEY, [], guest)
  }

  function handleUpload(file: File) {
    const isVideo = file.type.startsWith('video/')
    onMediaFile(mediaTargetId, file)
    if (isVideo) {
      const blobUrl = URL.createObjectURL(file)
      saveToLibrary({ src: blobUrl, kind: 'video', label: file.name })
    } else {
      const reader = new FileReader()
      reader.onload = () => {
        const dataUrl = String(reader.result || '')
        if (dataUrl) {
          void saveImageToLibraryCompressed(dataUrl, file.name)
        }
      }
      reader.readAsDataURL(file)
    }
  }

  function handleApplyUrl(raw: string) {
    const trimmed = raw.trim()
    if (!trimmed) return
    const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(trimmed)
    onMediaUrl(mediaTargetId, trimmed)
    saveToLibrary({ src: trimmed, kind: isVideo ? 'video' : 'image', label: isVideo ? 'Video URL' : 'Image URL' })
  }

  const visiblePresets: LibraryItem[] = imageUrls
    .filter(url => !hiddenPresets.includes(url))
    .map((url, idx) => ({
      id: `preset-${url}`,
      src: url,
      kind: 'image' as const,
      label: `Preset ${idx + 1}`,
      isPreset: true,
    }))

  const libraryItems: LibraryItem[] = [...customItems, ...visiblePresets]

  async function handleGenerateSingle() {
    const trimmed = genPrompt.trim()
    if (!trimmed) {
      setError('Describe the image you want to create.')
      return
    }
    setBusy('generate')
    setError('')
    try {
      const result = await requestAiSingleImage({
        prompt: trimmed,
        aspectRatio: genAspect,
        style: genStyle,
      })
      const compressed = await compressImageDataUrl(result.src, {
        maxDimension: 1440,
        targetBytes: 240_000,
      })
      onMediaUrl(mediaTargetId, compressed.dataUrl)
      await saveImageToLibraryCompressed(compressed.dataUrl, trimmed.slice(0, 24))
      if (compressed.changed && compressed.originalBytes > 240_000) {
        setError('')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image generation failed.')
    } finally {
      setBusy(null)
    }
  }

  async function handleEditCurrent() {
    const trimmed = editPrompt.trim()
    if (!trimmed) {
      setError('Describe how to edit the current image.')
      return
    }
    if (!currentSrc || currentKind === 'video') {
      setError('Select an image slot (not a video) to edit with AI.')
      return
    }
    setBusy('edit')
    setError('')
    try {
      const { imageData, mimeType } = await imageUrlToBase64(currentSrc)
      const result = await requestAiEditImage({
        imageData,
        mimeType,
        prompt: trimmed,
        aspectRatio: defaultAspect,
      })
      const compressed = await compressImageDataUrl(result.src, {
        maxDimension: 1440,
        targetBytes: 240_000,
      })
      onMediaUrl(mediaTargetId, compressed.dataUrl)
      await saveImageToLibraryCompressed(compressed.dataUrl, trimmed.slice(0, 24))
      setEditPrompt('')
      if (estimateBytes(compressed.dataUrl) >= 360_000) {
        setError(`Edited image is large (${formatBytes(estimateBytes(compressed.dataUrl))}) and may compress further when syncing to cloud.`)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image edit failed.')
    } finally {
      setBusy(null)
    }
  }

  const tabs: Array<{ id: MediaStudioTab; label: string; icon: typeof ImagePlus }> = [
    { id: 'library', label: 'Library', icon: ImagePlus },
    { id: 'generate', label: 'Generate', icon: Sparkles },
    { id: 'edit', label: 'Edit', icon: Wand2 },
    { id: 'video', label: 'Video', icon: Film },
  ]

  return (
    <div className="os-media-panel space-y-2.5">
      <div
        role="tablist"
        aria-label="Media studio modes"
        className="os-media-tabs grid gap-0.5 rounded-lg bg-white/[0.04] p-0.5"
      >
        {tabs.map(item => {
          const Icon = item.icon
          const active = subTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSubTab(item.id)
                setError('')
              }}
              className={`inline-flex min-w-0 min-h-9 items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium transition-colors duration-150 ${
                active ? 'bg-white text-black' : 'text-muted/80 hover:text-white'
              }`}
            >
              <Icon className="size-3 shrink-0" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>

      {subTab === 'library' && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-white/[0.08] px-3 text-[11px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.14]"
            >
              <Upload className="size-3" />
              <span>Upload</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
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
              placeholder="Paste URL & press Enter…"
              aria-label="Image or video URL"
              className="h-8 min-w-0 flex-1 rounded-lg bg-white/[0.04] px-2.5 text-[11px] text-white outline-none transition-colors duration-150 placeholder:text-muted/50 focus-visible:bg-white/[0.06] "
            />
          </div>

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
      )}

      {subTab === 'generate' && (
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
            placeholder={isHero ? 'Misty alpine ridge at sunrise, quiet trail…' : 'Boutique cabin overlooking pine valley…'}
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
      )}

      {subTab === 'edit' && (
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
                {currentKind === 'video' ? 'Switch to an image first' : 'Describe lighting, mood, or object edits'}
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
            placeholder="Make the sky golden hour, add gentle fog…"
            aria-label="AI image edit instruction"
            className="flex-1 min-w-0 resize-none rounded-xl bg-white/[0.04] px-2.5 py-2 text-[11.5px] leading-relaxed text-white outline-none placeholder:text-muted/45 focus-visible:bg-white/[0.06] "
          /><PromptAssistActions draft={editPrompt}/></div>
          <div className="flex flex-wrap gap-1">
            {EDIT_PRESETS.map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => setEditPrompt(preset)}
                className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10px] text-muted/80 transition-colors hover:bg-white/[0.1] hover:text-white"
              >
                {preset.replace(/^Transform lighting to |^Shift mood to |^Enhance |^Add /, '')}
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
            AI image editing requires a qualified local model. Existing media remains unchanged.
          </p>
        </div>
      )}

      {subTab === 'video' && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => videoFileRef.current?.click()}
              className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-white/[0.08] px-3 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.14]"
            >
              <Upload className="size-3" />
              <span>Upload MP4</span>
            </button>
            <input
              ref={videoFileRef}
              type="file"
              accept="video/mp4,video/webm,video/*"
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
              placeholder="Paste .mp4 / .webm URL…"
              aria-label="Video URL"
              className="h-8 min-w-0 flex-1 rounded-lg bg-white/[0.04] px-2.5 text-[11px] text-white outline-none placeholder:text-muted/50 focus-visible:bg-white/[0.06] "
            />
          </div>

          {onApplyMotionLoop && (
            <div className="space-y-1.5 border-t border-white/[0.06] pt-2">
              <div className="text-[10.5px] text-muted/75">Instant ambient motion on current media</div>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { label: 'Water shimmer', anim: { shader: 'water' as const, shaderTrigger: 'always' as const, shaderIntensity: 0.55, shaderSpeed: 'slow' as const } },
                  { label: 'Aurora glow', anim: { shader: 'aurora' as const, shaderTrigger: 'always' as const, shaderIntensity: 0.55, shaderSpeed: 'slow' as const } },
                  { label: 'Slow wave', anim: { shader: 'wave' as const, shaderTrigger: 'always' as const, shaderIntensity: 0.5, shaderSpeed: 'slow' as const } },
                  { label: 'Parallax drift', anim: { scroll: 'parallax' as const } },
                ].map(opt => (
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
      )}

      {error && (
        <div role="alert" className="rounded-lg bg-red-500/12 px-2.5 py-1.5 text-[10.5px] leading-snug text-red-200">
          {error}
        </div>
      )}
    </div>
  )
}
