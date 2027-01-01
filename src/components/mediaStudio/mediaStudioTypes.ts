import type {ElementAnimation} from '../../builderData'
export type MediaStudioTab = 'library' | 'generate' | 'edit' | 'video'

export type LibraryItem = {
  id: string
  src: string
  kind: 'image' | 'video'
  label: string
  isPreset?: boolean
}

export type MediaStudioPanelProps = {
  mediaTargetId: string
  currentSrc: string
  currentKind?: 'image' | 'video'
  imageUrls: string[]
  requestedTab?: MediaStudioTab
  requestedTabToken?: number
  onMediaFile: (id: string, file: File) => void
  onMediaUrl: (id: string, url: string) => void
  onRequestImageEdit?: (prompt: string) => Promise<{ ok: boolean; message: string }>
  onRequestImagePair?: (prompt: string, aspectRatio: '16:9' | '4:3' | '1:1') => void
  onApplyMotionLoop?: (id: string, anim: Partial<ElementAnimation>) => void
}

export type MediaAspect='16:9'|'4:3'|'1:1'
