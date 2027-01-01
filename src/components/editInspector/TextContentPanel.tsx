import type {InspectorPanelContext} from './useInspectorModel'

type Props=Pick<InspectorPanelContext,'draftText'|'isButton'|'isPlainText'|'onCommitText'|'onPreviewText'|'selected'|'setDraftText'|'sourceEdit'|'tab'|'textTimerRef'>

export function TextContentPanel({draftText,isButton,isPlainText,onCommitText,onPreviewText,selected,setDraftText,sourceEdit,tab,textTimerRef}:Props){
  return <>
        {tab === 'content' && (isPlainText || isButton) && (
          <textarea
            aria-label={`Edit text for ${selected.label}`}
            value={draftText}
            rows={selected.tag === 'h1' || selected.tag === 'p' ? 2 : 1}
            onChange={e => {
              const nextVal = e.target.value
              setDraftText(nextVal)
              if(sourceEdit)return
              onPreviewText(selected.id, nextVal)
              if (textTimerRef.current) window.clearTimeout(textTimerRef.current)
              textTimerRef.current = window.setTimeout(() => {
                onCommitText(selected.id, nextVal)
              }, 380)
            }}
            onBlur={() => {
              if(sourceEdit)return
              if (textTimerRef.current) {
                window.clearTimeout(textTimerRef.current)
                textTimerRef.current = null
              }
              if (draftText !== selected.text) onCommitText(selected.id, draftText)
            }}
            onKeyDown={e => {
              if(sourceEdit)return
              if (e.key === 'Enter' && !e.shiftKey && selected.tag !== 'h1') {
                e.preventDefault()
                if (textTimerRef.current) {
                  window.clearTimeout(textTimerRef.current)
                  textTimerRef.current = null
                }
                if (draftText !== selected.text) onCommitText(selected.id, draftText)
              }
            }}
            placeholder="Edit text…"
            className="w-full resize-none rounded-xl bg-white/[0.04] px-3 py-2 text-[12px] leading-relaxed text-white outline-none transition-colors duration-150 placeholder:text-muted/50 focus-visible:bg-white/[0.06] "
          />
        )}

        {sourceEdit&&tab==='content'&&sourceEdit.text&&<button type="button" disabled={!sourceEdit.canPrepare(draftText)} onMouseDown={e=>e.preventDefault()} onClick={()=>onCommitText(selected.id,draftText)} className="rounded-lg border border-line px-3 py-1.5 disabled:opacity-40">Prepare change with Dojo</button>}
  </>
}
