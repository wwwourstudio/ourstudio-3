import { hiddenOnPage } from './elementVisibility'
import { buildElementGraph } from './elementGraph'
import { graphSelectionShape } from './selectedElementRole'
import { getActivePage, type Site, type SelectedElement } from './builderData'

// A literal replacement is an editor action. Never infer copy, target a
// different selection, or consume an open-ended request as an instruction.
export function literalCopyProposal(site: Site, selection: SelectedElement[], prompt: string) {
  const match = /^(?:please )?(?:set|change|update) (?:the )?(?:(?:hero )?(headline|title|subtitle)|selected text) to (?:"([^"\n]+)"|“([^“”\n]+)”)[.!]?$/i.exec(prompt)
  if (!match || selection.length > 1) return null
  const text = (match[2] ?? match[3]).trim()
  if (!text || text.length > 500) return null
  const id = match[1] ? (match[1].toLowerCase() === 'subtitle' ? 'hero-subtitle' : 'hero-title') : selection[0]?.id
  if (!id || !['hero-title','hero-subtitle','about-body','footer-tagline'].includes(id)) return null
  if (selection.length && (selection[0].id !== id || selection[0].kind !== 'text')) return null
  const page = getActivePage(site)
  if (page.moduleId || hiddenOnPage(site, page.id).includes(id)) return null
  return { id, text }
}

// DOM-based qualification remains the owning Dojo's independent check. Workers
// have no document; they may propose only the pure literal and page scope.
export function previewCopyEdit(site:Site,selection:SelectedElement[],prompt:string){
  const edit=literalCopyProposal(site,selection,prompt)
  if(!edit||graphSelectionShape(buildElementGraph(site),edit.id,getActivePage(site).id)?.kind!=='text')return null
  return edit
}
