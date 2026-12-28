import test from 'node:test'
import assert from 'node:assert/strict'
import {scrollVideoProgress,SCROLL_VIDEO_RECIPE,SCROLL_VIDEO_PARAMETERS} from '../src/scrollVideoEffect'
import {original,documentFor,assets} from '../src/builderData'
import {buildDependencyMap} from '../src/dependencyMap'
test('exact reversible native scroll traversal and explicit fallback',()=>{
 assert.equal(scrollVideoProgress(800,1200,800),0)
 assert.equal(scrollVideoProgress(200,600,800),.5)
 assert.equal(scrollVideoProgress(-400,0,800),1)
 assert.equal(scrollVideoProgress(NaN,0,800),0)
 assert.equal(SCROLL_VIDEO_PARAMETERS.loop,'source-authored-only')
})
test('only approved video source creates declared recipe; no autoplay or fake poster',()=>{
 const site=structuredClone(original);site.styles['section-hero']={animation:{scroll:'scroll-video'}}
 assert.equal(buildDependencyMap(site).nodeMap['leaf-scroll-video-section-hero'].issues[0].code,'SCROLL_VIDEO_SOURCE_UNAVAILABLE')
 site.mediaOverrides['hero-img']={kind:'video',src:'/existing.webm',poster:'/existing.png'}
 const leaf=buildDependencyMap(site).nodeMap['leaf-scroll-video-section-hero']
 assert(leaf.sublabel.includes(SCROLL_VIDEO_RECIPE));assert(leaf.sublabel.includes('runtime/seam not measured'));assert.equal(leaf.issues.length,0)
 const video=documentFor(site,assets,{exportMultiPage:true}).match(/<video data-el="hero-img"[^>]+>/)?.[0]??''
 assert(video.includes('muted playsinline preload="metadata"'));assert(video.includes('poster="/existing.png"'));assert(!video.includes('autoplay'));assert(!video.includes(' loop '))
})

test('image and video recipes coexist independently on one saved site',()=>{
 const site=structuredClone(original),card='card-'+site.journeys[0].id+'-img'
 site.styles['section-hero']={animation:{scroll:'scroll-video'}}
 site.styles[card]={animation:{scroll:'genie-scroll'}}
 site.mediaOverrides['hero-img']={kind:'video',src:'/existing.webm'}
 const graph=buildDependencyMap(site)
 assert.equal(graph.nodeMap['leaf-scroll-video-section-hero'].issues.length,0)
 assert.equal(graph.nodeMap['leaf-genie-'+card].issues.length,0)
 const html=documentFor(site,assets,{exportMultiPage:true})
 assert(html.includes('data-anim-scroll="scroll-video"'));assert(html.includes('data-anim-scroll="genie-scroll"'))
})
