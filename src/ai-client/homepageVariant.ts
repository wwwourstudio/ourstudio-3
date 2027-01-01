import type {ElementStyle,Site} from '../builderData'
import {isHexColor} from './aiColor'
import type {AiHomepageVariant,AiModuleBlueprint} from './aiTypes'
export async function buildHomepageSiteFromVariant(
  variant: AiHomepageVariant,
  brandName: string,
  archetype?: import('../modules').SiteArchetype,
  plan?: import('../modules').PendingBuildPlan,
): Promise<Site> {
  const safeAccent = isHexColor(variant.swatch) ? variant.swatch : '#e6f66a'
  const styles: Record<string, ElementStyle> = {}
  if (isHexColor(variant.bodyBg)) styles.body = { backgroundColor: variant.bodyBg }
  if (isHexColor(variant.headerBg)) {
    styles.header = { backgroundColor: variant.headerBg }
    styles.footer = { backgroundColor: variant.headerBg }
  }
  if (isHexColor(variant.heroBg)) styles['section-hero'] = { backgroundColor: variant.heroBg }

  return {
    title: (variant.heroTitle || brandName || 'Built with clarity.').slice(0, 140),
    subtitle: (variant.heroSubtitle || 'Designed cleanly around your audience.').slice(0, 260),
    accent: safeAccent,
    compact: Boolean(variant.compact),
    about: false,
    sections: ['hero'],
    heroOrder: ['kicker', 'title', 'subtitle', 'cta'],
    journeys: [],
    pages: [{ id: 'home', name: 'Home', slug: 'home', sections: ['hero'] }],
    activePageId: 'home',
    textOverrides: {
      brand: (brandName || 'STUDIO').toUpperCase().slice(0, 32),
      'footer-brand': (brandName || 'STUDIO').toUpperCase().slice(0, 32),
      'hero-kicker': (variant.heroKicker || 'Welcome').slice(0, 60),
      'hero-cta': (variant.heroCta || 'Explore').slice(0, 36),
      ...(variant.headerCta ? { 'header-cta': variant.headerCta.slice(0, 32) } : {}),
      ...(variant.footerTagline ? { 'footer-tagline': variant.footerTagline.slice(0, 90) } : {}),
    },
    styles,
    mediaOverrides: {},
    modules: [],
    archetype,
    buildPhase: 'awaiting-homepage-ab',
    buildPlan: plan,
  }
}

export async function convertBlueprintToModule(bp:AiModuleBlueprint):Promise<import('../site-modules/types').SiteModule>{
  const {convertModuleBlueprint}=await import('../site-modules/blueprint')
  return convertModuleBlueprint(bp)
}
