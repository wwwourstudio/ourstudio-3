import {buildDependencyMap} from '../src/dependencyMap'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {composeInitialPreview} from '../src/initialPreviewGraph'
import {verifyInitialPreview} from '../src/initialPreviewVerifier'
import {automaticPreviewHero,inheritedPreviewHeroText,legacyGeneratedHeroPair,materializeLegacyHeroRoles,previewHeroContrastFailures} from '../src/previewHeroRoles'
import {applyPaletteToSite,BRAND_PALETTES} from '../src/branding'
import {previewBrandKit} from '../src/brandKitWorkflow'
const palette=BRAND_PALETTES.find(x=>x.id==='monochrome')!
const prompt='Build a photography website'
const fresh=()=>composeInitialPreview(prompt,true)!
test('fresh preview shared hero role independently validates and explicit palette updates only inherited role',()=>{
 const p=fresh();assert(verifyInitialPreview(prompt,p,true));assert(automaticPreviewHero(p.site));assert.equal(p.site.styles['hero-kicker'],undefined);assert.equal(p.site.styles['hero-subtitle'],undefined)
 const current=previewBrandKit(p.site,{palette:palette.id,font:'keep',buttons:'keep',mark:{kind:'keep'}});assert.equal(current.styles['section-hero'].color,palette.headerText);assert.equal(current.styles['hero-kicker'],undefined)
 const manual={...current,styles:{...current.styles,'section-hero':{...current.styles['section-hero'],color:'#ff8800',colorSource:'owner' as const},'hero-subtitle':{color:'#aabbcc',colorSource:'owner' as const}}}
 const after=applyPaletteToSite(manual,palette);assert.equal(after.styles['section-hero'].color,'#ff8800');assert.deepEqual(after.styles['hero-subtitle'],manual.styles['hero-subtitle']);assert(!automaticPreviewHero(manual))
})
test('old byte-identical original role pair can materialize without touching explicit/differing legacy styles or source',()=>{
 const s=fresh().site;delete s.styles['section-hero'].colorSource;s.styles['hero-kicker']={color:'#151515'};s.styles['hero-subtitle']={color:'#151515'}
 const before=JSON.stringify(s);assert(legacyGeneratedHeroPair(s));assert.equal(inheritedPreviewHeroText(s,'hero-kicker'),undefined)
 const migrated=materializeLegacyHeroRoles(s);assert.equal(migrated['hero-kicker'],undefined);assert.equal(migrated['hero-subtitle'],undefined);assert.equal(migrated['section-hero'].colorSource,'preview-role');assert.equal(JSON.stringify(s),before)
 s.styles['hero-kicker']={color:'#151515',colorSource:'owner'};assert(!legacyGeneratedHeroPair(s));assert.equal(materializeLegacyHeroRoles(s),s.styles);assert.deepEqual(inheritedPreviewHeroText(s,'hero-kicker'),s.styles['hero-kicker'])
})

test('declared contrast refuses unqualified media and preserves low explicit color as a graph error',()=>{
 const base=fresh().site
 const media={...base,mediaOverrides:{'hero-img':{kind:'image' as const,src:'data:image/png;base64,test'}}}
 assert(previewHeroContrastFailures(media).some(x=>x.id==='hero-kicker'))
 const bad={...base,styles:{...base.styles,'section-hero':{backgroundColor:'#161616',color:'#ffffff',colorSource:'preview-role' as const},'hero-kicker':{color:'#121212',colorSource:'owner' as const}}}
 assert(previewHeroContrastFailures(bad).some(x=>x.id==='hero-kicker'))
 assert(buildDependencyMap(bad).nodeMap['leaf-home-hero-kicker'].issues.some(x=>x.code==='TEXT_CONTRAST_UNVERIFIED'))
 assert.equal(bad.styles['hero-kicker'].color,'#121212')
})
