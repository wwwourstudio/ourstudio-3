/** No qualified Dojo text transformation runtime. Keep the original draft untouched. */
export function PromptAssistActions({hasText}:{hasText:boolean}){
 if(!hasText)return null
 return <details className="min-w-0 text-[10px] text-white/55"><summary className="cursor-pointer min-h-7 inline-flex items-center">Prompt tools</summary><div className="flex flex-wrap gap-2 items-center"><button type="button" disabled title="Dojo prompt rewrite is not qualified" className="rounded border border-white/10 px-2 py-1.5 opacity-45">Rewrite prompt</button><button type="button" disabled title="Dojo prompt expansion is not qualified" className="rounded border border-white/10 px-2 py-1.5 opacity-45">Expand prompt</button></div><p>Unavailable until Dojo is qualified. Your original text stays unchanged.</p></details>
}
