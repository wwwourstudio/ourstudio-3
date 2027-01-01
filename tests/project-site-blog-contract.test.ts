import test from 'node:test'
import assert from 'node:assert/strict'
import {original} from '../src/builderData'
import {parseSiteOperationRequest,validSiteOperationInput,sealSiteOperationReceipt,verifyStoredSiteOperationReceipt} from '../src/project-graph/site-operation-contract'
import {SITE_BLOG_OPERATION} from '../src/project-graph/site-blog-contract'
import {composeOwnerBlog,proposeBoundBlogInstall,verifyBoundBlogResult} from '../src/localBoundBlog'
import {copyScope} from '../src/localCopyEdit'
import {projectGraphIdentity} from '../src/project-graph/identity'
import {saveArticle} from '../src/localBlog'
const params={name:'Alpha Notes',slug:'alpha-notes',intro:'Studio updates',articleTitle:'Alpha first article',category:'News',articleBody:'Alpha approved first article text.'}
const prompt='Add a blog named "Alpha Notes" at /alpha-notes with intro "Studio updates" and article "Alpha first article" in category "News" saying "Alpha approved first article text."'
test('blog planner requires all exact owner inputs and rejects compound publish',()=>{
 assert.deepEqual(parseSiteOperationRequest(prompt),{kind:'site-operation-plan-blog',params})
 assert.deepEqual(parseSiteOperationRequest(prompt+' and publish'),{kind:'site-operation-plan-blog',params:null})
 assert.deepEqual(parseSiteOperationRequest('Add a blog'),{kind:'site-operation-plan-blog',params:null})
 const binding={operation:SITE_BLOG_OPERATION,projectId:'proj-alpha',graphRevision:1,siteVersion:0,siteVersionDigest:'a'.repeat(64),parentNodeId:'site-root',pageNodeId:'page-modpage-alpha-notes',leafId:'leaf-view-alpha-notes-0',articleNodeId:'leaf-modpage-alpha-notes-mod-alpha-notes-post-first-article',params}
 assert(validSiteOperationInput(binding));assert(!validSiteOperationInput({...binding,parentNodeId:'system:ourstudio'}));assert(!validSiteOperationInput({...binding,params:{...params,articleBody:'<script>'}}))
})
test('actual existing blog module lifecycle preserves unrelated data, no stock article or provider',async()=>{
 const site=structuredClone(original),candidate=composeOwnerBlog(site,params),module=candidate.modules?.find(m=>m.id===params.slug)
 assert.equal(candidate.activePageId,'modpage-alpha-notes');assert.deepEqual(candidate.pages?.slice(0,-1),site.pages)
 assert.deepEqual(candidate.styles,site.styles);assert.deepEqual(candidate.mediaOverrides,site.mediaOverrides)
 assert.equal(module?.data.kind,'blog');if(module?.data.kind!=='blog')throw Error('missing module')
 assert.equal(module.data.authoring,'owner-authored');assert.equal(module.data.posts.length,1);assert.equal(module.data.posts[0].body,params.articleBody);assert.equal(module.data.posts[0].author,'');assert(!module.capabilities.includes('subscribe-hook'))
 const revised=saveArticle(candidate,'first-article','Revised title','Exact revised text','News')
 assert.equal((revised.modules?.find(m=>m.id===params.slug)?.data as typeof module.data).posts[0].body,'Exact revised text');assert.equal(revised.sourceKind,site.sourceKind)
 assert.throws(()=>composeOwnerBlog(candidate,params),/blog already exists/)
 assert.throws(()=>composeOwnerBlog({...site,textOverrides:{...site.textOverrides,'mod-alpha-notes-heading':'Retained'}},params),/namespace already exists/)
 const scope=await copyScope(site,'proj-alpha',0,'owner'),action={kind:'bound-blog' as const,scope,site,params},result=await proposeBoundBlogInstall(action)
 assert(await verifyBoundBlogResult(action,result));assert(!await verifyBoundBlogResult(action,{...result,candidateDigest:'0'.repeat(64)}))
})
test('blog receipt binds exact site, output route and article plan',async()=>{
 const identity=await projectGraphIdentity({ownerUid:'fixture-owner',providerNamespace:'fixture-db',projectId:'proj-alpha',revision:'a'.repeat(64)})
 const receipt=await sealSiteOperationReceipt({kind:'neo-site-blog-candidate',scopeDigest:identity.scopeDigest,cloudRevision:'a'.repeat(64),request:{operation:SITE_BLOG_OPERATION,projectId:identity.projectId,graphRevision:1,siteVersion:0,siteVersionDigest:'b'.repeat(64),parentNodeId:'site-root',pageNodeId:'page-modpage-alpha-notes',leafId:'leaf-view-alpha-notes-0',articleNodeId:'leaf-modpage-alpha-notes-mod-alpha-notes-post-first-article',params},edit:{id:'section-mod-alpha-notes',key:'feature',value:'blog'},baseSiteDigest:'c'.repeat(64),candidateSiteDigest:'d'.repeat(64),requestId:'00000000-0000-0000-0000-000000000001',resultDigest:'e'.repeat(64),graphDigest:'f'.repeat(64),scopeReceiptDigest:'a'.repeat(64),notes:['scope','feature-plan','neo-blog','independent-render-check'].map(node=>({node,receipt:'d'.repeat(64)}))})
 assert(await verifyStoredSiteOperationReceipt(receipt,identity,2));assert(!await verifyStoredSiteOperationReceipt(receipt,identity,3));assert(!await verifyStoredSiteOperationReceipt({...receipt,kind:'neo-site-color-candidate'},identity,2))
})
