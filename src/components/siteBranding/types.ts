import type {Site} from '../../builderData'
import type {BrandParameterDraft} from '../../brandKitParameters'
import type {LogoPairRequest} from '../../logoStudio'

export type BrandingTabId = 'parameters' | 'identity' | 'logo' | 'colors' | 'fonts' | 'buttons' | 'layout'

export type SiteBrandingCardProps = {
  site: Site
  initialTab?: BrandingTabId
  onPreviewSite: (next: Site | null) => void
  onCommitSite: (next: Site, label: string, detail?: string) => void
  onGenerateLogoPair: (request: LogoPairRequest) => void
  onUploadLogo: (file: File, signal:AbortSignal) => void
  onResetLogo: () => void
  onExportStatus?: (msg: string) => void
  onClose: () => void
  scopeKey?: string
  onApplyParameters?: (base: Site, draft: BrandParameterDraft) => Promise<boolean>
}

export function pickBrandingProps<T,K extends keyof T>(context:T,...keys:K[]):Pick<T,K>{
  return Object.fromEntries(keys.map(key=>[key,context[key]])) as Pick<T,K>
}
