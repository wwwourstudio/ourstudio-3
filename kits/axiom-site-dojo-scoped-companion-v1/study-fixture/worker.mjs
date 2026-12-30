// Fixed trusted original study leaves only. No user-supplied code, shell, path or network.
import {makeTrace,progressFor} from './ghost-engine.mjs';
import {tiles,tileBlend,pixelWidth} from './pixel-mechanics.mjs';
import {createField,stamp,fade,brushWeight,BRUSHES} from './cursor-field.mjs';
import {cover,square,warp,channelOffset,damp} from './square-mechanics.mjs';
const id=process.argv[2];
if(id==='ghost-trails'){
 const frames=[[320,568],[390,844],[1440,900]].map(([w,h])=>{
  const t=makeTrace(w,h);
  return {w,h,anchors:t.anchors,ghosts:t.segments.map(s=>s.ghosts),count:t.ghostCount,progress:[0,h,2*h,0].map(scroll=>progressFor(t.anchors[0].y,scroll,h))};
 });
 console.log(JSON.stringify({id,frames}));
}else if(id==='pixel-transition'){
 const frames=[1,3812,4294967295].map(seed=>{
  const cells=tiles(seed);
  return {seed,cells,blend:cells.map(c=>[0,.4,1,.4,0].map(t=>tileBlend(c,t))),widths:[0,.25,.5,.75,1].map(t=>pixelWidth(t,632))};
 });
 console.log(JSON.stringify({id,frames}));
}else if(id==='cursor-trail'){
 const f=createField(16);stamp(f,8/15,8/15,.04,0,4,'solid');
 const stamped=Array.from(f.data);fade(f,.05,.92);const faded=Array.from(f.data);
 const brushes=BRUSHES.map(kind=>[[0,0],[.3,.2],[.61,-.13],[1,0]].map(([x,y])=>brushWeight(kind,x,y)));
 console.log(JSON.stringify({id,stamped,faded,brushes}));
}else if(id==='square-lens'){
 const frames=[[1440,900,960,640],[390,844,960,640],[320,568,300,800]].map(([w,h,iw,ih])=>{
  const uv=[.63,.42],p=[.5,.5],q=square(uv,p,w,h,.4);
  return {w,h,iw,ih,cover:cover(uv,w,h,iw,ih),q,zero:square(uv,p,w,h,0),center:square(p,p,w,h,.4),warps:[-2,0,2].map(d=>warp(uv,q.local,q.side,w,h,d)),offset:channelOffset(q.local,.01),damped:damp([.1,.2],[.6,.8],.1,.05)};
 });
 console.log(JSON.stringify({id,frames}));
}else process.exit(2);
