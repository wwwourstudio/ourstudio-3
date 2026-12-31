import {projectDisplayName} from '../projectDisplayName'
import {OWNER_LOCAL_ONLY} from '../localOnlyMode'
import { AnimatedSiteMenu } from './AnimatedSiteMenu'
import { type RefObject } from 'react'
import type { User } from 'firebase/auth'
import { firebaseTarget } from '../firebase'
import type { ProjectRecord } from '../projectStorage'
import type {SYSTEM_PROJECT_ID} from '../protectedSystemProject'
export type ProtectedHeaderProject={id:typeof SYSTEM_PROJECT_ID;name:'OurStudio';protected:true}
type HeaderProject=ProjectRecord|ProtectedHeaderProject
const displayName=(project:HeaderProject)=>'protected' in project?project.name:projectDisplayName(project)
import { BrandLogo } from './BrandLogo'
import { Icon } from './Icon'
import { AccountSettingsMenu } from './AccountSettingsMenu'
import type { AccountViewId } from '../dependencyMap'

export type BuilderHeaderProps = {
  projectsRef: RefObject<HTMLDivElement | null>
  accountRef: RefObject<HTMLDivElement | null>
  activeProject: HeaderProject
  activeProjectId: string
  projects: HeaderProject[]
  currentVersionIndex: number
  projectsOpen: boolean
  setProjectsOpen: (updater: boolean | ((open: boolean) => boolean)) => void
  renamingActiveProject: boolean
  setRenamingActiveProject: (next: boolean) => void
  editingProjectName: string
  setEditingProjectName: (next: string) => void
  onRenameActiveProject: (name: string) => void
  onSwitchProject: (id: string) => void
  onDeleteProject: (id: string) => void
  onCreateProject: () => void
  onHome: () => void
  onOpenHistory: () => void
  onExportPrivateBackup: () => void
  onImportPrivateBackup?: (file: File) => void
  authUser: User | null
  accountOpen: boolean
  setAccountOpen: (updater: boolean | ((open: boolean) => boolean)) => void
  cloudStatus: 'idle' | 'syncing' | 'synced' | 'error'
  onOpenPublish: () => void
  onOpenSiteConnections?: () => void
  publishCompletion?:number
  publishDisabled?:boolean
  publishProgress?: 'idle' | 'publishing' | 'confirmed'
  onOpenAccount: (view: AccountViewId) => void
  getAdminToken?:()=>Promise<string>
  onOpenPrivateAdmin?:()=>void
  showAdminMode?:boolean
  protectedProject?:boolean
  onOpenAdmin?:()=>void
  onOpenDepMapAccount: () => void
  onReplayTour?: () => void
  onSignIn: () => void
  onSignOut: () => void
}

