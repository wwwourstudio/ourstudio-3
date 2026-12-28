import { AnimatedSiteMenu } from './AnimatedSiteMenu'
import { useEffect, useState, type RefObject } from 'react'
import type { User } from 'firebase/auth'
import type { ProjectRecord } from '../projectStorage'
import { listPublishedSites, type PublishedSiteSummary } from '../cloudProjects'
import { BrandLogo } from './BrandLogo'
import { Icon } from './Icon'
import { AccountSettingsMenu } from './AccountSettingsMenu'
import type { AccountViewId } from '../dependencyMap'

export type BuilderHeaderProps = {
  projectsRef: RefObject<HTMLDivElement | null>
  accountRef: RefObject<HTMLDivElement | null>
  activeProject: ProjectRecord
  activeProjectId: string
  projects: ProjectRecord[]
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
  publishProgress?: 'idle' | 'publishing' | 'confirmed'
  onOpenAccount: (view: AccountViewId) => void
  getAdminToken?:()=>Promise<string>
  onOpenPrivateAdmin?:()=>void
  onOpenDepMapAccount: () => void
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
  onOpenAccount,
  getAdminToken,onOpenPrivateAdmin,
  onOpenDepMapAccount,
  onSignIn,
  onSignOut,
}: BuilderHeaderProps) {
  const [liveOwner, setLiveOwner] = useState<string | null>(null)
  const [liveLinks, setLiveLinks] = useState<PublishedSiteSummary[]>([])
  const [liveStatus, setLiveStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  useEffect(() => {
    if (!projectsOpen || !authUser) {
      setLiveOwner(null)
      setLiveLinks([])
      setLiveStatus('idle')
      return
    }
    let active = true
    setLiveOwner(authUser.uid)
    setLiveLinks([])
    setLiveStatus('loading')
    void listPublishedSites(authUser).then(links => {
      if (active) { setLiveLinks(links); setLiveStatus('ready') }
    }).catch(() => {
      if (active) { setLiveLinks([]); setLiveStatus('error') }
    })
    return () => { active = false }
  }, [projectsOpen, authUser])

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line p-2.5 sm:gap-3 sm:p-3">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <button type="button" onClick={onHome} aria-label="OurStudio home" className="shrink-0 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><BrandLogo className="[&>span]:hidden sm:[&>span]:inline" /></button>
        <span className="text-lg text-muted" aria-hidden="true">
          /
        </span>
        <div ref={projectsRef} className="relative min-w-0">
          <button
            type="button"
            className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-md text-left font-medium text-white hover:text-accent"
            onClick={() => {
              setProjectsOpen(open => !open)
              setRenamingActiveProject(false)
              setEditingProjectName('')
            }}
            aria-expanded={projectsOpen}
            aria-controls="studio-projects-panel"
            aria-label={`${activeProject.name} site switcher`}
          >
            <span className="truncate text-[12px]">{activeProject.name}</span>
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
                  <span className="text-[10px] text-muted/60 tabular-nums">V{currentVersionIndex + 1}</span>
                </div>
                {renamingActiveProject ? (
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
                      className="h-7 min-w-0 flex-1 rounded-md border border-line bg-shell px-2 text-[12px] font-medium text-white outline-none placeholder:text-muted/50 focus-visible:ring-1 focus-visible:ring-white/40"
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
                    <span className="min-w-0 flex-1 truncate text-[12px] font-semibold text-white">{activeProject.name}</span>
                    <div className="flex shrink-0 items-center gap-0.5"><button
                      type="button"
                      onClick={() => {
                        setEditingProjectName(activeProject.name)
                        setRenamingActiveProject(true)
                      }}
                      title="Rename active site"
                      aria-label="Rename active site"
                      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-medium text-muted transition-colors hover:bg-white/10 hover:text-white"
                    >
                      <Icon name="pencil" size={11} />
                      <span>Edit</span>
                    </button>
                    {onOpenSiteConnections&&<button type="button" title="Site connections" aria-label="Site connections" onClick={()=>{setProjectsOpen(false);onOpenSiteConnections()}} className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><Icon name="settings" size={14}/></button>}
                    </div>
                  </div>
                )}
              </div>
              <div className="mb-1.5 flex items-center justify-between px-1">
                <span className="text-[10px] font-semibold tracking-wider text-muted/75 uppercase">In progress</span>
                <span className="text-[10px] text-muted/60 tabular-nums">{projects.length} editable</span>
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
                        <div className="truncate text-[12px] font-medium">{proj.name}</div>
                        <div className="text-[10px] text-muted/65 tabular-nums">
                          V{proj.current + 1} · {proj.versions.length}{' '}
                          {proj.versions.length === 1 ? 'version' : 'versions'}
                        </div>
                      </button>
                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteProject(proj.id)}
                          title={`Delete ${proj.name}`}
                          aria-label={`Delete ${proj.name}`}
                          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted/60 hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Icon name="trash" size={12} />
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="mt-2 border-t border-white/[0.07] pt-2">
                <div className="mb-1 flex items-center justify-between px-1">
                  <span className="text-[10px] font-semibold tracking-wider text-muted/75 uppercase">Published</span>
                  <span className="text-[10px] text-muted/60">Live links</span>
                </div>
                {!authUser ? (
                  <p className="px-2 py-1.5 text-[11px] text-muted/75">Sign in to view your live links.</p>
                ) : liveOwner !== authUser.uid || liveStatus === 'loading' ? (
                  <p role="status" className="px-2 py-1.5 text-[11px] text-muted/75">Checking live links…</p>
                ) : liveStatus === 'error' ? (
                  <p role="status" className="px-2 py-1.5 text-[11px] text-muted/75">Live links unavailable. Reopen to retry.</p>
                ) : liveStatus === 'ready' && liveLinks.length === 0 ? (
                  <p className="px-2 py-1.5 text-[11px] text-muted/75">No published links yet.</p>
                ) : liveStatus === 'ready' ? (
                  <div className="max-h-36 space-y-1 overflow-y-auto">
                    {liveLinks.map(item => (
                      <a key={item.slug} href={item.url} target="_blank" rel="noreferrer" className="flex min-h-9 items-center gap-2 rounded-lg px-2 py-1.5 text-muted hover:bg-white/[0.06] hover:text-white">
                        <span className="min-w-0 flex-1"><span className="block truncate text-[12px] font-medium">{item.title}</span><span className="block truncate text-[10px] text-muted/65">{item.versionLabel} · {item.updatedAtLabel}</span></span>
                        <Icon name="globe" size={14} />
                        <span className="text-[10px]">Open</span>
                      </a>
                    ))}
                  </div>
                ) : null}
                <p className="px-2 pt-1 text-[10px] leading-relaxed text-muted/65">Editing a project does not update its live link until published.</p>
              </div>
              <div className="mt-2 border-t border-line pt-2">
                <button
                  type="button"
                  onClick={onCreateProject}
                  className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-md bg-white px-2.5 text-[11px] font-semibold text-black hover:bg-white/90"
                >
                  <Icon name="plus" size={14} />
                  <span>Create new</span>
                </button>
              </div>
              <button type="button" onClick={onExportPrivateBackup} className="mt-1.5 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-muted hover:bg-raised hover:text-white">Export private project backup</button>
              {onImportPrivateBackup && <label className="mt-1.5 flex cursor-pointer w-full rounded-lg px-2 py-1.5 text-[11px] text-muted hover:bg-raised hover:text-white">Import private project into this account<input type="file" accept=".json,application/json" className="sr-only" onChange={e=>{const f=e.target.files?.[0];if(f)onImportPrivateBackup(f);e.target.value=''}} /></label>}
              <button
                type="button"
                onClick={() => {
                  setProjectsOpen(false)
                  onOpenHistory()
                }}
                className="mt-1.5 flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[11px] text-muted transition-colors hover:bg-raised hover:text-white"
              >
                <Icon name="history" size={13} />
                <span>Open history changelog</span>
              </button>
            </AnimatedSiteMenu>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2.5 rounded-lg">
        <AccountSettingsMenu accountRef={accountRef} authUser={authUser} accountOpen={accountOpen} setAccountOpen={setAccountOpen} cloudStatus={cloudStatus} getAdminToken={getAdminToken} onOpenPrivateAdmin={onOpenPrivateAdmin} onOpenAccount={onOpenAccount} onSignIn={onSignIn} onSignOut={onSignOut} onOpenDepMapAccount={onOpenDepMapAccount} onOpenHistory={onOpenHistory} onOpenPublish={onOpenPublish} versionLabel={`V${currentVersionIndex+1}`} />
        <button
          type="button"
          onClick={onOpenPublish}
          title="Publish live preview link or download HTML"
          aria-label="Publish site"
          aria-busy={publishProgress === 'publishing'}
          disabled={publishProgress === 'publishing'}
          className="relative isolate inline-flex min-h-11 items-center gap-2 overflow-hidden rounded-lg border-0 bg-white/5 px-3 text-[14px] font-bold text-muted transition-colors hover:bg-white/10 hover:text-white sm:px-4"
        >
          {publishProgress === 'publishing' && <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 bg-white/[0.05] transition-[width] duration-300 motion-reduce:transition-none" style={{width:`${publishCompletion*100}%`}} />}
          <Icon name={publishProgress === 'confirmed' ? 'check' : 'globe'} size={16} />
          <span>{publishProgress === 'publishing' ? 'Publishing…' : publishProgress === 'confirmed' ? 'Published' : 'Publish'}</span>
        </button>
      </div>
    </header>
  )
}
