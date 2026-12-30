/** Browser execution of pinned, independently authored numeric kernels.
 * No application source, remote content, credentials, DOM or publication access. */
import {makeTrace} from '../kits/axiom-site-dojo-scoped-companion-v1/study-fixture/ghost-engine.mjs'
import {tiles,tileBlend,pixelWidth} from '../kits/axiom-site-dojo-scoped-companion-v1/study-fixture/pixel-mechanics.mjs'
import {createField,stamp,fade} from '../kits/axiom-site-dojo-scoped-companion-v1/study-fixture/cursor-field.mjs'
import {cover,square,warp} from '../kits/axiom-site-dojo-scoped-companion-v1/study-fixture/square-mechanics.mjs'
import {validateSkillRequest,type SkillRequest} from './neoSkillRegistry'
export function executeSkill(request:SkillRequest):unknown{
 if(!validateSkillRequest(request))throw Error('Invalid bounded skill input.')
 switch(request.id){
 case 'ghost-trails':{
  const t=makeTrace(request.width,request.height,'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,request.letters),request.samples)
  return {anchors:t.anchors.map(a=>[a.x,a.y,a.scale]),points:t.segments.map(s=>(s.ghosts as {x:number;y:number;scale:number}[]).map(g=>[g.x,g.y,g.scale]))}
 }
 case 'pixel-transition':return {width:pixelWidth(request.progress,request.width),cells:tiles(request.seed).map(c=>[c.id,c.row,c.active?1:0,c.accent?1:0,tileBlend(c,request.progress)])}
 case 'cursor-trail':{
  const f=createField(request.size);stamp(f,request.x,request.y,request.dx,request.dy,request.radius,'solid')
  const stamped=Array.from(f.data);fade(f,.05,request.decay);return {stamped,faded:Array.from(f.data)}
 }
 case 'square-lens':{
  const q=square([request.u,request.v],[request.pointerX,request.pointerY],request.width,request.height,request.size)
  return {cover:cover([request.u,request.v],request.width,request.height,request.imageWidth,request.imageHeight),mask:q.mask,side:q.side,warp:warp([request.u,request.v],q.local,q.side,request.width,request.height,request.distortion)}
 }
 }
}
