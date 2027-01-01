import type {ElementAnimation,ElementStyle,SelectedElement,Site} from '../../builderData'
import type {MediaStudioTab} from '../../MediaStudioPanel'

export type SavedElementStyle = {
  id: string
  targetId: string
  title: string
  style: ElementStyle
  source: 'ab' | 'saved' | 'remix'
  createdAt: number
}

export type EditInspectorProps = {
  selected: SelectedElement
  site: Site
  imageUrls: string[]
  parentLabel: string | null
  hasOverrides: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onSelectParent: () => void
  onMove: (delta: -1 | 1) => void
  onClearSelection: () => void
  onResetElement: () => void
  onResetGeometry?: () => void
  onPreviewStyle: (id: string, patch: Partial<ElementStyle>) => void
  onCommitStyle: (id: string, patch: Partial<ElementStyle>, label: string) => void
  onPreviewAnimation: (id: string, anim: ElementAnimation) => void
  onReplayAnimation: (id: string) => void
  onPreviewText: (id: string, text: string) => void
  onCommitText: (id: string, text: string) => void
  onCommitLink?: (id: string, linkValue: string | undefined) => void
  onNavigatePage?: (pageId: string) => void
  onMediaFile: (id: string, file: File) => void
  onMediaUrl: (id: string, url: string) => void
  onToggleAbout: () => void
  onAddCard?: () => void
  onDuplicateCard?: (tripId: string) => void
  onDeleteCard?: (tripId: string) => void
  onAddPlan?: () => void
  onDuplicatePlan?: (planId: string) => void
  onDeletePlan?: (planId: string) => void
  onAddTestimonial?: () => void
  onDuplicateTestimonial?: (testimonialId: string) => void
  onDeleteTestimonial?: (testimonialId: string) => void
  onAddFaq?: () => void
  onDuplicateFaq?: (faqId: string) => void
  onDeleteFaq?: (faqId: string) => void
  onRequestImageEdit?: (targetId:string,prompt:string)=>Promise<{ok:boolean;message:string}>
  onRequestImagePair?: (targetId: string, prompt: string, aspectRatio: '16:9' | '4:3' | '1:1') => void
  savedStyles?: SavedElementStyle[]
  onSaveCurrentStyle?: (targetId: string, label: string, style: ElementStyle) => void
  onApplySavedStyle?: (targetId: string, style: ElementStyle, title: string) => void
  onDeleteSavedStyle?: (savedId: string) => void
  onRemixAB?: (targetId: string, label: string) => void
  requestedTab?: Tab
  requestedMediaTab?: MediaStudioTab
  requestedTabToken?: number
  motionScope?: { ownerScope: string; projectId: string; revision: number }
  sourceEdit?: {text?:string;classValue?:string;selector?:string;path:string;disabled:boolean;onDraft?:(prompt:string)=>void;onPrepareClass:(value:string)=>void;canPrepare:(value:string)=>boolean}
}

export type Tab = 'style' | 'layout' | 'content' | 'motion'
