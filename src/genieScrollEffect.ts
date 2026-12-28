/** A bounded reusable Axiom effect recipe. It samples only a procedural vector map;
 * the approved image is rendered by the browser, not captured/read into GPU memory. */
export const GENIE_SCROLL_RECIPE = 'axiom.motion.genie-scroll/v1' as const
export const GENIE_SCROLL_PARAMETERS = Object.freeze({ progress:'viewport-entry-exit', intensity:34, mapWidth:96, mapHeight:64, maxInstances:4, fallback:'static', reducedMotion:'static' } as const)
export function genieVisibility(top:number,bottom:number,viewport:number):number {
  if(!Number.isFinite(top)||!Number.isFinite(bottom)||!Number.isFinite(viewport)||viewport<=0||bottom<=top)return 0
  return Math.max(0,Math.min(1,(viewport-top)/(viewport*.7),bottom/(viewport*.7)))
}
export const GENIE_SCROLL_CSS = `
html{scroll-behavior:smooth}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto!important}}
[data-anim-scroll="genie-scroll"]{transition:none!important;will-change:auto!important}
`
export const GENIE_SCROLL_SCRIPT = `<script>(function(){
 const media=matchMedia('(prefers-reduced-motion: reduce)'),instances=new Map();
 const ns='http://www.w3.org/2000/svg',clamp=x=>Math.max(0,Math.min(1,x));
 const progress=(top,bottom,vh)=>clamp(Math.min((vh-top)/(vh*.7),bottom/(vh*.7)));
 let frame=0,serial=0,renderer=null,stopped=false,failed=false;
 function makeRenderer(){
   const canvas=document.createElement('canvas');canvas.width=${GENIE_SCROLL_PARAMETERS.mapWidth};canvas.height=${GENIE_SCROLL_PARAMETERS.mapHeight};
   let gl;try{gl=canvas.getContext('webgl',{alpha:false,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:true});}catch{return null}
   if(!gl)return null;
   const vs=gl.createShader(gl.VERTEX_SHADER),fs=gl.createShader(gl.FRAGMENT_SHADER),program=gl.createProgram(),buffer=gl.createBuffer();
   const dispose=()=>{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);if(program)gl.deleteProgram(program);if(buffer)gl.deleteBuffer(buffer)};
   if(!vs||!fs||!program||!buffer){dispose();return null}
   gl.shaderSource(vs,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');
   gl.shaderSource(fs,'precision mediump float;uniform float uProgress;uniform float uDirection;void main(){vec2 uv=gl_FragCoord.xy/vec2(${GENIE_SCROLL_PARAMETERS.mapWidth}.,${GENIE_SCROLL_PARAMETERS.mapHeight}.);float edge=mix(uv.y,1.-uv.y,uDirection);float neck=pow(edge,1.6);float sway=sin(edge*3.14159);float amount=1.-uProgress;float x=(uv.x-.5)*neck*amount*.75;float y=(edge-.5)*amount*.24*sway;gl_FragColor=vec4(.5+x,.5+y,.5,1.0);}');
   gl.compileShader(vs);gl.compileShader(fs);
   if(!gl.getShaderParameter(vs,gl.COMPILE_STATUS)||!gl.getShaderParameter(fs,gl.COMPILE_STATUS)){dispose();return null}
   gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return null}
   gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1,-1,1,1]),gl.STATIC_DRAW);
   const pos=gl.getAttribLocation(program,'a'),u=gl.getUniformLocation(program,'uProgress'),direction=gl.getUniformLocation(program,'uDirection');
   if(pos<0||!u||!direction){dispose();return null}
   gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
   const lost=e=>{e.preventDefault();failed=true;clearAll('fallback');dispose();renderer=null};
   canvas.addEventListener('webglcontextlost',lost);
   return {draw(p,d){if(gl.isContextLost())throw Error('context lost');gl.viewport(0,0,${GENIE_SCROLL_PARAMETERS.mapWidth},${GENIE_SCROLL_PARAMETERS.mapHeight});gl.uniform1f(u,p);gl.uniform1f(direction,d);gl.drawArrays(gl.TRIANGLES,0,6);return canvas.toDataURL('image/png')},dispose(){canvas.removeEventListener('webglcontextlost',lost);dispose()}};
 }
 function clear(rec,status){rec.image.style.filter=rec.previous;rec.svg.remove();rec.target.dataset.genieRenderer=status;delete rec.target.dataset.genieProgress}
 function clearAll(status){for(const rec of instances.values())clear(rec,status);instances.clear()}
 function add(target){
   const img=target.tagName==='IMG'?target:target.matches('[data-el="section-hero"]')?target.querySelector('img[data-el="hero-img"]'):null;
   if(!img||!img.getAttribute('src')||img.closest('[hidden]')||[...instances.values()].some(r=>r.image===img)){target.dataset.genieRenderer='static';return}
   if(!renderer&&!failed)renderer=makeRenderer();
   if(!renderer){failed=true;target.dataset.genieRenderer='fallback';return}
   const svg=document.createElementNS(ns,'svg');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.setAttribute('width','0');svg.setAttribute('height','0');svg.style.cssText='position:absolute;pointer-events:none;overflow:hidden';
   const filter=document.createElementNS(ns,'filter');const id='os-genie-'+(++serial);
   filter.id=id;filter.setAttribute('x','0');filter.setAttribute('y','0');filter.setAttribute('width','100%');filter.setAttribute('height','100%');filter.setAttribute('color-interpolation-filters','sRGB');
   const picture=document.createElementNS(ns,'feImage');picture.setAttribute('x','0');picture.setAttribute('y','0');picture.setAttribute('width','100%');picture.setAttribute('height','100%');picture.setAttribute('preserveAspectRatio','none');picture.setAttribute('result','map');
   const displacement=document.createElementNS(ns,'feDisplacementMap');for(const [key,val] of Object.entries({in:'SourceGraphic',in2:'map',scale:'${GENIE_SCROLL_PARAMETERS.intensity}',xChannelSelector:'R',yChannelSelector:'G'}))displacement.setAttribute(key,val);
   filter.append(picture,displacement);svg.append(filter);document.body.append(svg);
   instances.set(target,{target,image:img,previous:img.style.filter,svg,picture,id,last:'',applied:false});
   target.dataset.genieRenderer='webgl';
 }
 function tick(){
   frame=0;if(stopped||media.matches)return;
   for(const [target,rec] of instances){
     if(!target.isConnected||target.getAttribute('data-anim-scroll')!=='genie-scroll'){clear(rec,'static');instances.delete(target);continue}
     const rect=rec.image.getBoundingClientRect(),vh=Math.max(1,innerHeight);
     const p=progress(rect.top,rect.bottom,vh),d=rect.top+rect.height*.5>vh*.5?1:0;
     target.dataset.genieProgress=p.toFixed(3);
     if(rect.width<1||rect.height<1||rect.bottom<=0||rect.top>=vh||p>=.997){if(rec.applied){rec.image.style.filter=rec.previous;rec.applied=false}continue}
     const quant=Math.round(p*60)/60,key=quant+':'+d;
     try{if(rec.last!==key){rec.picture.setAttribute('href',renderer.draw(quant,d));rec.last=key}if(!rec.applied){rec.image.style.filter=(rec.previous&&rec.previous!=='none'?rec.previous+' ':'')+'url(#'+rec.id+')';rec.applied=true}}
     catch{failed=true;clearAll('fallback');renderer?.dispose();renderer=null;break}
   }
 }
 function schedule(){if(!frame&&!stopped&&!media.matches)frame=requestAnimationFrame(tick)}
 function refresh(){
   if(stopped)return;
   if(media.matches){clearAll('static');if(frame){cancelAnimationFrame(frame);frame=0}return}
   for(const [target,rec] of instances)if(!target.isConnected||target.getAttribute('data-anim-scroll')!=='genie-scroll'){clear(rec,'static');instances.delete(target)}
   for(const target of document.querySelectorAll('[data-anim-scroll="genie-scroll"]')){if(instances.size>=${GENIE_SCROLL_PARAMETERS.maxInstances})break;if(!instances.has(target)&&target.dataset.genieRenderer!=='fallback')add(target)}
   if(!instances.size&&renderer){renderer.dispose();renderer=null}
   schedule()
 }
 const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches?.('[data-anim-scroll="genie-scroll"]')||n.querySelector?.('[data-anim-scroll="genie-scroll"]')))))refresh()});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-anim-scroll']});
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});document.addEventListener('click',schedule,{passive:true});media.addEventListener('change',refresh);
 window.addEventListener('pagehide',()=>{stopped=true;clearAll('static');if(frame)cancelAnimationFrame(frame);observer.disconnect();renderer?.dispose();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);document.removeEventListener('click',schedule);media.removeEventListener('change',refresh)},{once:true});
 refresh();
})();</script>`
