import { useEffect, useRef, useState } from 'react'

/** Procedural loading background only; no DOM, image, or framebuffer sampling. */
export function LoaderPointerLens() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const point = useRef({x:.5,y:.5})
  const [active,setActive] = useState(false)
  useEffect(()=>{
    const media=window.matchMedia('(prefers-reduced-motion: reduce)')
    const pointer=(event:PointerEvent)=>{
      if(media.matches||event.pointerType!=='mouse')return
      point.current={x:event.clientX/Math.max(1,innerWidth),y:1-event.clientY/Math.max(1,innerHeight)}
      setActive(true)
    }
    const stop=()=>setActive(false)
    const changed=()=>{if(media.matches)stop()}
    window.addEventListener('pointermove',pointer,{passive:true})
    window.addEventListener('pointercancel',stop)
    window.addEventListener('blur',stop)
    document.documentElement.addEventListener('pointerleave',stop)
    media.addEventListener('change',changed)
    return ()=>{window.removeEventListener('pointermove',pointer);window.removeEventListener('pointercancel',stop);window.removeEventListener('blur',stop);document.documentElement.removeEventListener('pointerleave',stop);media.removeEventListener('change',changed)}
  },[])
  useEffect(()=>{
    if(!active)return
    const canvas=canvasRef.current
    if(!canvas)return
    let gl:WebGLRenderingContext|null=null
    try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false})}catch{return}
    if(!gl)return
    const ctx=gl
    const vertex=ctx.createShader(ctx.VERTEX_SHADER),fragment=ctx.createShader(ctx.FRAGMENT_SHADER),program=ctx.createProgram(),buffer=ctx.createBuffer()
    const dispose=()=>{if(vertex)ctx.deleteShader(vertex);if(fragment)ctx.deleteShader(fragment);if(program)ctx.deleteProgram(program);if(buffer)ctx.deleteBuffer(buffer)}
    if(!vertex||!fragment||!program||!buffer){dispose();return}
    ctx.shaderSource(vertex,'attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}')
    ctx.shaderSource(fragment,`precision mediump float;
      uniform vec2 resolution;uniform vec2 pointer;
      void main(){
        vec2 uv=gl_FragCoord.xy/resolution;
        vec2 q=(uv-pointer)*vec2(resolution.x/resolution.y,1.);
        float r=length(q);float falloff=exp(-pow(r/.16,2.));
        vec2 displacement=q/max(r,.001)*sin(r*31.)*falloff*.012;
        vec2 lensed=q+displacement;
        float shade=.5+.5*sin(dot(lensed,vec2(9.,-13.)));
        gl_FragColor=vec4(.24,.25,.27,falloff*(.045+shade*.065));
      }`)
    ctx.compileShader(vertex);ctx.compileShader(fragment)
    if(!ctx.getShaderParameter(vertex,ctx.COMPILE_STATUS)||!ctx.getShaderParameter(fragment,ctx.COMPILE_STATUS)){dispose();return}
    ctx.attachShader(program,vertex);ctx.attachShader(program,fragment);ctx.linkProgram(program)
    if(!ctx.getProgramParameter(program,ctx.LINK_STATUS)){dispose();return}
    ctx.useProgram(program);ctx.bindBuffer(ctx.ARRAY_BUFFER,buffer);ctx.bufferData(ctx.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),ctx.STATIC_DRAW)
    const position=ctx.getAttribLocation(program,'a'),resolution=ctx.getUniformLocation(program,'resolution'),pointer=ctx.getUniformLocation(program,'pointer')
    if(position<0||!resolution||!pointer){dispose();return}
    ctx.enableVertexAttribArray(position);ctx.vertexAttribPointer(position,2,ctx.FLOAT,false,0,0)
    let x=point.current.x,y=point.current.y,frame=0,stopped=false
    const lost=(event:Event)=>{event.preventDefault();stopped=true;cancelAnimationFrame(frame);canvas.dataset.loaderLens='fallback'}
    canvas.addEventListener('webglcontextlost',lost)
    canvas.dataset.loaderLens='webgl'
    const draw=()=>{
      if(stopped||ctx.isContextLost())return
      const ratio=Math.min(devicePixelRatio||1,1,Math.sqrt(280000/Math.max(1,innerWidth*innerHeight)))
      const w=Math.max(1,Math.round(innerWidth*ratio)),h=Math.max(1,Math.round(innerHeight*ratio))
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      x+=(point.current.x-x)*.18;y+=(point.current.y-y)*.18
      ctx.viewport(0,0,w,h);ctx.uniform2f(resolution,w,h);ctx.uniform2f(pointer,x,y);ctx.drawArrays(ctx.TRIANGLES,0,6)
      frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
    return ()=>{stopped=true;cancelAnimationFrame(frame);canvas.removeEventListener('webglcontextlost',lost);dispose()}
  },[active])
  return active?<canvas ref={canvasRef} data-loader-lens="pending" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />:null
}
