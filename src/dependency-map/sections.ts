import type {SectionId,SitePage} from '../builderData'
import type {DepNode} from './types'
import type {DependencyContext} from './context'
import {buildHeroSection} from './section-hero'
import {buildJourneysSection} from './section-journeys'
import {buildAboutSection} from './section-about'
import {buildContactSection,buildPricingSection,buildTestimonialsSection,buildFaqSection} from './section-support'

export function buildSectionNode(ctx:DependencyContext,page:SitePage,sec:SectionId):DepNode {
  switch(sec){
    case 'hero':return buildHeroSection(ctx,page)
    case 'journeys':return buildJourneysSection(ctx,page)
    case 'about':return buildAboutSection(ctx,page)
    case 'contact':return buildContactSection(ctx,page)
    case 'pricing':return buildPricingSection(ctx,page)
    case 'testimonials':return buildTestimonialsSection(ctx,page)
    default:return buildFaqSection(ctx,page,sec)
  }
}
