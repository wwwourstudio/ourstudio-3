/** Server-only authorization contract. No registration executor and no default
 * provider credentials. V3 PAT caller and V2 API-reseller subaccount authority
 * are distinct; never silently assume the PAT operates a customer subaccount. */
import {createHash} from 'node:crypto'
import {discoverGoDaddyAvailability} from './domainDiscovery.ts'
export type AuthorityScope={owner:string;project:string;subaccount:string;provider:'godaddy';qualified:true;resellerVerified:true}
export type Quote={id:string;hostname:string;years:number;currency:string;registrationMinor:number;renewalMinor:number;feesMinor:number;agreementKeys:readonly string[];expiresAt:number;autoRenew:boolean;subaccount:string}
export interface RegistrarAuthority{
 authenticate(token:string):Promise<AuthorityScope|null>
 // The host must independently qualify eligibility, subaccount association,
 // credential scope, pricing/agreements schema and provider response.
 // Quote.id is a host-generated opaque review ID, never the provider token.
 credentials(scope:AuthorityScope):Promise<{pat:string;verifiedSubaccount:string}|null>
 quote(scope:AuthorityScope,hostname:string,years:number):Promise<Quote|null>
}
const valid=(s:unknown)=>typeof s==='string'&&/^[A-Za-z0-9_-]{4,120}$/.test(s)
const hostname=(s:unknown)=>typeof s==='string'&&s.length<=253&&/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s)
const amount=(x:unknown)=>Number.isSafeInteger(x)&&Number(x)>=0
const sha=(x:unknown)=>createHash('sha256').update(JSON.stringify(x)).digest('hex')
export class DomainResellerReview{
 private reviews=new Map<string,{scope:AuthorityScope;quote:Quote}>()
 private authority?:RegistrarAuthority
 constructor(authority?:RegistrarAuthority){this.authority=authority}
 private async scope(token:string,owner:string,project:string){
  const s=await this.authority?.authenticate(token)
  if(!s||s.provider!=='godaddy'||s.qualified!==true||s.resellerVerified!==true||s.owner!==owner||s.project!==project||!valid(s.subaccount))throw Error('Verified domain reseller authority unavailable')
  return s
 }
 async search(token:string,owner:string,project:string,domain:string){
  if(!hostname(domain))throw Error('Invalid domain')
  const s=await this.scope(token,owner,project);const c=await this.authority!.credentials(s)
  if(!c||c.verifiedSubaccount!==s.subaccount)throw Error('Exact authorized reseller subaccount unavailable')
  return discoverGoDaddyAvailability(domain,c.pat)
 }
 async quote(token:string,owner:string,project:string,domain:string,years:number,now=Date.now()){
  if(!hostname(domain)||!Number.isSafeInteger(years)||years<1||years>10)throw Error('Invalid quote request')
  const s=await this.scope(token,owner,project),q=await this.authority!.quote(s,domain,years)
  if(!q||q.hostname!==domain||q.subaccount!==s.subaccount||q.years!==years||!valid(q.id)||!/^[A-Z]{3}$/.test(q.currency)||![q.registrationMinor,q.renewalMinor,q.feesMinor].every(amount)||!Array.isArray(q.agreementKeys)||!q.agreementKeys.length||!q.agreementKeys.every(valid)||typeof q.autoRenew!=='boolean'||!Number.isSafeInteger(q.expiresAt)||q.expiresAt<=now||q.expiresAt>now+600000)throw Error('Provider quote unavailable or incomplete')
  const publicQuote={id:q.id,hostname:q.hostname,years:q.years,currency:q.currency,registrationMinor:q.registrationMinor,renewalMinor:q.renewalMinor,feesMinor:q.feesMinor,agreementKeys:[...q.agreementKeys],expiresAt:q.expiresAt,autoRenew:q.autoRenew,subaccount:q.subaccount}
  for(const [k,v] of this.reviews)if(v.quote.expiresAt<=now)this.reviews.delete(k)
  if(this.reviews.size>=256)throw Error("Review capacity reached")
  const seal=sha([s,publicQuote]);this.reviews.set(seal,{scope:s,quote:publicQuote})
  return {seal,quote:publicQuote,registrationExecutable:false}
 }
 async reviewConsent(token:string,owner:string,project:string,seal:string,consent:{explicit:true;quote:Quote;agreedAt:number},now=Date.now()){
  const s=await this.scope(token,owner,project),r=this.reviews.get(seal)
  if(!r||sha(s)!==sha(r.scope)||consent?.explicit!==true||sha(consent.quote)!==sha(r.quote)||!Number.isSafeInteger(consent.agreedAt)||consent.agreedAt>now||consent.agreedAt<now-600000||now>=r.quote.expiresAt)throw Error('Exact current quote acceptance required')
  this.reviews.delete(seal)
  return {status:'reviewed-only',registered:false,charged:false,registrationExecutable:false}
 }
}
