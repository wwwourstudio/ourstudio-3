export const fields=[['Square',[['size','Square size',0,.95,.01,.4],['lens','Lens distortion',-5,5,.01,1.5]]],['RGB shift',[['red','Red shift',-.05,.05,.001,.01],['green','Green shift',-.05,.05,.001,0],['blue','Blue shift',-.05,.05,.001,-.01]]],['Wave',[['waveFrequency','Wave frequency',0,200,1,10],['waveStrength','Wave strength',0,.1,.001,.01],['waveSpeed','Wave speed',0,5,.01,1]]],['Grain',[['grainFrequency','Grain frequency',.1,20,.1,1],['grainStrength','Grain strength',0,.1,.001,.02],['grainSpeed','Grain speed',0,2,.01,.2]]],['Pointer',[['ease','Pointer easing',.01,1,.01,.1]]]];
const specs=Object.fromEntries(fields.flatMap(([,items])=>items.map(([key,,min,max,step,initial])=>[key,{min,max,step,initial}])));export const defaults=Object.fromEntries(Object.entries(specs).map(([k,v])=>[k,v.initial]));
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
export function value(key,n){const s=specs[key];if(!s||!Number.isFinite(n))throw Error('invalid parameter');return clamp(n,s.min,s.max)}
function dims(a,b){if(!(Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0))throw Error('bad dimensions')}
export function cover(uv,w,h,iw,ih){dims(w,h);dims(iw,ih);let scale=Math.max(w/iw,h/ih);return [(uv[0]-.5)*w/(iw*scale)+.5,(uv[1]-.5)*h/(ih*scale)+.5]}
export function square(uv,pointer,w,h,size){dims(w,h);const s=value('size',size)*Math.min(w,h);if(s===0)return {mask:0,local:[0,0],side:0};let q=[(uv[0]-pointer[0])*w/s,(uv[1]-pointer[1])*h/s];return {mask:+(Math.max(...q.map(Math.abs))<.5),local:q,side:s}}
export function warp(uv,q,side,w,h,dist){const r=q[0]**2+q[1]**2,k=dist>=0?dist*r:(1/(1-dist*r)-1);return [uv[0]-q[0]*k*side/w,uv[1]-q[1]*k*side/h]}
export function channelOffset(q,shift){return q.map(x=>x*2*shift)}
export function damp(current,target,alpha,dt){if(!(dt>=0&&Number.isFinite(dt)))throw Error('bad dt');const a=1-(1-value('ease',alpha))**(dt*60);return current.map((x,i)=>x+(target[i]-x)*a)}
