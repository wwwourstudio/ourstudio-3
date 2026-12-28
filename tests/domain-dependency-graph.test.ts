import assert from 'node:assert/strict'
import {test} from 'node:test'
import {domainState,validPreviewGrant,type DomainPlan,type DomainQuote,type DomainApproval,type RegistrationReceipt,type DnsPlan,type DomainObservation} from '../src/server/domainDependencyGraph'
test('optional domain branch asks for exact quote, scoped DNS permission, ownership, TLS and exact artifact',()=>{
  const now=1000
  const p:DomainPlan={ownerId:'u',projectId:'p',hostname:'site.example.com',targetId:'target',artifactDigest:'a'.repeat(64),mode:'purchase'}
  const q:DomainQuote={quoteId:'quote',hostname:p.hostname,currency:'USD',registrationMinor:1000,renewalMinor:1500,years:1,expiresAt:2000,registrarId:'fixture'}
  const a:DomainApproval={ownerId:'u',projectId:'p',hostname:p.hostname,quoteId:q.quoteId,currency:q.currency,registrationMinor:q.registrationMinor,renewalMinor:q.renewalMinor,years:q.years,registrantRef:'private-ref',renewalConsent:false,approvedAt:900,expiresAt:2000}
  const r:RegistrationReceipt={ownerId:'u',projectId:'p',hostname:p.hostname,quoteId:q.quoteId,registrarId:'fixture',settled:true,settledAt:950,registrationMinor:1000,currency:'USD',years:1}
  const d:DnsPlan={targetId:p.targetId,hostname:p.hostname,approvedBy:'u',records:[{hostname:p.hostname,type:'CNAME',purpose:'routing',value:'managed.example.net'}]}
  const o:DomainObservation={ownerId:'u',projectId:'p',hostname:p.hostname,targetId:p.targetId,ownership:'verified',dns:'routed',certificate:'active',releaseDigest:p.artifactDigest}
  assert.equal(domainState(p,{},now),'search-quote')
  assert.equal(domainState(p,{quote:q},now),'confirm-registration')
  assert.equal(domainState(p,{quote:q,approval:{...a,renewalMinor:0}},now),'confirm-registration')
  assert.equal(domainState(p,{quote:q,approval:a},now),'registration-pending')
  assert.equal(domainState(p,{quote:q,approval:a,registration:{...r,ownerId:'other'}},now),'blocked')
  assert.equal(domainState(p,{quote:q,approval:a,registration:r},now),'authorize-dns')
  assert.equal(domainState(p,{quote:q,approval:a,registration:r,dnsPlan:{...d,records:[{hostname:'mail.example.com',type:'TXT',purpose:'ownership',value:'bad'}]}},now),'authorize-dns')
  const evidence={quote:q,approval:a,registration:r,dnsPlan:d}
  assert.equal(domainState(p,evidence,now),'verify-ownership')
  assert.equal(domainState(p,{...evidence,observation:{...o,dns:'pending'}},now),'wait-dns')
  assert.equal(domainState(p,{...evidence,observation:{...o,certificate:'pending'}},now),'wait-certificate')
  assert.equal(domainState(p,{...evidence,observation:{...o,releaseDigest:'b'.repeat(64)}},now),'verify-release')
  assert.equal(domainState(p,{...evidence,observation:o},now),'ready')
  assert.equal(domainState({...p,mode:'existing'},{dnsPlan:d,observation:o},now),'ready')
  assert.equal(domainState(p,{...evidence,observation:o},5000),'ready') // historical exact settlement, not new purchase
  assert.equal(validPreviewGrant({ownerId:'u',projectId:'p',hostname:'preview.example.com',artifactDigest:p.artifactDigest,access:'authenticated',expiresAt:2000},'preview.example.com','u','p',p.artifactDigest,now),true)
})
