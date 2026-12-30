import {rng,vertex,pre,blur,final} from './inkShader'
import type {InkParameters} from './registry'
type Target={w:number;h:number;t:WebGLTexture;f:WebGLFramebuffer}
type Renderer = {draw:(params:InkParameters,time:number)=>void;dispose:()=>void;programCount:3}
export function createInkRenderer(canvas:HTMLCanvasElement):Renderer|null {
 const context=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,alpha:false})
 if(!context)return null
 const gl:WebGL2RenderingContext=context
 const must=<T,>(v:T|null):T=>{if(!v)throw Error('Renderer resource unavailable');return v}
 const programs:WebGLProgram[]=[],textures:WebGLTexture[]=[],buffers:WebGLBuffer[]=[];let vao:WebGLVertexArrayObject|null=null,targets:Target[]=[],lastSeed=-1,lastPalette='',points:{x:number;y:number;phase:number;drift:number}[]=[]
 const disposeTargets=()=>{for(const a of targets){gl.deleteTexture(a.t);gl.deleteFramebuffer(a.f)}targets=[]}
 const dispose=()=>{disposeTargets();textures.forEach(t=>gl.deleteTexture(t));buffers.forEach(b=>gl.deleteBuffer(b));programs.forEach(p=>gl.deleteProgram(p));if(vao)gl.deleteVertexArray(vao)}
 const compile=(fragment:string)=>{let p=must(gl.createProgram());programs.push(p);for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const){const s=must(gl.createShader(type));gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw Error('Shader compile failed')}gl.attachShader(p,s);gl.deleteShader(s)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Shader link failed');return p}
 const texture=(w:number,h:number,persistent=false)=>{const t=must(gl.createTexture());if(persistent)textures.push(t);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);for(const[a,b]of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t}
 const target=(w:number,h:number)=>{const t=texture(w,h),f=must(gl.createFramebuffer());const item={w,h,t,f};targets.push(item);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer incomplete');return item}
 const uniform=(p:WebGLProgram,name:string,value:number|number[])=>{const u=gl.getUniformLocation(p,name);if(u===null)return;if(Array.isArray(value))gl.uniform2fv(u,value);else if(['stage','count','combine','blend'].includes(name))gl.uniform1i(u,value);else gl.uniform1f(u,value)}
 const bind=(p:WebGLProgram,name:string,t:WebGLTexture,slot:number)=>{gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(gl.getUniformLocation(p,name),slot)}
 const upload=(t:WebGLTexture,w:number,data:Uint8Array)=>{gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,1,gl.RGBA,gl.UNSIGNED_BYTE,data)}
 const easeData=(seed:number,k:number)=>{const r=rng(seed+k*131),p=1.8+r()*4;return new Uint8Array(Array.from({length:256},(_,i)=>{let x=i/255,v=x<.5?.5*(x*2)**p:1-.5*((1-x)*2)**p,a=Math.round(v*255);return[a,a,a,255]}).flat())}
 const paletteData=(colors:InkParameters['colors'])=>{const c=colors.map(x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16)));return new Uint8Array(Array.from({length:2000},(_,i)=>{const x=i/1999*3,j=Math.min(2,Math.floor(x)),m=x-j;return [...c[j].map((v,k)=>Math.round(v*(1-m)+c[j+1][k]*m)),255]}).flat())}
 try {
  const pPre=compile(pre),pBlur=compile(blur),pFinal=compile(final)
  vao=must(gl.createVertexArray());gl.bindVertexArray(vao);const verts:number[]=[],indices:number[]=[]
  for(let y=0;y<=32;y++)for(let x=0;x<=32;x++)verts.push(x/16-1,y/16-1)
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){let a=y*33+x;indices.push(a,a+1,a+33,a+1,a+34,a+33)}
  const vb=must(gl.createBuffer());buffers.push(vb);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW)
  for(const p of programs){let a=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0)}
  const ib=must(gl.createBuffer());buffers.push(ib);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
  const gradient=texture(2000,1,true),easeA=texture(256,1,true),easeB=texture(256,1,true)
  function draw(params:InkParameters,time:number){
   if(gl.isContextLost())throw Error('Context lost')
   let w=Math.max(1,Math.min(1440,Math.round(canvas.clientWidth*Math.min(1.5,devicePixelRatio)))),h=Math.max(1,Math.min(900,Math.round(canvas.clientHeight*Math.min(1.5,devicePixelRatio))))
   if(canvas.width!==w||canvas.height!==h||!targets.length){canvas.width=w;canvas.height=h;disposeTargets();target(Math.max(1,Math.round(w*.25)),Math.max(1,Math.round(h*.25)));target(Math.max(1,Math.round(w*.2)),Math.max(1,Math.round(h*.2)));target(Math.max(1,Math.round(w*.2)),Math.max(1,Math.round(h*.2)))}
   if(params.seed!==lastSeed){let r=rng(params.seed),count=4+Math.floor(r()*9);points=Array.from({length:count},(_,i)=>({x:-.5+r()*2,y:-.5+r()*2,phase:r()*6.28,drift:i<2?.05+r()*.04:0}));upload(easeA,256,easeData(params.seed,0));upload(easeB,256,easeData(params.seed,1));lastSeed=params.seed}
   const k=params.colors.join('');if(k!==lastPalette){upload(gradient,2000,paletteData(params.colors));lastPalette=k}
   const locations=points.flatMap(a=>[a.x+Math.sin(time*.11+a.phase)*a.drift,a.y+Math.cos(time*.073+a.phase)*a.drift])
   const constants={time,inkFreq:1.8,grainFreq:.8,inkSpeed:.06,grainSpeed:.1,seed:params.seed,stroke:params.stroke,cross:1,edge:.4,noise:.5,slant:.1,curve:1.2,center:.9,inkGain:1.1,grainGain:.32,threshold:.5,combine:params.combine,blend:params.blend,stage:params.stage}
   const pass=(p:WebGLProgram,t:Target|null,fn?:()=>void)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t?.f??null);gl.viewport(0,0,t?.w??w,t?.h??h);gl.useProgram(p);for(const[k,v]of Object.entries(constants))uniform(p,k,v);uniform(p,'points',locations);uniform(p,'count',points.length);fn?.();gl.drawElements(gl.TRIANGLES,6144,gl.UNSIGNED_SHORT,0)}
   pass(pPre,targets[0]);pass(pBlur,targets[1],()=>{bind(pBlur,'tex',targets[0].t,0);uniform(pBlur,'delta',[1/targets[0].w,0])});pass(pBlur,targets[2],()=>{bind(pBlur,'tex',targets[1].t,0);uniform(pBlur,'delta',[0,1/targets[1].h])});pass(pFinal,null,()=>{bind(pFinal,'prepass',targets[0].t,0);bind(pFinal,'blurred',targets[2].t,1);bind(pFinal,'lut',gradient,2);bind(pFinal,'easeA',easeA,3);bind(pFinal,'easeB',easeB,4);uniform(pFinal,'size',[w,h]);uniform(pFinal,'cssSize',[canvas.clientWidth,canvas.clientHeight])})
   if(gl.getError()!==gl.NO_ERROR)throw Error('Render failed')
  }
  return {draw,dispose,programCount:3}
 }catch{dispose();return null}
}
