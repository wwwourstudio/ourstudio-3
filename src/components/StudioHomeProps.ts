import type {ReactNode} from 'react'
import type {User} from 'firebase/auth'
import type {AccountViewId} from '../dependencyMap'
import type {ProjectRecord} from '../projectStorage'
export type StudioHomeProps={
  readOnlyPreview?:boolean
  interactivePreview?:boolean
  initialDraft?:{text:string;attachment?:File}
  onInitialDraftConsumed?:()=>void
  previewFeedback?:ReactNode
  routeScene?:'loading'|'entering'|'settled'
  routeParticlePulse?:number
  onStart: (prompt: string, attachment?: File) => void
  onResume?: () => void
  planning?: ReactNode
  onImport?: (file: File) => void
  importError?: string
  projects: ProjectRecord[]
  onOpenProject:(id:string, prompt?:string, attachment?:File)=>void
  onRenameProject:(id:string,name:string)=>Promise<void>
  onCreateNew:()=>void
  authUser:User|null
  accountDialogOpen?:boolean
  onOpenAccount:(view?:AccountViewId)=>void
  getAdminToken?:()=>Promise<string>
  onOpenPrivateAdmin?:()=>void
  showAdminMode?:boolean
  onOpenDepMapAccount?:()=>void
  onSignOut:()=>void
  cloudStatus?:'idle'|'syncing'|'synced'|'error'
  busy?:boolean
  planningAttachment?:string
  onRemovePlanningAttachment?:()=>void
}
