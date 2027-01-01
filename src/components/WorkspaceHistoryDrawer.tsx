import type {Version} from '../builderData'
import {Icon} from './Icon'
import type {User} from 'firebase/auth'
import type {OwnerSourceDiagnostics} from '../ownerSourceDiagnostics'
import {useProtectedHistory} from '../useProtectedHistory'
import {ProtectedHistoryEntries} from './ProtectedHistoryEntries'

type Props={historyOpen:boolean;onClose:()=>void}&({mode:'site';versions:Version[];current:number;onRollback:(index:number)=>void;onPublish:(version:Version,index:number)=>void}|{mode:'protected';user:User;diagnostics:OwnerSourceDiagnostics|null})

/** Version history UI. Publication decisions remain with owner-scoped caller. */
export function WorkspaceHistoryDrawer(props:Props){
 const {historyOpen,onClose}=props,protectedMode=props.mode==='protected'
 const source=useProtectedHistory(protectedMode?props.user:null,historyOpen,protectedMode?props.diagnostics:null)
 const count=protectedMode?source.history?.sections.reduce((n,s)=>n+s.records.length,0)??0:props.versions.length
 return <>
    <div
      aria-hidden={!historyOpen}
      onClick={() => onClose()}
      className={`fixed inset-0 z-40 bg-black/55 backdrop-blur-[1px] transition-opacity duration-200 ${historyOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    />
    <aside
      aria-label="History changelog"
      aria-hidden={!historyOpen}
      inert={!historyOpen}
      className={`fixed inset-y-0 right-0 z-50 flex w-[min(92vw,372px)] flex-col border-l border-line bg-panel shadow-2xl transition-transform duration-200 ease-out ${historyOpen ? 'translate-x-0' : 'pointer-events-none translate-x-full'}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Icon name="history" size={16} />
          <h2 className="text-sm font-semibold text-white">History changelog</h2>
          <span className="rounded-md bg-raised px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-muted">
            {count}
          </span>
        </div>
        <button
          type="button"
          onClick={() => onClose()}
          aria-label="Close history changelog"
          className="inline-flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-raised hover:text-white"
        >
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {protectedMode?<ProtectedHistoryEntries history={source.history} loading={source.loading} error={source.error} onRefresh={source.refresh}/>:<ol className="relative space-y-3 before:absolute before:top-3 before:bottom-3 before:left-[11px] before:w-px before:bg-line">
          {props.versions
            .map((version, index) => ({ version, index }))
            .reverse()
            .map(({ version, index }) => {
              const isCurrent = index === props.current
              return (
                <li key={index} className="relative pl-7">
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 left-1.5 size-2.5 rounded-full border-2 border-panel ${isCurrent ? 'bg-white' : version.published ? 'bg-sky-400' : 'bg-line'}`}
                  />
                  <div className={`rounded-xl p-3 transition-colors ${isCurrent ? 'bg-white/[0.08]' : 'bg-white/[0.035] hover:bg-white/[0.06]'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[11px] font-bold text-white">V{index + 1}</span>
                        {isCurrent && (
                          <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-black">
                            Current
                          </span>
                        )}
                        {version.published && (
                          <span title="Local legacy release flag; check Published links for server-confirmed state" className="rounded bg-white/[0.12] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/80">
                            Marked
                          </span>
                        )}
                      </div>
                      {version.time && (
                        <time className="tabular-nums text-[10px] text-muted">{version.time}</time>
                      )}
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink wrap-break-word">{version.label}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => props.onRollback(index)}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] px-2.5 text-[11px] font-medium text-ink transition-colors hover:bg-white/[0.13] hover:text-white disabled:opacity-35"
                      >
                        <Icon name="history" size={12} />
                        <span>{isCurrent ? 'Active' : 'Roll back'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={version.site.buildPhase === 'awaiting-clarification'}
                        onClick={() => props.onPublish(version,index)}
                        className="inline-flex h-7 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white px-2.5 text-[11px] font-semibold text-black transition-colors hover:bg-white/90"
                      >
                        <Icon name="globe" size={12} />
                        <span>Publish</span>
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
        </ol>}
      </div>
    </aside>
 </>
}
