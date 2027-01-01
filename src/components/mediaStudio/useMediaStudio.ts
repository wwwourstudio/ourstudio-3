import {useEffect,useState} from 'react'
import {requestAiSingleImage} from '../../aiClient'
import {imageAppearanceFilter,imageAppearanceHelp} from '../../localImageAppearance'
import {compressImageDataUrl} from '../../imageCompression'
import {STYLE_DIRECTIONS} from './mediaStudioOptions'
import {useMediaLibrary} from './useMediaLibrary'
import type {MediaStudioPanelProps,MediaStudioTab,MediaAspect} from './mediaStudioTypes'

/** Dojo operation lifecycle is kept separate from reusable tab rendering. */
export function useMediaStudio({mediaTargetId,currentSrc,currentKind,imageUrls,requestedTab,requestedTabToken,onMediaFile,onMediaUrl,onRequestImageEdit,onRequestImagePair,onApplyMotionLoop}:MediaStudioPanelProps){
  const isHero = mediaTargetId === 'hero-img'
  const defaultAspect: MediaAspect = isHero ? '16:9' : '4:3'

  const [subTab, setSubTab] = useState<MediaStudioTab>(requestedTab ?? 'library')
  const [urlDraft, setUrlDraft] = useState('')
  const [genPrompt, setGenPrompt] = useState('')
  const [genStyle, setGenStyle] = useState(STYLE_DIRECTIONS[0].value)
  const [genAspect, setGenAspect] = useState<MediaAspect>(defaultAspect)
  const [editPrompt, setEditPrompt] = useState('')
  const [busy, setBusy] = useState<null | 'generate' | 'edit'>(null)
  const [error, setError] = useState('')

  const library=useMediaLibrary({mediaTargetId,imageUrls,onMediaFile,onMediaUrl,setError})
  const {saveImageToLibraryCompressed}=library
  useEffect(() => {
    if (requestedTab) setSubTab(requestedTab)
  }, [requestedTab, requestedTabToken])

  useEffect(() => {
    setGenAspect(mediaTargetId === 'hero-img' ? '16:9' : '4:3')
    setError('')
  }, [mediaTargetId])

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
    if(busy) return
    const trimmed=editPrompt.trim()
    if (!trimmed) { setError('Describe the image appearance you want to adjust.'); return }
    if (!currentSrc || currentKind === 'video') { setError('Select an image, not a video.'); return }
    if (!imageAppearanceFilter(trimmed) || !onRequestImageEdit) { setError(imageAppearanceHelp); return }
    setBusy('edit');setError('')
    try {
      const result=await onRequestImageEdit(trimmed)
      if(result.ok)setEditPrompt('')
      setError(result.message)
    } catch { setError('The image adjustment could not be checked. Your draft is unchanged.') }
    finally {setBusy(null)}
  }


 return {...library,mediaTargetId,currentSrc,currentKind,isHero,subTab,setSubTab,urlDraft,setUrlDraft,genPrompt,setGenPrompt,genStyle,setGenStyle,genAspect,setGenAspect,editPrompt,setEditPrompt,busy,error,setError,onMediaUrl,onRequestImagePair,onApplyMotionLoop,handleGenerateSingle,handleEditCurrent}
}
export type MediaStudioModel=ReturnType<typeof useMediaStudio>
