import assert from 'node:assert/strict'
import {DomainResellerReview,type AuthorityScope,type Quote} from '../src/server/domainReseller.ts'
const scope:AuthorityScope={owner:'owner-a',project:'project-a',subaccount:'subaccount-a',provider:'godaddy',qualified:true,resellerVerified:true}
const now=1000000,q:Quote={id:'quote-id',hostname:'example.com',years:1,currency:'USD',registrationMinor:1299,renewalMinor:1599,feesMinor:20,agreementKeys:['term-1'],expiresAt:now+600000,autoRenew:false,subaccount:scope.subaccount}
const auth={authenticate:async(t:string)=>t==='approved'?scope:null,credentials:async()=>null,quote:async()=>q}
const r=new DomainResellerReview(auth)
await assert.rejects(new DomainResellerReview().quote('x','owner-a','project-a','example.com',1,now))
await assert.rejects(r.quote('approved','owner-b','project-a','example.com',1,now))
await assert.rejects(r.quote('approved','owner-a','project-a','example.com',1,now+600000))
await assert.rejects(r.search('approved','owner-a','project-a','example.com'))
const review=await r.quote('approved','owner-a','project-a','example.com',1,now)
assert.equal(review.registrationExecutable,false)
await assert.rejects(r.reviewConsent('approved','owner-a','project-a',review.seal,{explicit:true,quote:{...q,registrationMinor:1},agreedAt:now},now))
const accepted=await r.reviewConsent('approved','owner-a','project-a',review.seal,{explicit:true,quote:q,agreedAt:now},now)
assert(!accepted.registered&&!accepted.charged&&!accepted.registrationExecutable)
await assert.rejects(r.reviewConsent('approved','owner-a','project-a',review.seal,{explicit:true,quote:q,agreedAt:now},now))
console.log('PASS 7 reseller authorization, quote and consent controls; no purchase')