export function BuilderHeader({
  projectsRef,
  accountRef,
  activeProject,
  activeProjectId,
  projects,
  currentVersionIndex,
  projectsOpen,
  setProjectsOpen,
  renamingActiveProject,
  setRenamingActiveProject,
  editingProjectName,
  setEditingProjectName,
  onRenameActiveProject,
  onSwitchProject,
  onDeleteProject,
  onCreateProject,
  onHome,
  onOpenHistory,
  onExportPrivateBackup,
  onImportPrivateBackup,
  authUser,
  accountOpen,
  setAccountOpen,
  cloudStatus,
  onOpenPublish,
  onOpenSiteConnections,
  publishProgress = 'idle',
  publishCompletion=0,
  publishDisabled=false,
  onOpenAccount,
  getAdminToken,onOpenPrivateAdmin,showAdminMode=false,protectedProject=false,onOpenAdmin,
  onOpenDepMapAccount,
  onReplayTour,
  onSignIn,
  onSignOut,
}: BuilderHeaderProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line p-2.5 sm:gap-3 sm:p-3">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <button type="button" onClick={onHome} aria-label="OurStudio home" className="shrink-0 rounded-lg text-left "><BrandLogo className="[&>span]:hidden sm:[&>span]:inline" /></button>
        <span className="shrink-0 text-lg text-muted" aria-hidden="true">
          /
        </span>
        <div ref={projectsRef} className="relative min-w-0">
          <button
            type="button"
            className="flex min-h-11 w-full min-w-0 max-w-full items-center gap-1.5 rounded-md text-left font-medium text-white hover:text-accent"
            onClick={() => {
              setProjectsOpen(open => !open)
              setRenamingActiveProject(false)
              setEditingProjectName('')
            }}
            aria-expanded={projectsOpen}
            aria-controls="studio-projects-panel"
            aria-label={`${displayName(activeProject)} site switcher`}
            title={displayName(activeProject)}
          >
            <span className="min-w-0 flex-1 truncate text-[12px]">{displayName(activeProject)}</span>
            <Icon name="chevron" size={15} />
          </button>
          <AnimatedSiteMenu open={projectsOpen}
              id="studio-projects-panel"
              label="Sites"
              onEscape={()=>{setProjectsOpen(false);projectsRef.current?.querySelector<HTMLButtonElement>('button[aria-controls="studio-projects-panel"]')?.focus()}}
              className="fixed inset-x-3 top-[68px] z-50 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-xl bg-[#1a1a1c]/95 p-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl sm:absolute sm:inset-x-auto sm:top-full sm:left-0 sm:mt-2 sm:w-72"
            >
              <div className="mb-2 border-b border-white/[0.06] pb-2">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[10px] font-semibold tracking-wider text-muted/75 uppercase">Active site</span>
                  <span className="text-[10px] text-muted/60 tabular-nums">{protectedProject?'Protected':`V${currentVersionIndex+1}`}</span>
                </div>
                {renamingActiveProject && !protectedProject ? (
                  <form
                    onSubmit={e => {
                      e.preventDefault()
                      onRenameActiveProject(editingProjectName)
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={editingProjectName}
                      onChange={e => setEditingProjectName(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Escape') {
                          setRenamingActiveProject(false)
                          setEditingProjectName('')
                        }
                      }}
                      placeholder="Site name…"
                      aria-label="Edit active site name"
                      className="h-7 min-w-0 flex-1 rounded-md border border-line bg-shell px-2 text-[12px] font-medium text-white outline-none placeholder:text-muted/50 "
                    />
                    <button
                      type="submit"
                      className="h-7 shrink-0 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black hover:bg-white/90"
                    >
                      Save
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.06] px-2 py-1.5">
                    <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-white">{displayName(activeProject)}</span>
                    <div className="flex shrink-0 items-center gap-0.5">{!protectedProject&&<button
                      type="button"
                      onClick={() => {
                        setEditingProjectName(displayName(activeProject))
                        setRenamingActiveProject(true)
                      }}
                      title="Rename active site"
                      aria-label="Rename active site"
                      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Icon name="pencil" size={11} />
                      <span>Edit</span>
                    </button>}
                    {onOpenSiteConnections&&<button type="button" title="Site connections" aria-label="Site connections" onClick={()=>{setProjectsOpen(false);onOpenSiteConnections()}} className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-white/10 hover:text-white "><Icon name="settings" size={14}/></button>}
                    </div>
                  </div>
                )}
              </div>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold tracking-wider text-muted/75 uppercase">My sites</span>
                <span className="text-[10px] text-muted/60 tabular-nums">{projects.filter(p=>!('protected' in p)).length} editable</span>
              </div>
              <div className="max-h-52 space-y-1 overflow-y-auto">
                {projects.map(proj => {
                  const isCurrent = proj.id === activeProjectId
                  return (
                    <div
                      key={proj.id}
                      className={`flex items-center gap-1 rounded-lg px-2 py-1.5 transition-colors ${
                        isCurrent ? 'bg-white/[0.1] text-white' : 'text-muted hover:bg-white/[0.06] hover:text-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSwitchProject(proj.id)}
                        aria-current={isCurrent ? 'true' : undefined}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center gap-2 text-[12px] font-medium"><span className="min-w-0 truncate">{displayName(proj)}</span>{'protected' in proj&&<span className="shrink-0 text-[10px] text-muted">Protected · Super Admin</span>}</div>
                      </button>
                      {!protectedProject&&!('protected' in proj)&&(projects.filter(p=>!('protected' in p)).length > 1 || Boolean(authUser&&'cloudRevision' in proj&&proj.cloudRevision&&firebaseTarget.mode==='staging'&&firebaseTarget.draftStorage==='firebase-owner-direct')) && (
                        <button
                          type="button"
                          onClick={() => onDeleteProject(proj.id)}
                          title={`Delete ${displayName(proj)}`}
                          aria-label={`Delete ${displayName(proj)}`}
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted/60 hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Icon name="trash" size={12} />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
              {!protectedProject&&<div className="mt-2 border-t border-line pt-2">
                <button
                  type="button"
                  onClick={onCreateProject}
                  className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black hover:bg-white/90"
                >
                  <Icon name="plus" size={14} />
                  <span>Create new</span>
                </button>
              </div>}
              {!protectedProject&&<details className="mt-1.5">
                <summary className="cursor-pointer rounded-lg px-2 py-1.5 text-[11px] text-muted hover:bg-raised hover:text-white">Project tools</summary>
                <button type="button" onClick={onExportPrivateBackup} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[11px] text-muted hover:bg-raised hover:text-white">Export backup</button>
                {onImportPrivateBackup && <label className="flex min-h-9 cursor-pointer w-full items-center rounded-lg px-2 text-[11px] text-muted hover:bg-raised hover:text-white">Import backup<input aria-label="Import private project backup" type="file" accept=".json,application/json" className="sr-only" onChange={e=>{const f=e.target.files?.[0];if(f)onImportPrivateBackup(f);e.target.value=''}} /></label>}
                <button type="button" onClick={()=>{setProjectsOpen(false);onOpenHistory()}} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[11px] text-muted hover:bg-raised hover:text-white"><Icon name="history" size={13}/>History changelog</button>
              </details>}
            </AnimatedSiteMenu>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5 rounded-lg">
        
        <AccountSettingsMenu verifiedPlatformAdmin={showAdminMode} accountRef={accountRef} authUser={authUser} accountOpen={accountOpen} setAccountOpen={setAccountOpen} cloudStatus={cloudStatus} getAdminToken={getAdminToken} onOpenPrivateAdmin={onOpenPrivateAdmin} superAdmin={protectedProject} onOpenAdmin={onOpenAdmin} onOpenAccount={onOpenAccount} onSignIn={onSignIn} onSignOut={onSignOut} onOpenDepMapAccount={onOpenDepMapAccount} onOpenHistory={onOpenHistory} onOpenPublish={onOpenPublish} onReplayTour={onReplayTour} versionLabel={protectedProject?undefined:`V${currentVersionIndex+1}`} />
        {!OWNER_LOCAL_ONLY&&<button
          type="button"
          onClick={onOpenPublish}
          title="Publish live preview link or download HTML"
          aria-label="Publish site"
          aria-busy={publishProgress === 'publishing'}
          disabled={publishDisabled||publishProgress === 'publishing'}
          className="relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-lg border-0 bg-white/5 px-3 text-[14px] font-bold text-muted transition-colors hover:bg-white/10 hover:text-white sm:px-4"
        >
          {publishProgress === 'publishing' && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-white/[0.05] transition-[width] duration-300 motion-reduce:transition-none" style={{width:`${publishCompletion*100}%`}} />}
          <Icon name={publishProgress === 'confirmed' ? 'check' : 'globe'} size={16} />
          <span>{publishProgress === 'publishing' ? 'Publishing…' : publishProgress === 'confirmed' ? 'Published' : 'Publish'}</span>
        </button>}
      </div>
    </header>
  )
}
