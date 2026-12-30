/** Original fixed grammar; geometry-only, no external provider or asset. */
const clamp = (x, min=0,max=1) => Math.min(max, Math.max(min,x));
const finite = (x,min,max) => typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
export function validate(raw) {
  if (!raw || typeof raw!=='object' || Array.isArray(raw) ||
      Object.keys(raw).sort().join(',')!=='axis,effect,offset,stagger,sticky' ||
      !['vertical','horizontal'].includes(raw.axis) ||
      !['reveal','mask','stagger'].includes(raw.effect) ||
      !finite(raw.offset,0,48) || !finite(raw.stagger,0,.16) ||
      typeof raw.sticky!=='boolean') throw new Error('Unsupported storyboard recipe');
  return Object.freeze({...raw});
}
export function sample(recipe, start, length, viewport, index=0, count=1, reduced=false) {
  const r=validate(recipe);
  if(!finite(start,-1e7,1e7)||!finite(length,1,1e6)||!finite(viewport,1,1e6)||
     !Number.isInteger(index)||!Number.isInteger(count)||count<1||count>8||index<0||index>=count)
    throw new Error('Unsupported geometry');
  const progress=clamp((viewport-start)/(viewport+length));
  const phase=start>=viewport?'before':start+length<=0?'after':progress<.42?'enter':progress>.58?'exit':'center';
  // Decorative layer only. Center is the same independent of direction.
  const distance=Math.abs(2*progress-1);
  const delay=r.effect==='stagger'?r.stagger*index:0;
  const gain=reduced?1:clamp((1-distance-delay)/Math.max(.12, .64-delay));
  const shift=reduced?0:(progress<=.5?1:-1)*r.offset*(1-gain);
  return Object.freeze({progress,phase,gain,shift,mask:reduced||r.effect!=='mask'?0:50*(1-gain)});
}
export function mountStory(root, raw) {
  const recipe=validate(raw);
  if(!(root instanceof HTMLElement))throw new Error('Expected scoped scroll region');
  const scenes=[...root.querySelectorAll(':scope > [data-scene]')];
  if(!scenes.length||scenes.length>12)throw new Error('Unsupported scene count');
  const layers=scenes.map(scene=>[...scene.querySelectorAll('[data-decoration]')]);
  if(layers.some(s=>s.length>8||s.some(e=>e.getAttribute('aria-hidden')!=='true'||e.querySelector('a,button,input,select,textarea,[tabindex]'))))
    throw new Error('Only noninteractive decorative layers supported');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const narrow=matchMedia('(max-width: 700px)');
  let frame=0,disposed=false;
  const horizontal=()=>recipe.axis==='horizontal'&&!reduced.matches&&!narrow.matches;
  root.dataset.story='true';
  function configure(){
    root.dataset.axis=horizontal()?'horizontal':'vertical';
    root.dataset.sticky=String(recipe.sticky&&!reduced.matches&&!narrow.matches&&!horizontal());
  }
  function paint(){
    frame=0;if(disposed)return;
    const isX=horizontal(), box=root.getBoundingClientRect();
    const viewport=(isX?root.clientWidth:innerHeight)||1;
    // Read phase/geometry before writes in this frame.
    const values=scenes.map((scene,i)=>{
      const rect=scene.getBoundingClientRect();
      const start=isX?rect.left-box.left-root.clientLeft:rect.top;
      return {base:sample(recipe,start,isX?rect.width:rect.height,viewport,0,1,reduced.matches),
        layers:layers[i].map((_,j)=>sample(recipe,start,isX?rect.width:rect.height,viewport,j,layers[i].length,reduced.matches))};
    });
    scenes.forEach((scene,i)=>{
      scene.dataset.phase=values[i].base.phase;
      layers[i].forEach((el,j)=>{
        const a=values[i].layers[j];
        el.style.setProperty('--sb-alpha',String(a.gain));
        el.style.setProperty('--sb-x',String(isX?a.shift:0)+'px');
        el.style.setProperty('--sb-y',String(isX?0:a.shift)+'px');
        el.style.setProperty('--sb-mask',String(a.mask)+'%');
      });
    });
  }
  function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(paint)}
  function change(){configure();schedule()}
  // Native document/region scroll only; no event cancellation, no synthetic scroll.
  configure();schedule();
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  root.addEventListener('scroll',schedule,{passive:true});
  reduced.addEventListener('change',change);narrow.addEventListener('change',change);
  const resize=new ResizeObserver(schedule);resize.observe(root);scenes.forEach(s=>resize.observe(s));
  return ()=>{disposed=true;if(frame)cancelAnimationFrame(frame);resize.disconnect();
    window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);
    root.removeEventListener('scroll',schedule);reduced.removeEventListener('change',change);narrow.removeEventListener('change',change);
    delete root.dataset.story;delete root.dataset.axis;delete root.dataset.sticky;
    scenes.forEach((scene,i)=>{delete scene.dataset.phase;layers[i].forEach(el=>['--sb-alpha','--sb-x','--sb-y','--sb-mask'].forEach(key=>el.style.removeProperty(key)))});
  };
}
