import type {FaqItem,PricingPlan} from '../builderData'

export type ModuleType =
  | 'store'
  | 'blog'
  | 'booking'
  | 'services'
  | 'app-workspace'
  | 'newsletter'
  | 'pricing'
  | 'faq'

export type SiteArchetype =
  | 'store'
  | 'blog'
  | 'law-firm'
  | 'web-app'
  | 'booking'
  | 'portfolio'
  | 'services'

export type SiteBuildPhase =
  | 'awaiting-clarification'
  | 'awaiting-homepage-ab'
  | 'local-preview'
  | 'compiled'

export type PendingBuildPlan = {
  originalPrompt: string
  archetype: SiteArchetype
  brandName: string
  answers: Array<{ question: string; answer: string }>
  chosenHomepage?: 'A' | 'B'
}

export type ModuleOwnedKeys = {
  pageIds: string[]
  sectionIds: string[]
  textKeys: string[]
  styleKeys: string[]
  mediaKeys: string[]
  hookIds: string[]
}

export type StoreProduct = {
  id: string
  name: string
  category: string
  price: number
  description: string
  badge?: string
  imageIndex: number
  inStock: boolean
}

export type StoreModuleData = {
  kind: 'store'
  heading: string
  subtitle: string
  currency: string
  shippingNote: string
  checkoutMode: 'cart' | 'inquiry'
  categories: string[]
  products: StoreProduct[]
}

export type BlogPost = {
  id: string
  title: string
  category: string
  author: string
  date: string
  readTime: string
  excerpt: string
  body: string
  featured?: boolean
  imageIndex: number
}

export type BlogModuleData = {
  kind: 'blog'
  authoring?: 'owner-authored'
  heading: string
  subtitle: string
  categories: string[]
  authors: string[]
  posts: BlogPost[]
}

export type BookingService = {
  id: string
  name: string
  duration: string
  price: string
  provider: string
  description: string
}

export type BookingModuleData = {
  kind: 'booking'
  heading: string
  subtitle: string
  timezone: string
  services: BookingService[]
  timeSlots: string[]
}

export type ServiceArea = {
  id: string
  title: string
  summary: string
  details: string
  lead: string
}

export type ServicesModuleData = {
  kind: 'services'
  heading: string
  subtitle: string
  intakeHeading: string
  practiceAreas: ServiceArea[]
  team: Array<{ id: string; name: string; role: string; bio: string }>
  caseHighlights: Array<{ id: string; metric: string; label: string }>
}

export type WorkspaceItem = {
  id: string
  title: string
  status: 'Active' | 'Review' | 'Done'
  tag: string
  meta: string
}

export type AppWorkspaceModuleData = {
  kind: 'app-workspace'
  heading: string
  subtitle: string
  metrics: Array<{ label: string; value: string; note: string }>
  filters: string[]
  items: WorkspaceItem[]
  onboardingSteps: string[]
}

export type NewsletterModuleData = {
  kind: 'newsletter'
  heading: string
  subtitle: string
  cadence: string
  placeholder: string
  buttonLabel: string
}

export type PricingModuleData = {
  kind: 'pricing'
  heading: string
  subtitle: string
  plans: PricingPlan[]
}

export type FaqModuleData = {
  kind: 'faq'
  heading: string
  subtitle: string
  items: FaqItem[]
}

export type ModuleData =
  | StoreModuleData
  | BlogModuleData
  | BookingModuleData
  | ServicesModuleData
  | AppWorkspaceModuleData
  | NewsletterModuleData
  | PricingModuleData
  | FaqModuleData

export type SiteModule = {
  id: string
  type: ModuleType
  name: string
  slug: string
  rootPageId: string
  capabilities: string[]
  ownedKeys: ModuleOwnedKeys
  data: ModuleData
}
