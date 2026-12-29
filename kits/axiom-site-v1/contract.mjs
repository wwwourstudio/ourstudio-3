// Axiom site contract v1. Pure validation only; no network, execution or secrets.
export const VERSION = "axiom.site.v1";
const ID = /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/;
const HASH = /^[a-f0-9]{64}$/;
const own = (x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const record = x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null);
const fields = (x, keys)=>record(x)&&Object.keys(x).length===keys.length&&keys.every(k=>own(x,k));
const id = x=>typeof x==="string"&&ID.test(x);
const hash = x=>typeof x==="string"&&HASH.test(x);
const list = (x,f,max=32)=>Array.isArray(x)&&x.length<=max&&x.every(f);
const unique = xs=>new Set(xs).size===xs.length;
const integer = x=>Number.isSafeInteger(x)&&x>=0;
const kinds = ["status","help","proposal"];
const statuses = ["available","unavailable","blocked","unsupported","stale","missing_evidence","proposal"];
const scalarRule = x=>fields(x,["name","kind","required","values"])&&id(x.name)&&["boolean","enum","count","reference"].includes(x.kind)&&typeof x.required==="boolean"&&list(x.values,id)&&unique(x.values)&&(x.kind==="enum"?x.values.length>0:x.values.length===0);
const capability = x=>fields(x,["id","kinds","inputs","evidenceKinds","availability"])&&id(x.id)&&list(x.kinds,k=>kinds.includes(k),3)&&x.kinds.length>0&&unique(x.kinds)&&list(x.inputs,scalarRule)&&unique(x.inputs.map(i=>i.name))&&list(x.evidenceKinds,id)&&unique(x.evidenceKinds)&&["qualified","unavailable","manual"].includes(x.availability);
const component=x=>fields(x,["page","component","capabilities"])&&id(x.page)&&id(x.component)&&list(x.capabilities,capability,64)&&unique(x.capabilities.map(c=>c.id));
export function validateManifest(m) {
 return fields(m,["version","siteId","sourceRevision","components"])&&m.version===VERSION&&id(m.siteId)&&hash(m.sourceRevision)&&list(m.components,component,128)&&unique(m.components.map(c=>JSON.stringify([c.page,c.component])));
}
const requestShape=q=>fields(q,["version","requestId","siteId","sourceRevision","page","component","capability","kind","inputs","evidence"])&&q.version===VERSION&&[q.requestId,q.siteId,q.page,q.component,q.capability].every(id)&&hash(q.sourceRevision)&&kinds.includes(q.kind)&&record(q.inputs)&&Object.keys(q.inputs).length<=32&&list(q.evidence,x=>fields(x,["kind","receiptId"])&&id(x.kind)&&hash(x.receiptId))&&unique(q.evidence.map(x=>x.kind));
const credentialShape=c=>fields(c,["keyId","siteId","principalId","credentialVersion","expiresAt","revoked","scopes"])&&[c.keyId,c.siteId,c.principalId].every(id)&&integer(c.credentialVersion)&&integer(c.expiresAt)&&typeof c.revoked==="boolean"&&list(c.scopes,x=>fields(x,["page","component","capability","kind"])&&[x.page,x.component,x.capability].every(id)&&kinds.includes(x.kind),128);
const hostShape=h=>fields(h,["siteId","principalId","authenticated","authorized","now","credential","currentCredentialVersion","verifiedEvidence","qualifiedCapabilities"])&&id(h.siteId)&&id(h.principalId)&&h.authenticated===true&&h.authorized===true&&integer(h.now)&&integer(h.currentCredentialVersion)&&credentialShape(h.credential)&&list(h.verifiedEvidence,x=>fields(x,["kind","receiptId","siteId","principalId","sourceRevision"])&&id(x.kind)&&hash(x.receiptId)&&id(x.siteId)&&id(x.principalId)&&hash(x.sourceRevision),128)&&list(h.qualifiedCapabilities,x=>fields(x,["page","component","capability","sourceRevision"])&&[x.page,x.component,x.capability].every(id)&&hash(x.sourceRevision),128);
const sameTarget=(x,q)=>x.page===q.page&&x.component===q.component&&x.capability===q.capability;
const valueFits=(rule,v)=>rule.kind==="boolean"?typeof v==="boolean":rule.kind==="count"?integer(v)&&v<=1000000:rule.kind==="reference"?hash(v):typeof v==="string"&&rule.values.includes(v);
/** Host context MUST come from independent authenticated server, never request body/model. No credential issuance. */
export function classify(m,q,h) {
 if(!validateManifest(m)||!requestShape(q)||!hostShape(h))return {status:"blocked",reason:"invalid_or_unauthorized"};
 const c=h.credential;
 if(q.siteId!==m.siteId||q.siteId!==h.siteId||c.siteId!==h.siteId||c.principalId!==h.principalId||c.revoked||c.expiresAt<=h.now||c.credentialVersion!==h.currentCredentialVersion||!c.scopes.some(s=>sameTarget(s,q)&&s.kind===q.kind))return {status:"blocked",reason:"invalid_or_unauthorized"};
 if(q.sourceRevision!==m.sourceRevision)return {status:"stale",reason:"source_revision_changed"};
 const target=m.components.find(x=>x.page===q.page&&x.component===q.component);
 const cap=target?.capabilities.find(x=>x.id===q.capability);
 if(!cap||!cap.kinds.includes(q.kind))return {status:"unsupported",reason:"undeclared_capability"};
 if(Object.keys(q.inputs).some(k=>!cap.inputs.some(r=>r.name===k&&valueFits(r,q.inputs[k]))))return {status:"blocked",reason:"invalid_inputs"};
 if(cap.inputs.some(r=>r.required&&!own(q.inputs,r.name)))return {status:"missing_evidence",reason:"required_inputs"};
 if(q.evidence.some(x=>!cap.evidenceKinds.includes(x.kind)))return {status:"blocked",reason:"undeclared_evidence"};
 if(cap.evidenceKinds.some(k=>!q.evidence.some(x=>x.kind===k&&h.verifiedEvidence.some(e=>e.kind===k&&e.receiptId===x.receiptId&&e.siteId===q.siteId&&e.principalId===h.principalId&&e.sourceRevision===q.sourceRevision))))return {status:"missing_evidence",reason:"required_verified_receipt"};
 if(cap.availability!=="qualified"||!h.qualifiedCapabilities.some(x=>sameTarget(x,q)&&x.sourceRevision===q.sourceRevision))return {status:"unavailable",reason:"no_qualified_private_runtime"};
 return {status:q.kind==="proposal"?"proposal":"available",reason:"eligible_for_scoped_resolution"};
}
/** Independent verifier metadata only; model output isn't accepted as verified. */
export function validateReceipt(m,q,h,r) {
 const d=classify(m,q,h);
 return fields(r,["version","requestId","siteId","principalId","sourceRevision","capability","status","disposition","checkerId","evidenceIds","resultHash"])&&r.version===VERSION&&requestShape(q)&&hostShape(h)&&r.requestId===q.requestId&&r.siteId===q.siteId&&r.principalId===h.principalId&&r.sourceRevision===q.sourceRevision&&r.capability===q.capability&&statuses.includes(r.status)&&r.status===d.status&&r.disposition==="not_executed"&&r.checkerId==="site-contract-v1"&&list(r.evidenceIds,hash)&&unique(r.evidenceIds)&&r.evidenceIds.length===0&&r.resultHash===null;
}
/** Narrow response is status only; no generated help or code, no result claims. */
export function statusResponse(m,q,h) {
 const d=classify(m,q,h);
 if(!requestShape(q)||!hostShape(h)||q.siteId!==h.siteId||h.credential.siteId!==h.siteId||h.credential.principalId!==h.principalId||!h.credential.scopes.some(s=>sameTarget(s,q)&&s.kind===q.kind)||d.reason==="invalid_or_unauthorized")return {version:VERSION,status:"blocked",reason:"invalid_or_unauthorized",receipt:null};
 const receipt={version:VERSION,requestId:q.requestId,siteId:q.siteId,principalId:h.principalId,sourceRevision:q.sourceRevision,capability:q.capability,status:d.status,disposition:"not_executed",checkerId:"site-contract-v1",evidenceIds:[],resultHash:null};
 return {version:VERSION,status:d.status,reason:d.reason,receipt};
}
