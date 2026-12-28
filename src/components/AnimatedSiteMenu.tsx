import {useEffect,useRef,type ReactNode} from 'react'

/** An optional, short procedural sheen over the panel only. No captured DOM,
 * external texture, model runtime, or animation after the menu settles. */
function transientSheen(panel:HTMLElement,open:boolean):()=>void {
  const canvas=document.createElement('canvas')
  canvas.className='os-site-menu-sheen'
  canvas.setAttribute('aria-hidden','true')
  canvas.width=120;canvas.height=80
  let context:WebGLRenderingContext|null=null
  try{context=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true,preserveDrawingBuffer:false})}catch{return ()=>{}}
  if(!context)return ()=>{}
  const gl=context
  const lose=()=>gl.getExtension('WEBGL_lose_context')?.loseContext()
  const vertex=gl.createShader(gl.VERTEX_SHADER),fragment=gl.createShader(gl.FRAGMENT_SHADER),program=gl.createProgram(),buffer=gl.createBuffer()
  let frame=0,timeout=0,disposed=false
  const dispose=()=>{
    if(disposed)return;disposed=true
    cancelAnimationFrame(frame);window.clearTimeout(timeout);document.removeEventListener('visibilitychange',onVisibility);canvas.remove()
    if(vertex)gl.deleteShader(vertex);if(fragment)gl.deleteShader(fragment);if(program)gl.deleteProgram(program);if(buffer)gl.deleteBuffer(buffer)
    lose()
  }
  const onVisibility=()=>{if(document.hidden)dispose()}
  if(!vertex||!fragment||!program||!buffer){dispose();return dispose}
  try {
    gl.shaderSource(vertex,'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}')
    gl.shaderSource(fragment,'precision mediump float;varying vec2 uv;uniform float t;uniform float direction;void main(){float y=mix(t,1.-t,direction);float ridge=exp(-pow((uv.y-y)*8.,2.));float a=.09*ridge*sin(t*3.14159)*(0.65+0.35*cos(uv.x*6.283));gl_FragColor=vec4(vec3(.65,.78,.93)*a,a);}')
    gl.compileShader(vertex);gl.compileShader(fragment)
    if(!gl.getShaderParameter(vertex,gl.COMPILE_STATUS)||!gl.getShaderParameter(fragment,gl.COMPILE_STATUS)){dispose();return dispose}
    gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){dispose();return dispose}
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW)
    const location=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0)
    const time=gl.getUniformLocation(program,'t'),direction=gl.getUniformLocation(program,'direction')
    gl.uniform1f(direction,open?1:0);gl.viewport(0,0,canvas.width,canvas.height)
    panel.appendChild(canvas)
    document.addEventListener('visibilitychange',onVisibility)
    timeout=window.setTimeout(dispose,250)
    const start=performance.now()
    const draw=(now:number)=>{
      if(disposed)return
      const t=Math.min(1,(now-start)/180)
      gl.uniform1f(time,t);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
      if(t<1)frame=requestAnimationFrame(draw);else dispose()
    }
    frame=requestAnimationFrame(draw)
  } catch {dispose()}
  return dispose
}

export function AnimatedSiteMenu({open,id,label,className,children,onEscape}:{
  open:boolean;id:string;label:string;className:string;children:ReactNode;onEscape:()=>void
}) {
  const panel=useRef<HTMLElement>(null)
  const prior=useRef(false)
  useEffect(()=>{
    if(prior.current===open)return
    prior.current=open
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    if(!panel.current||motion.matches)return
    const dispose=transientSheen(panel.current,open)
    const preference=()=>{if(motion.matches)dispose()}
    motion.addEventListener('change',preference)
    return()=>{motion.removeEventListener('change',preference);dispose()}
  },[open])
  return <section ref={panel} id={id} aria-label={label} aria-hidden={!open} inert={!open}
    data-site-menu-open={open?'true':'false'} className={`os-site-menu-motion ${className}`}
    onKeyDownCapture={e=>{if(open&&e.key==='Escape'){e.preventDefault();e.stopPropagation();onEscape()}}}>
    {children}
  </section>
}
