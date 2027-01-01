/** Known constant adapter errors can be reported without leaking arbitrary
 * transport, source, credential, or user content through a worker exception. */
const reviewedMessages=new Set([
 'Stale graph or creation path collision.',
 'Select an exact first source range of the existing component importer.',
 'Importer first range is not safe for an additive re-export.',
 'Typed component model goal not admitted.',
 'Neo source failed independent typed-contract verification.',
 'Owner or source scope changed. No candidate adopted.',
 'Owner or operation scope changed. No candidate adopted.',
 'Matrix draft changed. No parent candidate adopted.',
 'Matrix draft changed. Replan the exact operation; no candidate adopted.',
 'Reviewed Matrix revision changed. Replan the exact operation. No worker assigned.',
 'Source scope changed; candidate rejected.',
 'Graph operation receipt checkpoint readback differs.',
])
export function safeGraphOperationBlocker(error:unknown):string|null{
 return error instanceof Error&&reviewedMessages.has(error.message)?error.message:null
}
