/** The shared prompt-enhancement affordance. A qualified transformation
 * runtime does not exist yet; exposing an enabled or simulated rewrite would
 * misrepresent its capabilities. This is focusable for the accessible label
 * and status, but cannot submit a form, mutate a draft, or call a service. */
export function PromptAssistActions({hasText}:{hasText:boolean}){
 if(!hasText)return null
 return <button type="button" aria-label="AI enhance prompt" aria-disabled="true" aria-description="Unavailable until Dojo prompt enhancement is qualified. Your draft is unchanged." title="AI prompt enhancement unavailable" className="grid size-8 shrink-0 cursor-not-allowed place-items-center rounded-lg text-white/40 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/70" data-prompt-enhance="unavailable">
   <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l1.9 5.6 5.6 1.9-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9L12 3zM19.5 15v5M17 17.5h5M5 3v4M3 5h4"/>
   </svg>
 </button>
}
