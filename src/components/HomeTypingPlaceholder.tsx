import {useEffect,useState} from 'react'
type Frame={index:number;letters:string[];phase:'typing'|'holding'|'fading'|'static'}
const STEP_MS=56,HOLD_MS=1700,FADE_MS=300
const graphemes=(text:string)=>typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment):Array.from(text)

/** Decorative only. The real textarea value, static label and native placeholder
 * are unchanged; mounting only while idle stops work immediately on focus/input. */
export function HomeTypingPlaceholder({phrases}:{phrases:readonly string[]}){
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
 return <svg aria-hidden="true" className="os-home-placeholder pointer-events-none absolute left-2 top-2 h-6 w-[calc(100%-1rem)] overflow-hidden text-sm sm:text-base text-white/55"
   focusable="false" data-home-placeholder="true" data-phrase-index={frame.index} data-typing-phase={frame.phase}>
   <text x="0" y="12" dominantBaseline="central" fill="currentColor" xmlSpace="preserve">{frame.letters.map((letter,i)=><tspan className="os-home-letter" key={frame.index+':'+i}>{letter}</tspan>)}</text>
 </svg>
}
