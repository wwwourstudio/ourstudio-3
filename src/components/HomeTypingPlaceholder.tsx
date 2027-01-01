import {useEffect,useLayoutEffect,useRef,useState} from 'react'
type Frame={index:number;letters:string[];phase:'typing'|'holding'|'fading'|'static'}
const STEP_MS=56,HOLD_MS=1700,FADE_MS=300
const graphemes=(text:string)=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment):Array.from(text)

/** Decorative only. The real textarea value, static label and native placeholder
 * are unchanged; mounting only while idle stops work immediately on focus/input. */
/** Exact SVG text measurement, not a guessed character limit. Preserve whole
 * graphemes and reserve room for an ellipsis when the real width is exceeded. */
function fitLetters(svg:SVGSVGElement,letters:string[]){
 const width=svg.clientWidth,probe=document.createElementNS('http://www.w3.org/2000/svg','text')
 probe.setAttribute('visibility','hidden');probe.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve')
 svg.append(probe)
 const measure=(text:string)=>{probe.textContent=text;return probe.getComputedTextLength()}
 try{
  if(measure(letters.join(''))<=width)return letters
  if(measure('…')>width)return []
  let low=0,high=letters.length
  while(low<high){const mid=Math.ceil((low+high)/2);if(measure(letters.slice(0,mid).join('')+'…')<=width)low=mid;else high=mid-1}
  return [...letters.slice(0,low),'…']
 }finally{probe.remove()}
}

export function HomeTypingPlaceholder({phrases}:{phrases:readonly string[]}){
 const svg=useRef<SVGSVGElement>(null),[measurement,setMeasurement]=useState(0)
 const [fit,setFit]=useState<{source:string[];letters:string[]}|null>(null)
 const [frame,setFrame]=useState<Frame>(()=>({index:0,letters:[graphemes(phrases[0]??'What would you like to build?')[0]??''],phase:'typing'}))
 useEffect(()=>{
   const media=window.matchMedia('(prefers-reduced-motion: reduce)')
   const sequences=(phrases.length?phrases:['What would you like to build?']).map(graphemes)
   let timer:number|undefined,active=true
   const schedule=(next:()=>void,delay:number)=>{timer=window.setTimeout(()=>{if(active)next()},delay)}
   function start(){
     if(timer!==undefined)window.clearTimeout(timer)
     if(media.matches){setFrame({index:0,letters:sequences[0],phase:'static'});return}
     function type(index:number,count:number){
       const letters=sequences[index].slice(0,count)
       if(count>=sequences[index].length){
         setFrame({index,letters,phase:'holding'})
         schedule(()=>{setFrame({index,letters,phase:'fading'});schedule(()=>type((index+1)%sequences.length,1),FADE_MS)},HOLD_MS)
       }else{setFrame({index,letters,phase:'typing'});schedule(()=>type(index,count+1),STEP_MS)}
     }
     type(0,1)
   }
   start();media.addEventListener('change',start)
   return()=>{active=false;if(timer!==undefined)window.clearTimeout(timer);media.removeEventListener('change',start)}
 },[JSON.stringify(phrases)])
 useLayoutEffect(()=>{
  const element=svg.current
  if(!element)return
  const update=()=>setMeasurement(n=>n+1),observer=new ResizeObserver(update)
  observer.observe(element);document.fonts?.addEventListener('loadingdone',update)
  return()=>{observer.disconnect();document.fonts?.removeEventListener('loadingdone',update)}
 },[])
 useLayoutEffect(()=>{
  if(!svg.current)return
  const letters=fitLetters(svg.current,frame.letters)
  setFit(old=>letters===frame.letters?null:old?.source===frame.letters&&old.letters.join('')===letters.join('')?old:{source:frame.letters,letters})
 },[frame.letters,measurement])
 const visible=fit?.source===frame.letters?fit.letters:frame.letters
 return <svg ref={svg} aria-hidden="true" className="os-home-placeholder pointer-events-none absolute left-2 top-2 h-6 w-[calc(100%-1rem)] overflow-hidden text-sm sm:text-base text-white/75"
   focusable="false" data-home-placeholder="true" data-phrase-index={frame.index} data-typing-phase={frame.phase}>
   <text x="0" y="12" dominantBaseline="central" fill="currentColor" xmlSpace="preserve">{visible.map((letter,i)=><tspan className="os-home-letter" key={frame.index+':'+i}>{letter}</tspan>)}</text>
 </svg>
}
