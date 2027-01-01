import type {AdvisoryResponse,LocalPlanBinding} from '../plannerContract'
import type {FaqItem,PricingPlan,SectionId,TestimonialItem} from '../builderData'
import type {FollowUpOption} from '../followUps'
export type AiStylePatch = {
  id: string
  color?: string
  backgroundColor?: string
  fontSize?: string
  fontWeight?: string
  padding?: string
  borderRadius?: string
  textAlign?: 'left' | 'center' | 'right'
  gridColumns?: '1' | '2' | '3'
}

export type AiSitePatch = {
  title?: string
  subtitle?: string
  accent?: string
  compact?: boolean
  addSections?: Array<'about' | 'pricing' | 'testimonials' | 'faq'>
  removeSections?: Array<'about' | 'pricing' | 'testimonials' | 'faq'>
  addPage?: {
    name: string
    slug: string
    sections: SectionId[]
  }
  textOverrides?: Array<{ id: string; text: string }>
  styleOverrides?: AiStylePatch[]
  pricingPlans?: PricingPlan[]
  testimonials?: TestimonialItem[]
  faqItems?: FaqItem[]
}

export type AiEditVariant = {
  title: string
  summary: string
  swatch?: string
  patch: AiSitePatch
}

export type ClarifyingQuestion = {
  question: string
  options: string[]
}

export type AiEditResult = {
  reply: string
  steps: string[]
  thoughts: string[]
  clarifyingQuestions: ClarifyingQuestion[]
  variantA: AiEditVariant
  variantB: AiEditVariant
  followUps: FollowUpOption[]
}

export type AiImagePairResponse = {
  a: { title: string; prompt: string; src: string }
  b: { title: string; prompt: string; src: string }
  aspectRatio: '16:9' | '4:3' | '1:1'
  batch: number
}

export type AiLeafFixResponse = {
  explanation: string
  patch: AiSitePatch
}

export type AiModuleBlueprintItem = {
  id?: string
  title: string
  category?: string
  price?: string
  meta?: string
  summary: string
  body?: string
  badge?: string
}

export type AiModuleBlueprint = {
  type: import('../modules').ModuleType
  name: string
  slug: string
  heading: string
  subtitle: string
  items?: AiModuleBlueprintItem[]
  shippingNote?: string
  checkoutMode?: 'cart' | 'inquiry'
  currency?: string
  categories?: string[]
}

export type AiHomepageVariant = {
  title: string
  summary: string
  swatch: string
  heroKicker: string
  heroTitle: string
  heroSubtitle: string
  heroCta: string
  headerCta?: string
  footerTagline?: string
  bodyBg?: string
  headerBg?: string
  heroBg?: string
  compact?: boolean
}

export type AiPlanReviewPayload = {
  title: string
  summary: string
  scopeItems: Array<{ label: string; detail: string }>
  plannedSteps: string[]
}

export type AiPlanResponse =
  | AdvisoryResponse
  | (Extract<AdvisoryResponse,{stage:'planning-complete'}>&{localBinding:LocalPlanBinding})
  | {
      stage: 'clarify'
      reply: string
      archetype?: import('../modules').SiteArchetype
      questions: ClarifyingQuestion[]
    }
  | {
      stage: 'plan-review'
      reply: string
      archetype?: import('../modules').SiteArchetype
      brandName?: string
      planReview: AiPlanReviewPayload
    }
  | {
      stage: 'homepage-ab'
      reply: string
      archetype?: import('../modules').SiteArchetype
      brandName?: string
      variantA: AiHomepageVariant
      variantB: AiHomepageVariant
    }
  | {
      stage: 'add-module'
      reply: string
      module: AiModuleBlueprint
    }
