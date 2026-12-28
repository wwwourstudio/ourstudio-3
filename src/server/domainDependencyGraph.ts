/** Optional branch: a platform URL can remain live while custom DNS or SSL is pending.
 * All inputs below are server-authoritative receipts from explicitly approved provider ports.
 * No network or payment calls here. The user-facing panel exposes only the next action. */
export const DOMAIN_GRAPH_RECIPE='ourstudio.domain-graph/v1' as const
export type DomainPlan={ownerId:string;projectId:string;hostname:string;targetId:string;artifactDigest:string;mode:'existing'|'purchase'}
export type DomainQuote={quoteId:string;hostname:string;currency:string;registrationMinor:number;renewalMinor:number;years:number;expiresAt:number;registrarId:string}
export type DomainApproval={ownerId:string;projectId:string;hostname:string;quoteId:string;currency:string;registrationMinor:number;renewalMinor:number;years:number;registrantRef:string;renewalConsent:boolean;approvedAt:number;expiresAt:number}
export type RegistrationReceipt={quoteId:string;hostname:string;ownerId:string;projectId:string;registrarId:string;settled:boolean;settledAt:number;registrationMinor:number;currency:string;years:number}
export type DnsPlan={targetId:string;hostname:string;records:Array<{hostname:string;type:'A'|'AAAA'|'CNAME'|'TXT';value:string;purpose:'routing'|'ownership'|'certificate'}>;approvedBy:string}
export type DomainObservation={ownerId:string;projectId:string;hostname:string;targetId:string;ownership:'pending'|'verified'|'failed';dns:'pending'|'routed'|'failed';certificate:'pending'|'active'|'failed';releaseDigest:string|null}
export type DomainState='search-quote'|'confirm-registration'|'registration-pending'|'authorize-dns'|'verify-ownership'|'wait-dns'|'wait-certificate'|'verify-release'|'ready'|'blocked'
export interface RegistrarPort {
  /** Only approved registrar transport; no user-supplied provider URLs. */
  searchQuote(ownerId:string,projectId:string,hostname:string):Promise<DomainQuote|null>
  /** Separate explicitly approved payment/registration, durable idempotency journal,
   * exact registration and renewal quote/term, registrant reference and consent. */
  registerApproved(quote:DomainQuote,approval:DomainApproval):Promise<RegistrationReceipt|null>
}
export interface DomainHostingPort {
  approvedDnsPlan(plan:DomainPlan):Promise<DnsPlan|null>
  /** Existing domain provider-authorized update only, with explicit record diff.
   * No permission for MX, unrelated TXT, nameserver, email or unrelated hosts. */
  observe(plan:DomainPlan):Promise<DomainObservation|null>
}
const hash=(x:unknown)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)
const host=(h:string)=>typeof h==='string'&&h.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(h)
const amount=(x:number)=>Number.isSafeInteger(x)&&x>=0
export const validQuote=(q:DomainQuote|null,p:DomainPlan,now:number):q is DomainQuote=>!!q&&q.hostname===p.hostname&&q.quoteId.length>0&&q.registrarId.length>0&&/^[A-Z]{3}$/.test(q.currency)&&amount(q.registrationMinor)&&amount(q.renewalMinor)&&Number.isSafeInteger(q.years)&&q.years>=1&&q.years<=10&&Number.isSafeInteger(q.expiresAt)&&q.expiresAt>now
export const approvedRegistration=(a:DomainApproval|null,p:DomainPlan,q:DomainQuote,now:number)=>!!a&&a.ownerId===p.ownerId&&a.projectId===p.projectId&&a.hostname===p.hostname&&a.quoteId===q.quoteId&&a.currency===q.currency&&a.registrationMinor===q.registrationMinor&&a.renewalMinor===q.renewalMinor&&a.years===q.years&&typeof a.renewalConsent==='boolean'&&a.registrantRef.length>0&&Number.isSafeInteger(a.approvedAt)&&a.approvedAt<=now&&Number.isSafeInteger(a.expiresAt)&&a.expiresAt>now
/** Least-scope record plan; the server connector computes this from approved host
 * configuration. It is not a generic DNS editing API. */
export function validDnsPlan(d:DnsPlan|null,p:DomainPlan){
  if(!d||d.hostname!==p.hostname||d.targetId!==p.targetId||d.approvedBy!==p.ownerId||!d.records.length)return false
  return d.records.every(r=>typeof r.value==='string'&&r.value.length>0&&r.value.length<=2048&&(
    r.purpose==='routing'&&r.hostname===p.hostname&&['A','AAAA','CNAME'].includes(r.type)||
    r.purpose==='ownership'&&r.type==='TXT'&&(r.hostname===p.hostname||r.hostname==='_hosting-site.'+p.hostname)||
    r.purpose==='certificate'&&r.type==='TXT'&&r.hostname==='_acme-challenge.'+p.hostname))
}
export function domainState(p:DomainPlan,e:{quote?:DomainQuote|null;approval?:DomainApproval|null;registration?:RegistrationReceipt|null;dnsPlan?:DnsPlan|null;observation?:DomainObservation|null},now=Date.now()):DomainState{
  if(!host(p.hostname)||!p.ownerId||!p.projectId||!p.targetId||!hash(p.artifactDigest)||!['existing','purchase'].includes(p.mode))return 'blocked'
  if(p.mode==='purchase'){
    const q=e.quote
    // During registration, expired quotes cannot initiate a new registration. An
    // already-settled exact receipt is retained for reconciliation after expiry.
    const registered=e.registration
    const validationTime=registered?.settled===true?registered.settledAt:now
    if(!Number.isSafeInteger(validationTime)||validationTime>now||validationTime<0)return 'blocked'
    if(!q||!validQuote(q,p,validationTime))return registered?.settled?'blocked':'search-quote'
    if(!approvedRegistration(e.approval??null,p,q,validationTime))return registered?.settled?'blocked':'confirm-registration'
    if(!registered?.settled)return 'registration-pending'
    if(registered.hostname!==p.hostname||registered.quoteId!==q.quoteId||registered.ownerId!==p.ownerId||registered.projectId!==p.projectId||
      registered.registrarId!==q.registrarId||registered.registrationMinor!==q.registrationMinor||registered.currency!==q.currency||registered.years!==q.years)return 'blocked'
  }
  if(!validDnsPlan(e.dnsPlan??null,p))return 'authorize-dns'
  const o=e.observation
  if(!o)return 'verify-ownership'
  if(o.ownerId!==p.ownerId||o.projectId!==p.projectId||o.hostname!==p.hostname||o.targetId!==p.targetId||[o.ownership,o.dns,o.certificate].includes('failed'))return 'blocked'
  if(o.ownership!=='verified')return 'verify-ownership'
  if(o.dns!=='routed')return 'wait-dns'
  if(o.certificate!=='active')return 'wait-certificate'
  if(o.releaseDigest!==p.artifactDigest)return 'verify-release'
  return 'ready'
}
export type PreviewGrant={ownerId:string;projectId:string;hostname:string;artifactDigest:string;access:'authenticated'|'explicit-share';expiresAt:number}
export function validPreviewGrant(g:PreviewGrant,approvedPreviewHostname:string,uid:string,projectId:string,artifactDigest:string,now=Date.now()){
  return g.ownerId===uid&&g.projectId===projectId&&g.hostname===approvedPreviewHostname&&host(g.hostname)&&hash(artifactDigest)&&g.artifactDigest===artifactDigest&&
    ['authenticated','explicit-share'].includes(g.access)&&Number.isSafeInteger(g.expiresAt)&&g.expiresAt>now
}
