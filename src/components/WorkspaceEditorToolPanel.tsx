import type {Dispatch,SetStateAction,RefObject,ReactNode} from 'react'
import {EditInspector,type SavedElementStyle} from '../EditInspector'
import type {EditInspectorProps} from './editInspector/types'
import {getElementLabel,type Message,type SelectedElement} from '../builderData'
type Set<T>=Dispatch<SetStateAction<T>>
type InspectorProps=Omit<EditInspectorProps,'selected'|'onResetElement'|'onResetGeometry'|'savedStyles'|'onSaveCurrentStyle'|'onApplySavedStyle'|'onDeleteSavedStyle'|'onRemixAB'|'motionScope'>
type Scope={branding:ReactNode;selectedItems:SelectedElement[];selected:SelectedElement|null;lastSingleSelectedRef:RefObject<SelectedElement|null>;toolsOpen:boolean;inspectorProps:InspectorProps;savedElementStyles:SavedElementStyle[];messages:Message[];setSavedElementStyles:Set<SavedElementStyle[]>;persistGuestStyles:(styles:SavedElementStyle[])=>void;setNotice:Set<string>;resetElementOverrides:(id:string)=>void;resetElementGeometry:(id:string)=>void;updateElementStyle:EditInspectorProps['onCommitStyle'];remixElement:(label:string,element:SelectedElement)=>void;motionScope:()=>EditInspectorProps['motionScope']}
/** Existing local editor tools; project scope, authority and edit callbacks stay with the parent. */
export function WorkspaceEditorToolPanel({branding,selectedItems,selected,lastSingleSelectedRef,toolsOpen,inspectorProps,savedElementStyles,messages,setSavedElementStyles,persistGuestStyles,setNotice,resetElementOverrides,resetElementGeometry,updateElementStyle,remixElement,motionScope}:Scope){
 return <div className="os-studio-tools-scroll">{branding}
          {(() => {
            if (selectedItems.length === 1 && selected) {
              lastSingleSelectedRef.current = selected
            }
            const showToolsPanel = selectedItems.length === 1 && Boolean(selected) && toolsOpen
            const inspectorTarget = selectedItems.length === 1 && selected ? selected : lastSingleSelectedRef.current
            if (!inspectorTarget) return null
            return (
              <div
                id="studio-element-inspector"
                aria-hidden={!showToolsPanel}
                inert={!showToolsPanel}
                className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  showToolsPanel ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="min-h-0 overflow-hidden">
                  <EditInspector {...inspectorProps} selected={inspectorTarget}
              onResetElement={() => resetElementOverrides(inspectorTarget.id)}
              onResetGeometry={() => resetElementGeometry(inspectorTarget.id)}
              savedStyles={(() => {
                const seen = new Set<string>()
                const combined: SavedElementStyle[] = []
                const pushUnique = (entry: SavedElementStyle) => {
                  const key = `${entry.title}|${JSON.stringify(entry.style)}`
                  if (seen.has(key)) return
                  seen.add(key)
                  combined.push(entry)
                }
                for (const item of savedElementStyles) {
                  if (item.targetId === inspectorTarget.id) pushUnique(item)
                }
                for (let mi = messages.length - 1; mi >= 0; mi--) {
                  const ab = messages[mi].abChoices
                  if (!ab) continue
                  const sa = ab.a.site.styles[inspectorTarget.id]
                  const sb = ab.b.site.styles[inspectorTarget.id]
                  if (sa && Object.keys(sa).length > 0) {
                    pushUnique({
                      id: `msg-${mi}-${inspectorTarget.id}-a`,
                      targetId: inspectorTarget.id,
                      title: ab.a.title,
                      style: sa,
                      source: 'ab',
                      createdAt: mi,
                    })
                  }
                  if (sb && Object.keys(sb).length > 0) {
                    pushUnique({
                      id: `msg-${mi}-${inspectorTarget.id}-b`,
                      targetId: inspectorTarget.id,
                      title: ab.b.title,
                      style: sb,
                      source: 'ab',
                      createdAt: mi,
                    })
                  }
                }
                return combined.slice(0, 12)
              })()}
              onSaveCurrentStyle={(targetId, label, style) => {
                const count = savedElementStyles.filter(x => x.targetId === targetId && x.source === 'saved').length + 1
                const nextEntry: SavedElementStyle = {
                  id: `saved-${Date.now()}-${targetId}`,
                  targetId,
                  title: `${label.split(' ')[0]} ${count}`,
                  style,
                  source: 'saved',
                  createdAt: Date.now(),
                }
                setSavedElementStyles(prev => {
                  const next = [nextEntry, ...prev].slice(0, 80)
                  try {
                    persistGuestStyles(next)
                  } catch {
                    // Ignore quota errors.
                  }
                  return next
                })
                setNotice(`Saved style for ${label}.`)
              }}
              onApplySavedStyle={(targetId, style, title) => {
                updateElementStyle(targetId, style, `${getElementLabel(targetId)} (${title})`)
              }}
              onDeleteSavedStyle={savedId => {
                setSavedElementStyles(prev => {
                  const next = prev.filter(x => x.id !== savedId)
                  try {
                    persistGuestStyles(next)
                  } catch {
                    // Ignore quota errors.
                  }
                  return next
                })
              }}
              onRemixAB={(targetId, label) => {
                const el = selectedItems.find(item => item.id === targetId) ?? inspectorTarget
                remixElement(label,el)
              }}
              motionScope={motionScope()}

                  />
                </div>
              </div>
            )
          })()}
 </div>
}
