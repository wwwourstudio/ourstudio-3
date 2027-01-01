import type {WorkspaceComposerSelectionScope} from './WorkspaceEditingComposer'
/** Existing scoped selection chips and explicit staged-media placement controls. */
export function WorkspaceComposerSelection({builderComposerLocked,selectedItems,pendingAttachment,selected,focusSelectedItem,setContextMenu,removeSelectedItem,setToolsOpen,toolsOpen,clearSelection,editMode,applyMediaFile,setPendingAttachment,setEditMode,setEditDirty,setNotice}:WorkspaceComposerSelectionScope){
 return (
            <fieldset disabled={builderComposerLocked} className="contents">
            {(selectedItems.length > 0 || pendingAttachment) && (
              <div className="flex flex-wrap items-center gap-1.5 border-b border-white/[0.06] px-2.5 py-2">
                {selectedItems.map(item => {
                  const isActive = item.id === selected?.id
                  return (
                    <span
                      key={item.id}
                      className={`inline-flex max-w-full items-center gap-1 rounded-lg py-1 pr-1 pl-2 text-[11px] font-medium transition-colors duration-150 ${
                        isActive ? 'bg-white/[0.12] text-white' : 'bg-white/[0.06] text-white/80 hover:bg-white/[0.09]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => focusSelectedItem(item.id)}
                        title={`Inspect ${item.label}`}
                        className="inline-flex min-w-0 items-center gap-1.5 text-left"
                      >
                        <span className="shrink-0 font-mono text-[10px] text-white/60">&lt;{item.tag}&gt;</span>
                        <span className="truncate">{item.label}</span>
                      </button>
                      {isActive && selectedItems.length === 1 && <button type="button" aria-label={`Actions for ${item.label}`} aria-haspopup="menu" onClick={event => {
                        const box=event.currentTarget.getBoundingClientRect()
                        setContextMenu({x:box.left,y:box.bottom,elementId:item.id})
                      }} className="inline-flex size-6 shrink-0 items-center justify-center rounded text-white/70 hover:bg-white/10 "><span aria-hidden="true">···</span></button>}
                      <button
                        type="button"
                        onClick={() => removeSelectedItem(item.id)}
                        aria-label={`Remove ${item.label} scope`}
                        title={`Remove ${item.label}`}
                        className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-white/60 transition-colors duration-150 hover:bg-white/[0.14] hover:text-white"
                      >
                        <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m6 6 12 12M18 6 6 18" />
                        </svg>
                      </button>
                    </span>
                  )
                })}
                {selectedItems.length === 1 && (
                  <button
                    type="button"
                    onClick={() => setToolsOpen(prev => !prev)}
                    aria-expanded={toolsOpen}
                    aria-controls="studio-element-inspector"
                    aria-label={toolsOpen ? 'Hide element tools' : 'Show element tools'}
                    title={toolsOpen ? 'Hide element tools' : 'Show element tools'}
                    className={`ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium transition-colors duration-150 ${
                      toolsOpen
                        ? 'bg-white/[0.16] text-white'
                        : 'bg-white/[0.06] text-white/75 hover:bg-white/[0.11] hover:text-white'
                    }`}
                  >
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4" />
                    </svg>
                    <span>Tools</span>
                    <svg
                      aria-hidden="true"
                      width="11"
                      height="11"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`transition-transform duration-200 ${toolsOpen ? 'rotate-180' : ''}`}
                    >
                      <path d="m18 15-6-6-6 6" />
                    </svg>
                  </button>
                )}
                {selectedItems.length > 1 && (
                  <button
                    type="button"
                    onClick={clearSelection}
                    title="Clear all selected elements (Esc)"
                    className="ml-auto shrink-0 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[10px] font-medium text-muted/70 transition-colors duration-150 hover:bg-white/[0.08] hover:text-white"
                  >
                    Clear
                  </button>
                )}
                {pendingAttachment && (
                  <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-white/[0.06] py-1 pr-1 pl-2 text-[11px] text-ink">
                    <span className="truncate">{pendingAttachment.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        if (selected && (selected.kind === 'media' || selected.id === 'section-hero')) {
                          applyMediaFile(selected.id === 'section-hero' ? 'hero-img' : selected.id, pendingAttachment.file)
                          setPendingAttachment(null)
                          return
                        }
                        if (editMode) {
                          applyMediaFile('hero-img', pendingAttachment.file)
                          setPendingAttachment(null)
                          return
                        }
                        setEditMode(true)
                        setEditDirty(false)
                        setNotice(`Edit mode on — click Apply to hero or pick an image to place ${pendingAttachment.name}.`)
                      }}
                      className="shrink-0 whitespace-nowrap rounded-md bg-white/[0.1] px-1.5 py-0.5 text-[10px] font-medium text-white transition-colors duration-150 hover:bg-white/[0.18]"
                    >
                      {selected && (selected.kind === 'media' || selected.id === 'section-hero')
                        ? `Use on ${selected.label}`
                        : editMode
                          ? 'Apply to hero'
                          : 'Apply in Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingAttachment(null)}
                      aria-label={`Remove ${pendingAttachment.name}`}
                      title="Remove attachment"
                      className="inline-flex size-5 shrink-0 items-center justify-center rounded-md text-muted/70 transition-colors duration-150 hover:bg-white/[0.12] hover:text-white"
                    >
                      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m6 6 12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </span>
                )}
              </div>
            )}
            </fieldset>
 )
}
