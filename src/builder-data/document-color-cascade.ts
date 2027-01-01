import type {Site,ElementStyle} from './site-types'
import {getReadableTextColor} from './render-style'

export function documentColorCascade(site:Site){
  const colorFor = (style?: ElementStyle) =>
    style?.contrastMode ? undefined : style?.color ?? (style?.backgroundColor ? getReadableTextColor(style.backgroundColor) : undefined)
  const bodyColor = colorFor(site.styles.body)
  const mainColor = colorFor(site.styles.main)
  const headerColor = colorFor(site.styles.header)
  const journeysColor = colorFor(site.styles['section-journeys']) ?? mainColor ?? bodyColor
  const contactColor = colorFor(site.styles['section-contact']) ?? mainColor ?? bodyColor
  const aboutColor = colorFor(site.styles['section-about']) ?? mainColor ?? bodyColor
  const pricingColor = colorFor(site.styles['section-pricing']) ?? mainColor ?? bodyColor
  const testimonialsColor = colorFor(site.styles['section-testimonials']) ?? mainColor ?? bodyColor
  const faqColor = colorFor(site.styles['section-faq']) ?? mainColor ?? bodyColor
  const heroColor = colorFor(site.styles['section-hero'])

  const cascadeRules = [
    headerColor ? `header nav a{color:${headerColor}}` : '',
    journeysColor ? `[data-section-id=journeys] .section-label,[data-section-id=journeys] h2,[data-section-id=journeys] .all{color:${journeysColor}}` : '',
    aboutColor ? `[data-section-id=about] .section-label,[data-section-id=about] h2,[data-section-id=about] p{color:${aboutColor}}` : '',
    contactColor ? `[data-section-id=contact] h2,[data-section-id=contact] p{color:${contactColor}}` : '',
    pricingColor ? `#pricing .section-label,#pricing h2,#pricing .sub{color:${pricingColor}}` : '',
    testimonialsColor ? `#testimonials .section-label,#testimonials h2{color:${testimonialsColor}}` : '',
    faqColor ? `#faq .section-label,#faq h2{color:${faqColor}}` : '',
    heroColor ? `.hero .kicker,.hero h1,.hero .intro{color:${heroColor}}` : '',
  ].filter(Boolean).join('')

  return cascadeRules
}
