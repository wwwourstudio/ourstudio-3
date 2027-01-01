/** Exact implementation source references for the site capability registry. */
export const siteCapabilitySources={
  'site-shell': ['src/builder-data/document-renderer.ts:documentFor','src/site-modules/lifecycle.ts:attachModuleToSite'],
  'store': ['src/site-modules/types.ts:StoreModuleData','src/site-modules/model.ts:defaultCapabilitiesFor','src/site-modules/renderer.ts:renderModulePageHtml','src/site-modules/render-commerce.ts:renderCommerceModule','src/site-modules/preview-script.ts:MODULES_PREVIEW_SCRIPT','src/site-modules/lifecycle.ts:attachModuleToSite/cascadeDeleteModule'],
  'booking': ['src/site-modules/types.ts:BookingModuleData','src/site-modules/model.ts:defaultCapabilitiesFor','src/site-modules/renderer.ts:renderModulePageHtml','src/site-modules/render-interactive.ts:renderInteractiveModule','src/site-modules/preview-script.ts:MODULES_PREVIEW_SCRIPT','src/site-modules/lifecycle.ts:attachModuleToSite/cascadeDeleteModule'],
  'contact': ['src/builder-data/document-renderer.ts:documentFor footer #contact','src/builder-data/document-context.ts:linkAttrs','src/site-modules/render-interactive.ts:services intake preview','src/site-modules/preview-script.ts:MODULES_PREVIEW_SCRIPT'],
} as const
