import {buildDependencyMap} from '../../dependencyMap'
import {validResponsiveEvidence} from '../../responsiveVerification'
import {canonicalJson} from '../../releaseProtocol'
import type {PublishLocalFix,PublishModalProps} from './publishModalTypes'
export function proposedPlatformLink(name:string):string {
  return name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64).replace(/-+$/g,'')
}

/** Project identity proposal, never a reservation or a category-derived name. */
export function publishIdentity({site,projectName}:Pick<PublishModalProps,'site'|'projectName'>){
  // This is a proposal, not an available/reserved URL. A project category or
  // version label is never public identity. Unknown names remain editable blanks.
  const actualName=(value:string|undefined)=>{const name=value?.trim().replace(/\s+/g,' ')??'';return name&&!/^untitled project$/i.test(name)&&!/\(suggested\)$/i.test(name)?name:''}
  const releaseName=actualName(site.textOverrides.brand)||actualName(site.logo?.kind==='custom'?site.logo.text:undefined)||actualName(projectName)||actualName(site.title)
  const displayName=releaseName||'Site name needed'
  const defaultSlug=proposedPlatformLink(releaseName)
 return {releaseName,displayName,defaultSlug}
}
/** Dependency and rendered-response qualification (design-217/design-224);
 * no provider access or promotion authority is granted by computing this gate. */
export function publishQualification({site,versionSnapshot,responsiveEvidence,capabilityBlockedReason,authUser}:Pick<PublishModalProps,'site'|'versionSnapshot'|'responsiveEvidence'|'capabilityBlockedReason'|'authUser'>,slug:string){
  // Local snapshot release gate: no static or responsive success is inferred from UI state.
  const responsiveVerified = validResponsiveEvidence(site, responsiveEvidence)
  const releaseCompiled = !capabilityBlockedReason && responsiveVerified && site.buildPhase==='compiled' && !!versionSnapshot && canonicalJson(versionSnapshot.site)===canonicalJson(site) && buildDependencyMap(site, undefined, responsiveEvidence).compiled
  const releaseBlock = site.buildPhase!=='compiled' ? 'The website plan must be completed before release.' : capabilityBlockedReason || (!responsiveVerified ? 'Responsive layout must pass the rendered browser check for this exact version.' : !versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site) ? 'The exact saved revision is unavailable.' : !releaseCompiled ? 'This version has unresolved dependency errors. Fix them before publishing.' : '')

  const localLogo=site.logo?.kind==='upload'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(site.logo.src)?site.logo.src:null
  const siteWordmark=site.logo?.kind==='custom'?site.logo.text:site.textOverrides.brand
  const slugValid=/^[a-z0-9][a-z0-9_-]{0,63}$/.test(slug)
  const checks={compiled:releaseCompiled,responsive:responsiveVerified,signedIn:Boolean(authUser),reason:releaseBlock}
  const localFix:PublishLocalFix|undefined=site.buildPhase!=='compiled'?'plan':capabilityBlockedReason?'dependencies':!responsiveVerified?'responsive':!versionSnapshot||canonicalJson(versionSnapshot.site)!==canonicalJson(site)?'revision':!releaseCompiled?'dependencies':undefined
 return {responsiveVerified,releaseCompiled,releaseBlock,localLogo,siteWordmark,slugValid,checks,localFix}
}
