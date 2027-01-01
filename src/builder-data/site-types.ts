import type {ComponentPlacement} from '../dojoComponentGraph'
import type {NeoTechnique} from '../neoTechnique'
import type {ContextContrastMode} from '../contextContrast'
import type {FooterSocialLink} from '../footerSocial'
import type {SiteBranding} from '../branding'
import type {SiteLogo} from '../logoStudio'
import type {PendingBuildPlan,SiteArchetype,SiteBuildPhase,SiteModule} from '../site-modules/types'

export type SectionId = 'hero' | 'journeys' | 'about' | 'pricing' | 'testimonials' | 'faq' | 'contact'
export type HeroBlockId = 'kicker' | 'title' | 'subtitle' | 'cta'

export type TripItem = {
  id: string
  place: string
  name: string
  details: string
  alt: string
  body: string
  imageIndex: number
}

export type PricingPlan = {
  id: string
  name: string
  price: string
  cadence: string
  description: string
  features: string[]
  cta: string
  highlighted?: boolean
}

export type TestimonialItem = {
  id: string
  quote: string
  author: string
  role: string
}

export type FaqItem = {
  id: string
  question: string
  answer: string
}

export type SitePage = {
  id: string
  name: string
  slug: string
  sections: SectionId[]
  moduleId?: string
}

export type ScrollAnimationType = 'none' | 'fade-up' | 'fade-in' | 'zoom-in' | 'slide-left' | 'parallax' | 'genie-scroll' | 'scroll-video'
export type ScrollBehavior = 'in-out' | 'once'
export type HoverEffectType = 'none' | 'lift' | 'scale' | 'glow' | 'tilt' | 'shimmer'
export type ShaderType = 'none' | 'wave' | 'water' | 'ripple' | 'aurora'
export type ShaderTrigger = 'always' | 'hover'
export type ShaderSpeed = 'slow' | 'medium' | 'fast'

export type ElementAnimation = {
  scroll?: ScrollAnimationType
  scrollMode?: ScrollBehavior
  hover?: HoverEffectType
  shader?: ShaderType
  shaderTrigger?: ShaderTrigger
  shaderIntensity?: number
  shaderSpeed?: ShaderSpeed
}

export type ElementStyle = {
  /** Generated role versus explicit editor selection; no derived pixel values stored. */
  colorSource?: 'preview-role' | 'owner'
  /** Explicit owner-selected context policy; absent means preserve existing styling. */
  contrastMode?: ContextContrastMode
  color?: string
  backgroundColor?: string
  fontFamily?: string
  fontSource?: 'google-selected'
  fontSize?: string
  fontWeight?: string
  fontStyle?: 'normal' | 'italic'
  textTransform?: 'none' | 'uppercase' | 'lowercase' | 'capitalize'
  letterSpacing?: string
  lineHeight?: string
  opacity?: string
  filter?: string
  aspectRatio?: string
  objectFit?: 'cover' | 'contain'
  padding?: string
  margin?: string
  minHeight?: string
  borderRadius?: string
  textAlign?: 'left' | 'center' | 'right'
  gridColumns?: '1' | '2' | '3'
  width?: string
  height?: string
  transform?: string
  animation?: ElementAnimation
}

export type MediaOverride = {
  src: string
  kind: 'image' | 'video'
  poster?: string
}

export type Site = {
  title: string
  subtitle: string
  accent: string
  compact: boolean
  about: boolean
  sections: SectionId[]
  heroOrder: HeroBlockId[]
  journeys: TripItem[]
  pricing?: PricingPlan[]
  testimonials?: TestimonialItem[]
  faq?: FaqItem[]
  pages?: SitePage[]
  activePageId?: string
  textOverrides: Record<string, string>
  styles: Record<string, ElementStyle>
  mediaOverrides: Record<string, MediaOverride>
  linkOverrides?: Record<string, string>
  footerSocialLinks?: FooterSocialLink[]
  hiddenElements?: Record<string, string[]>
  logo?: SiteLogo | null
  branding?: SiteBranding
  modules?: SiteModule[]
  buildPhase?: SiteBuildPhase
  archetype?: SiteArchetype
  buildPlan?: PendingBuildPlan
  sourceKind?: 'axiom.local-text-site.v1' | 'ourstudio.blog.v1' | 'axiom.local-preview.v2'
  previewArt?: import('../initialPreviewArt').PreviewArt
  previewCopyKind?: import('../previewStarterCopy').PreviewCopyKind
  previewLayout?: {architectural:boolean;horizontal:boolean;cinematic:boolean}
  previewComposition?: 'complete-v1'|'complete-v2'
  dojoIntent?: import('../generalDojoGraph').GoalScope
  previewGraph?: import('../initialPreviewGraph').PreviewGraphNode[]
  neoTechnique?:NeoTechnique
  previewVisual?: import('../initialPreviewVisual').PreviewVisual
  generatedComponents?:ComponentPlacement[]
}

export type SelectedElement = {
  id: string
  tag: string
  label: string
  kind: 'text' | 'media' | 'container'
  text: string
  color: string
  backgroundColor: string
  src?: string
  mediaKind?: 'image' | 'video'
}

export type Version = { site: Site; label: string; time?: string; published?: boolean; elementGraph?: import('../elementGraph').ElementGraphReference; capabilityBindings?: import('../capabilityInstallFlow').CapabilityBindings }
export type VisualABTest = {
  targetId: string
  targetLabel: string
  batch: number
  selected?: 'A' | 'B'
}
