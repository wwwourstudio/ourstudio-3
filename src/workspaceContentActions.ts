import type {RefObject} from 'react'
import {normalizeSite,getActivePage,getElementLabel,defaultPricing,defaultTestimonials,defaultFaq,sectionLabels,type Site,type SectionId,type SelectedElement,type ElementStyle} from './builderData'
import {setElementHidden,deleteOwnedElement} from './elementVisibility'

type ContentActionScope={
 siteRef:RefObject<Site>
 currentRef:RefObject<number>
 commitSite:(next:Site,label:string,source:string)=>void
 setNotice:(notice:string)=>void
 setNoticeUndoIndex:(index:number|null)=>void
 setSelectedItems:(items:SelectedElement[])=>void
}

/** Shared content-edit commands read the current draft and commit through the caller's owner/revision boundary. */
export function workspaceContentActions({siteRef,currentRef,commitSite,setNotice,setNoticeUndoIndex,setSelectedItems}:ContentActionScope){
  function addJourneyCard() {
    const currentSite = siteRef.current
    const idx = currentSite.journeys.length + 1
    const newId = `trip-${Date.now().toString(36)}`
    const imageIndex = ((currentSite.journeys.length) % 3) + 1
    const nextTrip = {
      id: newId,
      place: 'NORWAY',
      name: `New Journey ${idx}`,
      details: '5 days · Expedition',
      alt: 'Scenic mountain journey landscape',
      body: 'Explore quiet valleys, alpine passes, and coastal trails with local guides.',
      imageIndex,
    }
    commitSite({ ...currentSite, journeys: [...currentSite.journeys, nextTrip] }, `Added ${nextTrip.name}`, 'Layout')
    setNotice(`Added ${nextTrip.name}.`)
  }

  function duplicateJourneyCard(tripId: string) {
    const currentSite = siteRef.current
    const idx = currentSite.journeys.findIndex(t => t.id === tripId)
    if (idx === -1) return
    const source = currentSite.journeys[idx]
    const copyId = `${tripId}-copy-${Date.now().toString(36).slice(-3)}`
    const copy = { ...source, id: copyId, name: `${source.name} Copy` }
    const nextJourneys = [...currentSite.journeys]
    nextJourneys.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, journeys: nextJourneys }, `Duplicated ${source.name}`, 'Layout')
    setNotice(`Duplicated ${source.name}.`)
  }

  function deleteJourneyCard(tripId: string) {
    const currentSite = siteRef.current
    if (currentSite.journeys.length <= 1) return
    const target = currentSite.journeys.find(t => t.id === tripId)
    const nextJourneys = currentSite.journeys.filter(t => t.id !== tripId)
    commitSite({ ...currentSite, journeys: nextJourneys }, `Deleted ${target?.name ?? 'card'}`, 'Layout')
    setSelectedItems([])
    setNotice(`Deleted ${target?.name ?? 'card'}.`)
  }

  function addPricingPlan() {
    const currentSite = normalizeSite(siteRef.current)
    const plans = currentSite.pricing ?? defaultPricing
    const newId = `tier-${Date.now().toString(36)}`
    const nextPlan = {
      id: newId,
      name: `Tier ${plans.length + 1}`,
      price: '$2,400',
      cadence: 'per guest',
      description: 'Flexible itinerary tailored to your group with full guide support.',
      features: ['Dedicated local guide', 'Curated lodging', 'Daily trail breakfast'],
      cta: 'Reserve spot',
    }
    commitSite({ ...currentSite, pricing: [...plans, nextPlan] }, `Added ${nextPlan.name}`, 'Layout')
    setNotice(`Added ${nextPlan.name}.`)
  }

  function duplicatePricingPlan(planId: string) {
    const currentSite = normalizeSite(siteRef.current)
    const plans = currentSite.pricing ?? defaultPricing
    const idx = plans.findIndex(p => p.id === planId)
    if (idx === -1) return
    const source = plans[idx]
    const copy = { ...source, id: `${planId}-copy-${Date.now().toString(36).slice(-3)}`, name: `${source.name} Copy`, highlighted: false }
    const nextPlans = [...plans]
    nextPlans.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, pricing: nextPlans }, `Duplicated ${source.name}`, 'Layout')
    setNotice(`Duplicated ${source.name}.`)
  }

  function deletePricingPlan(planId: string) {
    const currentSite = normalizeSite(siteRef.current)
    const plans = currentSite.pricing ?? defaultPricing
    if (plans.length <= 1) return
    const target = plans.find(p => p.id === planId)
    commitSite({ ...currentSite, pricing: plans.filter(p => p.id !== planId) }, `Deleted ${target?.name ?? 'tier'}`, 'Layout')
    setSelectedItems([])
    setNotice(`Deleted ${target?.name ?? 'tier'}.`)
  }

  function addTestimonial() {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.testimonials ?? defaultTestimonials
    const newId = `quote-${Date.now().toString(36)}`
    const nextItem = {
      id: newId,
      quote: 'Every detail felt effortless—from the trail rhythm to the places we stayed each night.',
      author: 'New Guest',
      role: 'Traveler',
    }
    commitSite({ ...currentSite, testimonials: [...items, nextItem] }, 'Added testimonial', 'Layout')
    setNotice('Added testimonial.')
  }

  function duplicateTestimonial(tid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.testimonials ?? defaultTestimonials
    const idx = items.findIndex(t => t.id === tid)
    if (idx === -1) return
    const source = items[idx]
    const copy = { ...source, id: `${tid}-copy-${Date.now().toString(36).slice(-3)}` }
    const nextItems = [...items]
    nextItems.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, testimonials: nextItems }, `Duplicated quote from ${source.author}`, 'Layout')
    setNotice(`Duplicated quote from ${source.author}.`)
  }

  function deleteTestimonial(tid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.testimonials ?? defaultTestimonials
    if (items.length <= 1) return
    const target = items.find(t => t.id === tid)
    commitSite({ ...currentSite, testimonials: items.filter(t => t.id !== tid) }, `Deleted quote from ${target?.author ?? 'guest'}`, 'Layout')
    setSelectedItems([])
    setNotice('Deleted testimonial.')
  }

  function addFaqItem() {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.faq ?? defaultFaq
    const newId = `faq-${Date.now().toString(36)}`
    const nextItem = {
      id: newId,
      question: 'What is included with every booking?',
      answer: 'Local guides, all lodging, trail meals, and ground transfers during the trip are included.',
    }
    commitSite({ ...currentSite, faq: [...items, nextItem] }, 'Added FAQ item', 'Layout')
    setNotice('Added FAQ item.')
  }

  function duplicateFaqItem(fid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.faq ?? defaultFaq
    const idx = items.findIndex(f => f.id === fid)
    if (idx === -1) return
    const source = items[idx]
    const copy = { ...source, id: `${fid}-copy-${Date.now().toString(36).slice(-3)}`, question: `${source.question} (Copy)` }
    const nextItems = [...items]
    nextItems.splice(idx + 1, 0, copy)
    commitSite({ ...currentSite, faq: nextItems }, 'Duplicated FAQ item', 'Layout')
    setNotice('Duplicated FAQ item.')
  }

  function deleteFaqItem(fid: string) {
    const currentSite = normalizeSite(siteRef.current)
    const items = currentSite.faq ?? defaultFaq
    if (items.length <= 1) return
    commitSite({ ...currentSite, faq: items.filter(f => f.id !== fid) }, 'Deleted FAQ item', 'Layout')
    setSelectedItems([])
    setNotice('Deleted FAQ item.')
  }

  function deletePageSection(secId: SectionId) {
    const currentSite = normalizeSite(siteRef.current)
    const page = getActivePage(currentSite)
    if (page.sections.length <= 1) return
    const nextSections = page.sections.filter(id => id !== secId)
    const nextPages = (currentSite.pages ?? []).map(p => (p.id === page.id ? { ...p, sections: nextSections } : p))
    commitSite(
      {
        ...currentSite,
        pages: nextPages,
        sections: nextSections,
        about: secId === 'about' ? false : currentSite.about,
      },
      `Removed ${sectionLabels[secId]} section`,
      'Layout',
    )
    setSelectedItems([])
    setNotice(`Removed ${sectionLabels[secId]} section.`)
  }

  function setDraftElementVisibility(id: string, hidden: boolean) {
    const currentSite = normalizeSite(siteRef.current)
    const next = setElementHidden(currentSite, getActivePage(currentSite).id, id, hidden)
    if (!next) { setNotice('This element cannot be changed in the current page.'); return }
    const undoIdx = currentRef.current
    const label = `${hidden ? 'Hidden' : 'Shown'} ${getElementLabel(id)}`
    commitSite(next, label, 'Layout')
    setNoticeUndoIndex(undoIdx)
    setNotice(hidden ? label + ' — content retained in the draft.' : label)
    if (hidden) setSelectedItems([])
  }

  function deleteContextElement(id: string) {
    const currentSite = normalizeSite(siteRef.current)
    const next = deleteOwnedElement(currentSite, getActivePage(currentSite).id, id)
    if (!next) { setNotice('Cannot safely delete a shared, linked or unsupported element.'); return }
    const undoIdx = currentRef.current
    commitSite(next, `Deleted ${getElementLabel(id)}`, 'Layout')
    setNoticeUndoIndex(undoIdx)
    setSelectedItems([])
  }

  function resetElementGeometry(id: string) {
    const currentSite = siteRef.current
    const existing = currentSite.styles[id]
    if (!existing) return
    const nextStyle: ElementStyle = { ...existing }
    delete nextStyle.width
    delete nextStyle.height
    delete nextStyle.transform
    const nextStyles = { ...currentSite.styles }
    if (Object.keys(nextStyle).length === 0) {
      delete nextStyles[id]
    } else {
      nextStyles[id] = nextStyle
    }
    commitSite({ ...currentSite, styles: nextStyles }, `Reset size & position for #${id}`, 'Layout')
    setNotice('Reset size and position.')
  }

  return {addJourneyCard,duplicateJourneyCard,deleteJourneyCard,addPricingPlan,duplicatePricingPlan,deletePricingPlan,addTestimonial,duplicateTestimonial,deleteTestimonial,addFaqItem,duplicateFaqItem,deleteFaqItem,deletePageSection,setDraftElementVisibility,deleteContextElement,resetElementGeometry}
}
