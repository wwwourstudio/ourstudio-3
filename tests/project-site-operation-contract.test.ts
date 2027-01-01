import test from 'node:test'
import assert from 'node:assert/strict'
import {original,type Version} from '../src/builderData'
import {preparePrivateProject,privateVersionSnapshotDigest} from '../src/privateProjectManifest'
import {elementGraphReference} from '../src/elementGraph'
import {parseSiteOperationRequest,validSiteColorOperation,validBoundSiteStyleOperation,SITE_COLOR_OPERATION,SITE_TEXT_STYLE_OPERATION,sealSiteOperationReceipt,verifyStoredSiteOperationReceipt} from '../src/project-graph/site-operation-contract'
import {parseProjectGraphRequest} from '../src/project-graph/plan'
import {projectGraphIdentity} from '../src/project-graph/identity'
const version:Version={site:original,label:'Saved version',published:true,elementGraph:elementGraphReference()}
test('site operation version pin is exact existing immutable private snapshot identity',async()=>{
 const prepared=await preparePrivateProject({id:'proj-alpha',name:'Alpha',updatedAt:'',versions:[version],current:0,messages:[]})
 assert.equal(await privateVersionSnapshotDigest(version),prepared.snapshots[0].digest)
 assert.notEqual(await privateVersionSnapshotDigest({...version,site:{...version.site,title:'Unsaved change'}}),prepared.snapshots[0].digest)
})
test('site operation parser admits exact typed commands and reviewed natural intents',()=>{
 const input={operation:SITE_COLOR_OPERATION,projectId:'proj-alpha',graphRevision:1,siteVersion:0,siteVersionDigest:'a'.repeat(64),leafId:'leaf-home-hero-title',color:'#d0e6ff'}
 assert(validSiteColorOperation(input));assert.deepEqual(parseSiteOperationRequest('Run site graph operation: '+JSON.stringify(input)),{kind:'site-operation-run',input})
 assert.equal(parseSiteOperationRequest('Show site graph operations')?.kind,'site-operation-list')
 assert.equal(parseSiteOperationRequest('Set the headline color to #123456'),null)
 assert.deepEqual(parseSiteOperationRequest('change the hero color'),{kind:'site-operation-plan-style',target:'hero',parameter:'color',value:null})
 assert.deepEqual(parseSiteOperationRequest('Make the Journeys Heading color #243647'),{kind:'site-operation-plan-style',target:'Journeys Heading',parameter:'color',value:'#243647'})
 assert.deepEqual(parseSiteOperationRequest('Make the hero headline font size 42px'),{kind:'site-operation-plan-style',target:'hero headline',parameter:'fontSize',value:'42px'})
 assert.deepEqual(parseSiteOperationRequest('Make the hero headline font size 42px and publish'),{kind:'site-operation-plan-style',target:'hero headline',parameter:'fontSize',value:null})
 const bound={operation:SITE_TEXT_STYLE_OPERATION,projectId:'proj-alpha',graphRevision:1,siteVersion:0,siteVersionDigest:'b'.repeat(64),leafId:'leaf-home-hero-title',elementId:'hero-title',instanceId:'["home","element:hero-title",0]',parameter:'fontSize',value:'42px'}
 assert(validBoundSiteStyleOperation(bound));for(const patch of [{value:'7px'},{value:'300px'},{value:'42px; color:red'},{parameter:'opacity'},{instanceId:''+'\n'},{extra:true}])assert(!validBoundSiteStyleOperation({...bound,...patch}))
 assert.deepEqual(parseProjectGraphRequest('Make the hero text color #123456'),{kind:'site-operation-plan',target:'text',color:'#123456'})
 assert.deepEqual(parseSiteOperationRequest('Set the hero subtitle color to #A0B1C2'),{kind:'site-operation-plan',target:'subtitle',color:'#a0b1c2'})
 assert.deepEqual(parseSiteOperationRequest('Make the hero headline color #abc and publish'),{kind:'site-operation-plan',target:'headline',color:null})
 assert.deepEqual(parseSiteOperationRequest('Approve site operation '+'a'.repeat(64)),{kind:'site-operation-approve',digest:'a'.repeat(64)})
 for(const patch of [{projectId:'system:ourstudio'},{leafId:'design-26'},{color:'red'},{graphRevision:-1},{extra:true}])assert(!validSiteColorOperation({...input,...patch}))
})
test('site candidate receipt is bound to exact project graph revision and integrity digest',async()=>{
 const identity=await projectGraphIdentity({ownerUid:'fixture-owner',providerNamespace:'fixture-db',projectId:'proj-alpha',revision:'a'.repeat(64)})
 const receipt=await sealSiteOperationReceipt({kind:'neo-site-color-candidate',scopeDigest:identity.scopeDigest,cloudRevision:'a'.repeat(64),request:{operation:SITE_COLOR_OPERATION,projectId:identity.projectId,graphRevision:1,siteVersion:0,siteVersionDigest:'b'.repeat(64),leafId:'leaf-home-hero-title',color:'#d0e6ff'},edit:{id:'hero-title',key:'color',value:'#d0e6ff'},baseSiteDigest:'c'.repeat(64),candidateSiteDigest:'d'.repeat(64),requestId:'00000000-0000-0000-0000-000000000001',resultDigest:'e'.repeat(64),graphDigest:'f'.repeat(64),scopeReceiptDigest:'a'.repeat(64),notes:['scope','literal-color','neo-style','independent-render-check'].map(node=>({node,receipt:'d'.repeat(64)}))})
 assert(await verifyStoredSiteOperationReceipt(receipt,identity,2))
 assert(!await verifyStoredSiteOperationReceipt(receipt,identity,3))
 assert(!await verifyStoredSiteOperationReceipt({...receipt,candidateSiteDigest:'e'.repeat(64)},identity,2))
})
