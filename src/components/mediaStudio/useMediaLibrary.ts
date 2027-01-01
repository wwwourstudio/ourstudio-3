import {useState,useRef} from 'react'
import {auth} from '../../firebase'
import {compressImageDataUrl,formatBytes} from '../../imageCompression'
import type {MediaStudioPanelProps,LibraryItem} from './mediaStudioTypes'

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


/** Library ownership, durable asset admission and exact media selection are independent of tab layout. */
export function useMediaLibrary({mediaTargetId,imageUrls,onMediaFile,onMediaUrl,setError}:Pick<MediaStudioPanelProps,'mediaTargetId'|'imageUrls'|'onMediaFile'|'onMediaUrl'>&{setError:(text:string)=>void}){
  const [guest] = useState(() => auth.currentUser === null)
  const [brokenPresets, setBrokenPresets] = useState<Record<string, boolean>>({})
  const [hiddenPresets, setHiddenPresets] = useState<string[]>(() =>
    readJson<string[]>(HIDDEN_PRESETS_KEY, []),
  )
  const [customItems, setCustomItems] = useState<LibraryItem[]>(() =>
    readJson<LibraryItem[]>(CUSTOM_LIBRARY_KEY, []),
  )
  const fileRef = useRef<HTMLInputElement>(null)
  const videoFileRef = useRef<HTMLInputElement>(null)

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


  return {fileRef,videoFileRef,brokenPresets,setBrokenPresets,hiddenPresets,libraryItems,saveImageToLibraryCompressed,removeLibraryItem,restoreDefaults,handleUpload,handleApplyUrl}
}
