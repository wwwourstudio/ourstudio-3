import assert from 'node:assert/strict'
import {test} from 'node:test'
import {original,documentFor,assets} from '../src/builderData'
import {buildDependencyMap,requiresOwnerInput,autoCompileSite} from '../src/dependencyMap'
import {detectFooterSocialRequest,socialContrast,validSocialUrl,renderFooterSocialLinks} from '../src/footerSocial'
import {draftRepairQuestion,applyRepairAnswer} from '../src/repairQuestion'
test('optional absent; explicitly requested invalid URL is an unresolved exact dependency',()=>{
 assert.equal(buildDependencyMap(original).nodeMap['leaf-footer-social-instagram'],undefined)
 const site={...original,footerSocialLinks:[{platform:'instagram' as const,url:''}]}
 const graph=buildDependencyMap(site),leaf=graph.nodeMap['leaf-footer-social-instagram']
 assert.equal(graph.compiled,false);assert.equal(leaf.ownStatus,'error');assert(requiresOwnerInput(leaf));assert.equal(autoCompileSite(site).site,site)
 const binding=draftRepairQuestion(site,'test',0,leaf.id)!;assert(binding)
 assert.equal(applyRepairAnswer(site,'test',0,binding,'https://facebook.com/fixture'),null)
 const corrected=applyRepairAnswer(site,'test',0,binding,'https://instagram.com/fixture')!
 assert.equal(buildDependencyMap(corrected).nodeMap[leaf.id].ownStatus,'ok')
 assert.equal(buildDependencyMap({...corrected,footerSocialLinks:[]}).nodeMap[leaf.id],undefined)
 assert(!documentFor(site,assets).includes('aria-label="Social links"'))
})
test('exact HTTPS host validation only; no ownership or reachability claim',()=>{
 for(const url of ['','http://instagram.com/fixture','https://instagram.com.evil.test/a','https://evil.test/a','https://instagram.com/','https://user@instagram.com/a','https://instagram.com:8443/a','javascript:alert(1)','https://instagram.com/a b'])assert.equal(validSocialUrl('instagram',url),null)
 assert.equal(validSocialUrl('instagram','https://www.instagram.com/fixture'),'https://www.instagram.com/fixture')
 assert.deepEqual(detectFooterSocialRequest('Add Instagram and YouTube links to the footer',false),['instagram','youtube'])
 assert.deepEqual(detectFooterSocialRequest('Add social links',false),[])
 assert.equal(detectFooterSocialRequest('Add GitHub repository link',false),null)
 assert.equal(detectFooterSocialRequest('Add Instagram links to the footer',true),null)
})
test('all solid channel choices contrast ≥4.5; invalid links do not render',()=>{
 for(let r=0;r<256;r+=9)for(let g=0;g<256;g+=11)for(let b=0;b<256;b+=13){const hex='#'+[r,g,b].map(x=>x.toString(16).padStart(2,'0')).join('');assert(socialContrast(hex).ratio>=4.5)}
 assert.equal(socialContrast('rgba(1,2,3,.5)').surface,'#111512')
 const rendered=renderFooterSocialLinks([{platform:'instagram',url:'https://instagram.com/fixture'},{platform:'youtube',url:'https://evil.test/a'}],'#ffffff')
 assert(rendered.includes('aria-label="Instagram"'));assert(!rendered.includes('aria-label="YouTube"'));assert(rendered.includes('color:#000000'));assert(rendered.includes('Lucide Contributors'));assert(rendered.includes('<svg'))
})
