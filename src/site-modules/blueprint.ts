import type {AiModuleBlueprint} from '../aiClient'
import {slugifyPage} from '../pageSlug'
import type {SiteModule} from './types'
import {createDefaultModule} from './defaults'
import {normalizeModule} from './model'

export function convertModuleBlueprint(
  bp: AiModuleBlueprint,
): SiteModule {
  const base = createDefaultModule(bp.type, bp.name)
  const items = Array.isArray(bp.items) ? bp.items.slice(0, 6) : []

  if (base.data.kind === 'store') {
    const products = items.length > 0
      ? items.map((item, idx) => {
          const numericPrice = Number(String(item.price || '').replace(/[^0-9.]/g, ''))
          return {
            id: slugifyPage(item.id || item.title || `prod-${idx + 1}`),
            name: String(item.title || `Item ${idx + 1}`).slice(0, 60),
            category: String(item.category || 'Featured').slice(0, 28),
            price: Number.isFinite(numericPrice) && numericPrice > 0 ? Math.round(numericPrice) : 48 + idx * 24,
            description: String(item.summary || item.body || '').slice(0, 180),
            badge: item.badge ? String(item.badge).slice(0, 20) : undefined,
            imageIndex: (idx % 3) + 1,
            inStock: true,
          }
        })
      : base.data.products
    const categories = Array.isArray(bp.categories) && bp.categories.length > 0
      ? Array.from(new Set(['All', ...bp.categories.map(c => c.slice(0, 28))]))
      : Array.from(new Set(['All', ...products.map(p => p.category)]))
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      currency: bp.currency || '$',
      shippingNote: bp.shippingNote || base.data.shippingNote,
      checkoutMode: bp.checkoutMode === 'inquiry' ? 'inquiry' : 'cart',
      categories,
      products,
    }
  } else if (base.data.kind === 'blog') {
    const posts = items.length > 0
      ? items.map((item, idx) => ({
          id: slugifyPage(item.id || item.title || `post-${idx + 1}`),
          title: String(item.title || `Article ${idx + 1}`).slice(0, 100),
          category: String(item.category || 'Guides').slice(0, 28),
          author: String(item.meta ? item.meta.split('·')[0].trim() : 'Editorial Team').slice(0, 40) || 'Editorial Team',
          date: 'May 2026',
          readTime: '4 min read',
          excerpt: String(item.summary || '').slice(0, 180),
          body: String(item.body || item.summary || '').slice(0, 800),
          featured: idx === 0,
          imageIndex: (idx % 3) + 1,
        }))
      : base.data.posts
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      categories: Array.from(new Set(['All', ...posts.map(p => p.category)])),
      authors: Array.from(new Set(posts.map(p => p.author))),
      posts,
    }
  } else if (base.data.kind === 'booking') {
    const services = items.length > 0
      ? items.map((item, idx) => ({
          id: slugifyPage(item.id || item.title || `svc-${idx + 1}`),
          name: String(item.title || `Session ${idx + 1}`).slice(0, 60),
          duration: String(item.meta || '45 min').slice(0, 24),
          price: String(item.price || 'Free').slice(0, 24),
          provider: String(item.category || 'Specialist').slice(0, 32),
          description: String(item.summary || '').slice(0, 180),
        }))
      : base.data.services
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      services,
    }
  } else if (base.data.kind === 'services') {
    const practiceAreas = items.length > 0
      ? items.map((item, idx) => ({
          id: slugifyPage(item.id || item.title || `area-${idx + 1}`),
          title: String(item.title || `Service ${idx + 1}`).slice(0, 60),
          summary: String(item.summary || '').slice(0, 180),
          details: String(item.body || item.summary || '').slice(0, 360),
          lead: String(item.meta || 'Senior Partner').slice(0, 40),
        }))
      : base.data.practiceAreas
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      practiceAreas,
    }
  } else if (base.data.kind === 'app-workspace') {
    const wsItems = items.length > 0
      ? items.map((item, idx) => ({
          id: slugifyPage(item.id || item.title || `item-${idx + 1}`),
          title: String(item.title || `Task ${idx + 1}`).slice(0, 80),
          status: (idx === 2 ? 'Done' : idx === 1 ? 'Review' : 'Active') as 'Active' | 'Review' | 'Done',
          tag: String(item.category || 'General').slice(0, 24),
          meta: String(item.meta || 'This week').slice(0, 28),
        }))
      : base.data.items
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      items: wsItems,
    }
  } else if (base.data.kind === 'pricing' && items.length > 0) {
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      plans: items.slice(0, 3).map((item, idx) => ({
        id: slugifyPage(item.id || item.title || `plan-${idx + 1}`),
        name: String(item.title || `Plan ${idx + 1}`).slice(0, 40),
        price: String(item.price || '$49').slice(0, 20),
        cadence: String(item.meta || 'per month').slice(0, 28),
        description: String(item.summary || '').slice(0, 140),
        features: ['Full access included', 'Priority email support', 'Cancel anytime'],
        cta: 'Get started',
        highlighted: idx === 1,
      })),
    }
  } else if (base.data.kind === 'faq' && items.length > 0) {
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
      items: items.slice(0, 6).map((item, idx) => ({
        id: slugifyPage(item.id || `faq-${idx + 1}`),
        question: String(item.title || `Question ${idx + 1}`).slice(0, 140),
        answer: String(item.summary || item.body || '').slice(0, 360),
      })),
    }
  } else if (base.data.kind === 'newsletter') {
    base.data = {
      ...base.data,
      heading: bp.heading || base.data.heading,
      subtitle: bp.subtitle || base.data.subtitle,
    }
  }

  return normalizeModule({
    ...base,
    name: bp.name || base.name,
    slug: bp.slug || base.slug,
  })
}
