import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createLocalLogoConcepts,LOCAL_LOGO_MOTIFS} from '../src/localLogoStudio'
import {buildStandaloneLogoSvg,renderLogoMarkSvg,type LogoSvgStyle,type CustomLogoSpec} from '../src/logoStudio'
const styles:LogoSvgStyle[]=['geometric','minimal','emblem','line']
test('all 160 local geometry choices produce bounded, editable, valid SVG with exact owner colors and no external resource',()=>{
 for(const motif of LOCAL_LOGO_MOTIFS) for(const style of styles){
  const names=new Set<string>()
  for(let v=0;v<4;v++){
   const pair=createLocalLogoConcepts(motif,style,v)
   assert.deepEqual(pair,createLocalLogoConcepts(motif,style,v));assert.notDeepEqual(pair[0].shapes,pair[1].shapes)
   for(const c of pair){
    assert(!names.has(c.name));names.add(c.name);assert(c.shapes.length>0&&c.shapes.length<=8)
    const spec:CustomLogoSpec={kind:'custom',text:'Owner & Co',font:'space',accent:'#67abcd',textColor:'#ffffff',mark:'alpine',layout:c.layout,name:c.name,subtitle:c.subtitle,aiShapes:c.shapes,shapeSource:'local-geometry'}
    const mark=renderLogoMarkSvg(spec,28);assert(mark.includes(spec.accent));assert(mark.includes(spec.textColor));assert.equal((mark.match(/<(?:circle|polygon|path|line)\b/g)||[]).length,c.shapes.length)
    const full=buildStandaloneLogoSvg(spec);assert(full.includes('Owner &amp; Co'));assert(!/@import|https:|<script|href=/.test(full));assert(full.includes(spec.accent));assert(full.includes(spec.textColor));
   }
  }
  assert.equal(names.size,8)
 }
})
test('unsupported styles, motifs and out-of-contract iterations fail closed',()=>{
 for(const v of [-1,4,NaN,.5,Infinity]) assert.throws(()=>createLocalLogoConcepts('ring','line',v))
 assert.throws(()=>createLocalLogoConcepts('bad' as never,'line')); assert.throws(()=>createLocalLogoConcepts('ring','bad' as never))
})
