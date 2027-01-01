import type {ComponentProps,RefObject} from 'react'
import {ProjectPreviewCanvas} from './ProjectPreviewCanvas'
import {PlanningWorkingMap} from './PlanningWorkingMap'
import {resolveNewerBuiltVersion} from '../revisionCoherence'
import {readSavedTimeline,type GraphTimelineSnapshot} from '../dependencyTimeline'
import {projectDisplayName} from '../projectDisplayName'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import type {ProjectRecord} from '../projectStorage'
import type {Site,Message,Version} from '../builderData'
import type {Set} from '../workspaceComparisonTypes'

type Props={
 hasDraft:boolean;versions:Version[];current:number;messages:Message[];rollbackToVersion:(index:number)=>void;activeProjectId:string
 activeRun:{dependencyTimeline?:GraphTimelineSnapshot}|null;localBuildBusy:boolean;localBuildError:string;planningProgress:ComponentProps<typeof PlanningWorkingMap>['progress']
 abClickSpotlight:{label:string;ids:string[]}|null;abSpotlightTimerRef:RefObject<number|null>;setAbClickSpotlight:Set<{label:string;ids:string[]}|null>;setHoverPreviewSite:Set<Site|null>
 iframeRef:RefObject<HTMLIFrameElement|null>;revision:number;handleIframeLoad:()=>void;activeProject:ProjectRecord;previewSrcDoc:string;device:ComponentProps<typeof ProjectPreviewCanvas>['device'];editMode:boolean
}
/** Ordinary project visual surface. Retain the sandboxed frame and the planning
 * seed escape hatch; the source/owner scope and saved revisions stay outside. */
export function WorkspaceOrdinaryPreview({hasDraft,versions,current,messages,rollbackToVersion,activeProjectId,activeRun,localBuildBusy,localBuildError,planningProgress,abClickSpotlight,abSpotlightTimerRef,setAbClickSpotlight,setHoverPreviewSite,iframeRef,revision,handleIframeLoad,activeProject,previewSrcDoc,device,editMode}:Props){
 if(!hasDraft){
            const newerBuilt = resolveNewerBuiltVersion(versions, current, messages)
            return (
              <div className="relative z-10 flex min-h-0 w-full min-w-0 flex-col gap-2">
                {newerBuilt && (
                  <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-shell/95 px-3 py-2 text-xs text-ink">
                    <span className="min-w-0">Viewing planning seed V{current + 1}. A newer built draft (V{newerBuilt.versionNumber}) is saved in this project.</span>
                    <button
                      type="button"
                      onClick={() => rollbackToVersion(newerBuilt.index)}
                      className="shrink-0 rounded-lg bg-white px-3 py-1.5 text-[11px] font-semibold text-black hover:bg-white/90"
                    >
                      Switch to Draft V{newerBuilt.versionNumber}
                    </button>
                  </div>
                )}
                <PlanningWorkingMap projectId={activeProjectId} revision={current}
                  plan={messages.at(-1)?.localBuildReceipt?undefined:messages.at(-1)?.localBuildPlan}
                  timeline={activeRun?.dependencyTimeline??readSavedTimeline([...messages].reverse().find(m=>m.dependencyTimeline)?.dependencyTimeline)}
                  busy={localBuildBusy} error={localBuildError} progress={planningProgress}/>
              </div>
            )
 }
            const spotlightIds = abClickSpotlight?.ids ?? []
            const activeBadge = abClickSpotlight ? abClickSpotlight.label : null
            const badgeCount = abClickSpotlight ? spotlightIds.length : 0
            return (
              <ProjectPreviewCanvas frameRef={iframeRef} revision={revision} onLoad={handleIframeLoad} title={`${projectDisplayName(activeProject)} website preview`} srcDoc={previewSrcDoc} device={device} editing={editMode} localOnly={OWNER_LOCAL_ONLY}>
                {activeBadge && (
                  <button
                    type="button"
                    onClick={() => {
                      if (abSpotlightTimerRef.current) {
                        window.clearTimeout(abSpotlightTimerRef.current)
                        abSpotlightTimerRef.current = null
                      }
                      setAbClickSpotlight(null)
                      setHoverPreviewSite(null)
                    }}
                    className="os-fade-in absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/80 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur-sm transition-colors hover:border-white/45"
                  >
                    <span className="size-1.5 rounded-full bg-white" aria-hidden="true" />
                    <span>
                      {activeBadge}{badgeCount > 0 ? ` · ${badgeCount} ${badgeCount === 1 ? 'change' : 'changes'}` : ''}
                    </span>
                  </button>
                )}
              </ProjectPreviewCanvas>
            )
}
