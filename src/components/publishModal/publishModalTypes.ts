import type {User} from 'firebase/auth'
import type {Site,Version} from '../../builderData'
import type {ResponsiveEvidence} from '../../responsiveVerification'
import type {DomainFormDraft,DomainConnectionUI} from '../DomainChoicePanel'
export type PublishLocalFix='plan'|'responsive'|'dependencies'|'revision'
export type ConfirmedLink={project:string;owner:string;index:number;identity:string;url:string;slug:string}
export type PublishModalProps={
  open: boolean
  startInConnections?:boolean
  returnFocus?:()=>HTMLElement|null
  projectName: string
  projectId: string
  hasPublishedRevision?:boolean
  versionIndex: number
  versionLabel: string
  versionSnapshot?:Version
  site: Site
  responsiveEvidence?: ResponsiveEvidence | null
  capabilityBlockedReason?: string
  domainDraft?:DomainFormDraft
  onDomainDraftChange?:(draft:DomainFormDraft)=>void
  domainIntegration?:DomainConnectionUI
  authUser: User | null
  exporting: boolean
  onClose: () => void
  onSignIn: () => Promise<void>
  onFixLocal?: (kind:PublishLocalFix)=>void
  onDownloadHtml: () => Promise<void>
  onPublished: (slug: string, url: string) => void
  onProgress?: (phase: 'idle' | 'publishing' | 'confirmed', completion?:number) => void
  onUnpublished?: (slug: string) => void
}
