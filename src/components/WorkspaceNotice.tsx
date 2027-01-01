import {Icon} from './Icon'

export function WorkspaceNotice({notice,noticeUndoIndex,onUndo,onDismiss}:{notice:string;noticeUndoIndex:number|null;onUndo:(index:number)=>void;onDismiss:()=>void}){
 return (
    <div role="status" className={notice ? 'os-studio-notice absolute right-3 top-[72px] z-10 flex max-w-[calc(100%-1.5rem)] max-h-[calc(100%-5rem)] overflow-y-auto overscroll-contain items-center gap-2 rounded-xl bg-[#1a1a1c]/95 px-3 py-2 text-xs text-white shadow-[0_14px_40px_rgba(0,0,0,0.62)] backdrop-blur-xl lg:bottom-12 lg:top-auto lg:gap-3 lg:px-4 lg:py-2.5 lg:text-sm' : 'sr-only top-0 left-0'}>
      <span className="min-w-0 break-words">{notice}</span>
      {notice && noticeUndoIndex !== null && (
        <button
          type="button"
          onClick={()=>onUndo(noticeUndoIndex)}
          className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-black hover:bg-white/90"
        >
          Undo
        </button>
      )}
      {notice && <button type="button" aria-label="Dismiss notification" onClick={onDismiss} className="grid size-7 shrink-0 place-items-center rounded-md text-white/65 hover:bg-white/10 hover:text-white "><Icon name="close" size={13}/></button>}
    </div>
 )
}
