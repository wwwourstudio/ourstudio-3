import {useEffect,useRef,useState} from 'react'
import type {KineticParameters} from './registry'
const entrance=[
 [{transform:'translateY(-85%)',opacity:0},{transform:'translateY(5%)',opacity:1,offset:.8},{transform:'none',opacity:1}],
 [{transform:'scaleX(.38)',opacity:0},{transform:'scaleX(1.12)',opacity:1,offset:.76},{transform:'none',opacity:1}],
 [{transform:'scale(.85)',opacity:0,webkitTextStroke:'0 transparent'},{transform:'scale(1.04)',opacity:1,webkitTextStroke:'.045em currentColor',offset:.65},{transform:'none',opacity:1,webkitTextStroke:'0 transparent'}],
 [{transform:'translateX(-45%)',opacity:0},{transform:'none',opacity:1}],
 [{transform:'translateY(60%)',clipPath:'inset(100% 0 0)'},{transform:'none',clipPath:'inset(0)'}],
] satisfies Keyframe[][]
export function KineticPreview({parameters}:{parameters:KineticParameters}){
 const root=useRef<HTMLDivElement>(null),pauseRef=useRef(false),cancelWaves=useRef<()=>void>(()=>{}),[reduced,setReduced]=useState(true),[paused,setPaused]=useState(false),[replay,setReplay]=useState(0),[phase,setPhase]=useState('static')
 useEffect(()=>{const media=matchMedia('(prefers-reduced-motion: reduce)');const update=()=>setReduced(media.matches||typeof Element.prototype.animate!=='function');media.addEventListener('change',update);update();return()=>media.removeEventListener('change',update)},[])
 useEffect(()=>{
  const el=root.current;if(!el||reduced){setPhase('static');return}
  let active=true,visible=false,rest=false,animations=new Set<Animation>(),waves=new Set<Animation>()
  const cancel=(xs:Set<Animation>)=>{xs.forEach(a=>a.cancel());xs.clear()};cancelWaves.current=()=>cancel(waves)
  const add=(node:Element,frames:Keyframe[],options:KeyframeAnimationOptions,group:Set<Animation>)=>{const a=node.animate(frames,options);group.add(a);a.finished.catch(()=>{}).finally(()=>group.delete(a));return a}
  const words=[...el.querySelectorAll<HTMLElement>('[data-kinetic-word]')]
  setPhase('intro')
  let intro:Animation[]=[]
  for(let [i,word] of words.entries()){
   const targets=i===0||i===2?[...word.querySelectorAll('[data-letter]')]:[word.querySelector('[data-ink]')!]
   for(let [j,t]of targets.entries())intro.push(add(t,entrance[i],{duration:parameters.duration,delay:i*Math.round(parameters.duration*.45)+j*30,easing:'cubic-bezier(.18,.82,.32,1.2)',fill:'backwards'},animations))
   const sup=word.querySelector('sup');if(sup)intro.push(add(sup,[{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180,delay:i*Math.round(parameters.duration*.45)+parameters.duration+Math.max(0,targets.length-1)*30,easing:'ease-out',fill:'backwards'},animations))
   const line=word.querySelector('[data-underline]');if(line)intro.push(add(line,[{transform:'scaleX(0)',transformOrigin:'left'},{transform:'scaleX(1)',transformOrigin:'left',offset:.55},{transform:'scaleX(0)',transformOrigin:'right'}],{duration:parameters.duration,delay:i*Math.round(parameters.duration*.45),easing:'ease-out',fill:'backwards'},animations))
  }
  Promise.allSettled(intro.map(a=>a.finished)).then(()=>{if(active){rest=true;setPhase('rest')}})
  const io=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)cancel(waves)},{threshold:.05});io.observe(el)
  const onHidden=()=>{if(document.hidden)cancel(waves)};document.addEventListener('visibilitychange',onHidden)
  const wave=setInterval(()=>{if(!rest||!visible||document.hidden||!parameters.ambient||pauseRef.current)return;let letters=[...el.querySelectorAll('[data-letter]')];for(let[i,l]of letters.entries())add(l,[{transform:'none'},{transform:'translateY(-.08em) scaleY(1.04)',offset:.5},{transform:'none'}],{duration:440,delay:i*18,easing:'ease-in-out'},waves)},3000)
  return()=>{active=false;cancel(animations);cancel(waves);clearInterval(wave);io.disconnect();document.removeEventListener('visibilitychange',onHidden)}
 },[parameters.words.join('\u0000'),parameters.duration,parameters.ambient,reduced,replay])
 return <div ref={root} data-motion-view="kinetic" data-motion-phase={phase} style={{background:parameters.surface,color:parameters.text,padding:'clamp(16px,4vw,48px)',overflow:'hidden'}}>
  <h2 aria-label={parameters.words.join(' ')} style={{font:'900 clamp(28px,8cqw,112px)/1.06 Arial,sans-serif',letterSpacing:'-.045em',margin:'0 0 28px',overflowWrap:'anywhere'}}>
   {parameters.words.map((word,i)=><span key={i} data-kinetic-word={i} style={{display:'inline-block',position:'relative',marginRight:'.10em',maxWidth:'100%',paddingRight:'1.05rem',boxSizing:'border-box',verticalAlign:'baseline'}}><span data-ink style={{display:'inline-block',maxWidth:'100%',transformOrigin:'50% 85%'}}>{reduced||![0,2].includes(i)?word:[...word].map((l,j)=><span data-letter key={j} style={{display:'inline-block'}}>{l}</span>)}</span><sup aria-hidden="true" style={{font:'10px monospace',position:'absolute',right:1,top:1,letterSpacing:0}}>{String(i+1).padStart(2,'0')}</sup>{i===1&&<i data-underline aria-hidden="true" style={{position:'absolute',left:0,right:0,height:'1px',bottom:0,background:'currentColor',transform:'scaleX(0)'}}/>}</span>)}
  </h2>
  {!reduced&&<div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button type="button" onClick={()=>setReplay(v=>v+1)} style={{color:'inherit',background:'transparent',border:'1px solid currentColor',padding:'8px 12px'}}>Replay motion</button>{parameters.ambient&&<button type="button" aria-pressed={paused} onClick={()=>{pauseRef.current=!pauseRef.current;setPaused(pauseRef.current);if(pauseRef.current)cancelWaves.current()}} style={{color:'inherit',background:'transparent',border:'1px solid currentColor',padding:'8px 12px'}}>{paused?'Play ambient':'Pause ambient'}</button>}</div>}
 </div>
}
