// Original implementation of general cached-glyph, strip ripple and sampled-path techniques.
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(x)=>{x=clamp(x);return x*x*(3-2*x)};
export const easeOut=x=>1-(1-clamp(x))**4;
export function bezier(a,b,c,d,t){let q=1-t;return{x:q*q*q*a.x+3*q*q*t*b.x+3*q*t*t*c.x+t*t*t*d.x,y:q*q*q*a.y+3*q*q*t*b.y+3*q*t*t*c.y+t*t*t*d.y}}
export function makeTrace(w,h,text='RESIDUE',budget=150){
 const small=w<650,anchors=[...text].map((letter,i)=>({letter,x:w*(i%2?(small?.7:.76):(small?.3:.24)),y:h*(1.14+i*.83),scale:small?.78+(i%3)*.07:.78+(i%3)*.13}));
 const segments=anchors.slice(1).map((end,i)=>{let start=anchors[i],bend=(i%2?-1:1)*w*.19,b={x:start.x+bend,y:lerp(start.y,end.y,.25)},c={x:end.x-bend,y:lerp(start.y,end.y,.75)},sampleN=Math.round(55+Math.abs(bend)/8),samples=Array.from({length:sampleN},(_,n)=>bezier(start,b,c,end,n/(sampleN-1)));return{start,end,samples,ghosts:[]};});
 let total=segments.reduce((a,s)=>a+s.samples.length,0),remaining=budget;for(let[i,s]of segments.entries()){const count=i===segments.length-1?remaining:Math.max(1,Math.floor(budget*s.samples.length/total));remaining-=count;s.ghosts=Array.from({length:count},(_,j)=>{let t=count===1?0:j/(count-1),p=s.samples[Math.round(t*(s.samples.length-1))];return{...p,letter:t<.5?s.start.letter:s.end.letter,scale:lerp(s.start.scale,s.end.scale,t)}})}
 return{anchors,segments,ghostCount:segments.reduce((a,s)=>a+s.ghosts.length,0)};
}
export const progressFor=(anchorY,scroll,h)=>clamp((scroll+h*1.22-anchorY)/(h*.72));
export function updateTween(value,target,dt,duration){return lerp(value,target,1-Math.exp(-dt*4/duration));}
export function sampleOffsets(points,t){let i=Math.min(points.length-2,Math.floor(t)),u=clamp(t-i);return{x:lerp(points[i].x,points[i+1].x,u),y:lerp(points[i].y,points[i+1].y,u)}}
export function createGlyphCache(){
 let cache=new Map,hits=0,misses=0;
 function glyph(letter,solid,size,dpr,colour,outlineWidth){const key=JSON.stringify([letter,solid,size,dpr,colour,outlineWidth,'Arial']);if(cache.has(key)){hits++;return cache.get(key)}misses++;let c=document.createElement('canvas'),ctx=c.getContext('2d');ctx.font='900 '+size+'px Arial';let width=Math.ceil(ctx.measureText(letter).width+size*.28),height=Math.ceil(size*1.25);c.width=Math.ceil(width*dpr);c.height=Math.ceil(height*dpr);ctx.scale(dpr,dpr);ctx.font='900 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';ctx.lineWidth=outlineWidth;ctx[solid?'fillStyle':'strokeStyle']=colour;ctx[solid?'fillText':'strokeText'](letter,width/2,height*.5);const item={canvas:c,width,height,dpr};cache.set(key,item);return item;}
 return{glyph,clear:()=>cache.clear(),stats:()=>({hits,misses,size:cache.size})}
}
export function warpGlyph(ctx,img,x,y,scale,phase,amount,frequency,alpha){if(alpha<.001)return 0;const {canvas,width,height,dpr}=img,sw=width*scale,sh=height*scale;ctx.globalAlpha=clamp(alpha);const step=Math.max(2,Math.ceil(height/28));let strips=0;for(let off=0;off<height;off+=step){let n=off/height,waveA=Math.sin(n*frequency*Math.PI*2+phase),waveB=Math.cos(n*frequency*Math.PI*.83-phase*.68),bend=(waveA*.69+waveB*.31)*amount*scale,strip=Math.min(step,height-off);ctx.drawImage(canvas,0,off*dpr,canvas.width,strip*dpr,x-sw*.5+bend,y-sh*.5+off*scale,sw,strip*scale+1.3);strips++}ctx.globalAlpha=1;return strips;}
