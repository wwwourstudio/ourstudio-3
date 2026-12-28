/** Axiom reusable media-playhead leaf. Source is an existing owner-approved
 * video; no frames are generated, fetched separately, or held in a cache. */
export const SCROLL_VIDEO_RECIPE='axiom.motion.scroll-video/v1' as const
export const SCROLL_VIDEO_PARAMETERS=Object.freeze({progress:'native-viewport-traversal',maxInstances:3,seekThresholdSeconds:.035,fallback:'approved-poster-or-static',audio:'muted',loop:'source-authored-only' } as const)
export function scrollVideoProgress(top:number,bottom:number,viewport:number):number{
 if(!Number.isFinite(top)||!Number.isFinite(bottom)||!Number.isFinite(viewport)||viewport<=0||bottom<=top)return 0
 return Math.max(0,Math.min(1,(viewport-top)/(viewport+bottom-top)))
}
export const SCROLL_VIDEO_SCRIPT=`<script>(function(){
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),connection=navigator.connection;
 const records=new Map(),limit=${SCROLL_VIDEO_PARAMETERS.maxInstances},threshold=${SCROLL_VIDEO_PARAMETERS.seekThresholdSeconds};
 let frame=0,stopped=false;
 const restricted=()=>motion.matches||connection?.saveData===true||['slow-2g','2g'].includes(connection?.effectiveType);
 const progress=(top,bottom,vh)=>Math.max(0,Math.min(1,(vh-top)/(vh+bottom-top)));
 function seek(record){
  const {video,target}=record;
  if(stopped||restricted()||!target.isConnected||!Number.isFinite(video.duration)||video.duration<=0||video.readyState<1)return
  if(video.seeking)return;const time=Math.max(0,Math.min(Math.max(0,video.duration-.001),record.desired*video.duration));
  if(Math.abs(video.currentTime-time)<threshold)return;
  try{video.currentTime=time;target.dataset.scrollVideoState='seeking'}catch{target.dataset.scrollVideoState='static'}
 }
 function schedule(){if(!frame&&!stopped)frame=requestAnimationFrame(update)}
 function update(){
  frame=0;
  for(const [target,r] of records){
    r.video.pause();r.video.muted=true;
    if(restricted()){target.dataset.scrollVideoState='static';continue}
    const rect=r.video.getBoundingClientRect(),vh=Math.max(1,innerHeight);
    if(rect.width<=0||rect.height<=0)continue;
    r.desired=progress(rect.top,rect.bottom,vh);target.dataset.scrollVideoProgress=r.desired.toFixed(4);
    seek(r);
  }
 }
 function remove(r){
  r.video.pause();r.video.removeEventListener('loadedmetadata',r.metadata);r.video.removeEventListener('seeked',r.seeked);r.video.removeEventListener('error',r.error);
  r.target.dataset.scrollVideoState='static';delete r.target.dataset.scrollVideoProgress
 }
 function refresh(){
  if(stopped)return;
  for(const [target,r] of records)if(!target.isConnected||target.getAttribute('data-anim-scroll')!=='scroll-video'){remove(r);records.delete(target)}
  for(const target of document.querySelectorAll('[data-anim-scroll="scroll-video"]')){
   if(records.size>=limit)break;
   if(records.has(target))continue;
   const video=target.tagName==='VIDEO'?target:target.matches('[data-el="section-hero"]')?target.querySelector('video[data-el="hero-img"]'):null;
   if(!video||!video.getAttribute('src')||[...records.values()].some(r=>r.video===video)){target.dataset.scrollVideoState='static';continue}
   video.pause();video.autoplay=false;video.loop=false;video.muted=true;video.defaultMuted=true;video.playsInline=true;video.preload='metadata';
   const record={video,target,desired:0,metadata:()=>{if(!restricted())schedule()},seeked:()=>{target.dataset.scrollVideoState=restricted()?'static':'scrubbed';seek(record)},error:()=>{target.dataset.scrollVideoState='static'}};
   records.set(target,record);
   video.addEventListener('loadedmetadata',record.metadata);video.addEventListener('seeked',record.seeked);video.addEventListener('error',record.error);
   target.dataset.scrollVideoState=restricted()?'static':'waiting-metadata';
  }
  schedule()
 }
 const observer=new MutationObserver(events=>{if(events.some(r=>r.type==='attributes'||[...r.addedNodes,...r.removedNodes].some(n=>n.nodeType===1&&(n.matches?.('[data-anim-scroll="scroll-video"]')||n.querySelector?.('[data-anim-scroll="scroll-video"]')))))refresh()});
 observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-anim-scroll']});
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule,{passive:true});document.addEventListener('click',schedule,{passive:true});
 motion.addEventListener('change',refresh);connection?.addEventListener('change',refresh);
 window.addEventListener('pagehide',()=>{stopped=true;if(frame)cancelAnimationFrame(frame);observer.disconnect();for(const r of records.values())remove(r);records.clear();window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);document.removeEventListener('click',schedule);motion.removeEventListener('change',refresh);connection?.removeEventListener('change',refresh)},{once:true});
 refresh()
})();</script>`
