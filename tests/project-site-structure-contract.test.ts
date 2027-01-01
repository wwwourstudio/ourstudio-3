import test from 'node:test'
import assert from 'node:assert/strict'
import {parseSiteOperationRequest,validSiteOperationInput,sealSiteOperationReceipt,verifyStoredSiteOperationReceipt} from '../src/project-graph/site-operation-contract'
import {SITE_STRUCTURE_OPERATION,CONTACT_SECTION_EDIT} from '../src/project-graph/site-structure-contract'
import {projectGraphIdentity} from '../src/project-graph/identity'
test('contact structure accepts only one component placement with exact approved text',()=>{
 assert.deepEqual(parseSiteOperationRequest('Add a contact section with "Email alpha@example.test for inquiries."'),{kind:'site-operation-plan-structure',body:'Email alpha@example.test for inquiries.'})
 for(const text of ['Add a contact section','Add a contact section with "<script>alert(1)</script>"','Add a contact section with "Approved text" and publish'])assert.deepEqual(parseSiteOperationRequest(text),{kind:'site-operation-plan-structure',body:null})
 assert.equal(parseSiteOperationRequest('Delete contact section'),null)
 const operation={operation:SITE_STRUCTURE_OPERATION,projectId:'proj-alpha',graphRevision:1,siteVersion:0,siteVersionDigest:'a'.repeat(64),parentPageId:'home',parentNodeId:'page-home',sectionNodeId:'sec-home-contact',leafId:'leaf-home-contact-body',body:'Email alpha@example.test for inquiries.'}
 assert(validSiteOperationInput(operation))
 for(const patch of [{projectId:'system:ourstudio'},{parentNodeId:'page-other'},{body:'<script>'},{sectionNodeId:'design-26'},{extra:true}])assert(!validSiteOperationInput({...operation,...patch}))
})
test('structure candidate receipt is independently hash-bound and scoped',async()=>{
 const identity=await projectGraphIdentity({ownerUid:'fixture-owner',providerNamespace:'fixture-db',projectId:'proj-alpha',revision:'a'.repeat(64)})
 const receipt=await sealSiteOperationReceipt({kind:'neo-site-structure-candidate',scopeDigest:identity.scopeDigest,cloudRevision:'a'.repeat(64),request:{operation:SITE_STRUCTURE_OPERATION,projectId:identity.projectId,graphRevision:1,siteVersion:0,siteVersionDigest:'b'.repeat(64),parentPageId:'home',parentNodeId:'page-home',sectionNodeId:'sec-home-contact',leafId:'leaf-home-contact-body',body:'Email alpha@example.test for inquiries.'},edit:CONTACT_SECTION_EDIT,baseSiteDigest:'c'.repeat(64),candidateSiteDigest:'d'.repeat(64),requestId:'00000000-0000-0000-0000-000000000001',resultDigest:'e'.repeat(64),graphDigest:'f'.repeat(64),scopeReceiptDigest:'a'.repeat(64),notes:['scope','structure-plan','neo-structure','independent-render-check'].map(node=>({node,receipt:'d'.repeat(64)}))})
 assert(await verifyStoredSiteOperationReceipt(receipt,identity,2));assert(!await verifyStoredSiteOperationReceipt(receipt,identity,3));assert(!await verifyStoredSiteOperationReceipt({...receipt,kind:'neo-site-color-candidate'},identity,2))
})
