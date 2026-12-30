// Explicit wrapper-scoped readability policy. A deterministic solid-surface fallback,
// known generated overlays have a conservative bound; arbitrary gradients/images remain unverified.
export type ContextContrastMode = 'auto' | 'light' | 'dark'
export const CONTEXT_CONTRAST_CSS = `
[data-os-context-fg]{color:var(--os-context-fg)!important}
html[data-os-contrast-measuring] [data-os-contrast-mode],html[data-os-contrast-measuring] [data-os-contrast-mode] *{transition:none!important}
`
// Shared by the preview and exported document. No network, no model, no stored
// derived colors. Legacy projects without a context marker never change.
export const CONTEXT_CONTRAST_SCRIPT = `<script>(() => {
  const roots='[data-os-contrast-mode]';
  const targets='[data-el],h1,h2,h3,h4,h5,h6,p,a,button,label,li,summary,small,strong,span,blockquote';
  const parse=value=>{
    const m=value.match(/^rgba?\\(\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?),\\s*(\\d+(?:\\.\\d+)?)(?:,\\s*(\\d+(?:\\.\\d+)?))?\\s*\\)$/);
    return m ? [+m[1],+m[2],+m[3],m[4]===undefined?1:+m[4]] : null;
  };
  const luminance=rgb=>rgb.slice(0,3).reduce((sum,v,i)=>{const s=v/255;return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)},0);
  const ratio=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const worstRatio=(fg,bounds)=>{
    const actual=luminance(fg),lo=luminance(bounds[0]),hi=luminance(bounds[1]);
    return actual>=lo&&actual<=hi?1:Math.min(ratio(fg,bounds[0]),ratio(fg,bounds[1]));
  };
  // Exact renderer-owned no-media motifs only. Their two layers have maximum
  // alpha .08/.05 (tonal) or .07/.07 (grid); mask can only reduce coverage.
  // Bounds assume any possible sRGB overlay, not a screenshot at one point.
  const generatedOverlay=(node)=>{
    const kind=node.dataset.osGeneratedHero;
    if(!['tonal','grid','plain'].includes(kind)||node.querySelector('.hero-media,img[data-el="hero-img"],video[data-el="hero-img"]'))return null;
    const css=getComputedStyle(node,'::before'),after=getComputedStyle(node,'::after');
    if(after.display!=='none'||css.backgroundColor!=='rgba(0, 0, 0, 0)'||css.mixBlendMode!=='normal'||css.filter!=='none')return null;
    const image=css.backgroundImage;
    if(kind==='plain')return image==='none'?0:null;
    const tokens=Array.from(image.matchAll(/color\\(srgb ([0-9.]+) ([0-9.]+) ([0-9.]+) \\/ (0\\.0[578])\\)/g));
    if(tokens.length!==2||tokens.some(t=>[+t[1],+t[2],+t[3]].some(v=>!Number.isFinite(v)||v<0||v>1)))return null;
    const shape=tokens.reduce((value,match)=>value.replace(match[0],'OVERLAY'),image);
    if(kind==='tonal'&&shape==='radial-gradient(at 95% 14%, OVERLAY, rgba(0, 0, 0, 0) 54%), radial-gradient(at 80% 85%, OVERLAY, rgba(0, 0, 0, 0) 45%)'&&+tokens[0][4]===.08&&+tokens[1][4]===.05)return 1-(1-.08)*(1-.05);
    if(kind==='grid'&&shape==='linear-gradient(to right, OVERLAY 1px, rgba(0, 0, 0, 0) 1px), linear-gradient(OVERLAY 1px, rgba(0, 0, 0, 0) 1px)'&&tokens.every(t=>+t[4]===.07))return 1-(1-.07)**2;
    return null;
  };
  const bounds=(bg,alpha)=>[bg.slice(0,3).map(v=>Math.max(0,Math.floor(v*(1-alpha))-1)),bg.slice(0,3).map(v=>Math.min(255,Math.ceil(v*(1-alpha)+255*alpha)+1))];
  const coloredPseudo=(el,pseudo)=>{
    const cs=getComputedStyle(el,pseudo);
    if(cs.content==='none'||cs.content==='normal'||cs.display==='none')return false;
    // Renderer-owned 20 × 1px kicker line is beside the text, not behind it.
    if(pseudo==='::before'&&el.matches('.kicker')&&el.closest('[data-os-generated-hero]')&&cs.width==='20px'&&cs.height==='1px'&&cs.position==='static'&&cs.backgroundImage==='none')return false;
    const color=parse(cs.backgroundColor);
    return cs.backgroundImage!=='none'||!color||color[3]>0;
  };
  const surface=el=>{
    for(let node=el;node;node=node.parentElement){
      const cs=getComputedStyle(node);
      if(+cs.opacity!==1||cs.mixBlendMode!=='normal'||cs.filter!=='none'||(cs.backdropFilter&&cs.backdropFilter!=='none'))return null;
    }
    for(let node=el;node;node=node.parentElement){
      const cs=getComputedStyle(node);
      // Unknown visual composition deliberately abstains. A solid nearer fill
      // ends background traversal, rather than treating an outer fill as its own.
      if(cs.backgroundImage!=='none'||node.matches('.hero')&&node.querySelector('.hero-media,img[data-el="hero-img"],video[data-el="hero-img"]'))return null;
      const bg=parse(cs.backgroundColor);
      if(!bg)return null;
      if(coloredPseudo(node,'::before')||coloredPseudo(node,'::after')){
        const alpha=generatedOverlay(node);
        if(alpha===null||bg[3]!==1)return null;
        return bounds(bg,alpha);
      }
      if(bg[3]===1)return [bg,bg];
      if(bg[3]!==0)return null;
    }
    return null;
  };
  const apply=()=>{
    document.documentElement.setAttribute('data-os-contrast-measuring','');
    try {
    document.querySelectorAll('[data-os-context-fg]').forEach(el=>{el.removeAttribute('data-os-context-fg');el.style.removeProperty('--os-context-fg')});
    const all=document.querySelectorAll(roots);
    if(!all.length)return;
    all.forEach(root=>root.dataset.osContrastState='solid-policy');
    // Limit to existing renderer elements, ordinary text and controls; leave
    // third-party/media/shadow content alone.
    for(const el of document.querySelectorAll(targets)){
      const root=el.closest(roots);if(!root||el.matches('img,video,svg,canvas,iframe,script,style,input,textarea,select')||el.closest('svg'))continue;
      const mode=root.dataset.osContrastMode;if(!['auto','light','dark'].includes(mode))continue;
      const explicit=el.closest('[data-os-explicit-color]');
      const bg=surface(el);
      if((explicit&&root.contains(explicit)&&explicit!==root)||(el!==root&&el.hasAttribute('data-os-explicit-color'))){
        const ownerFg=parse(getComputedStyle(el).color);if(!bg||!ownerFg||ownerFg[3]!==1||worstRatio(ownerFg,bg)<4.5)root.dataset.osContrastState='unverified';continue;
      }
      if(!bg){root.dataset.osContrastState='unverified';if(mode==='auto')continue}
      if(mode!=='auto'){
        if(root.dataset.osContrastState!=='unverified')root.dataset.osContrastState='forced';
        // Independent contrast-safe filled controls keep their own palette,
        // unless the control itself is the explicitly selected context.
        if(el!==root&&el.matches('a,button')&&bg){const own=parse(getComputedStyle(el).backgroundColor);const fg=parse(getComputedStyle(el).color);if(own&&own[3]===1&&fg&&worstRatio(fg,bg)>=4.5)continue}
      }
      const fg=parse(getComputedStyle(el).color);
      if(mode==='auto'&&fg&&fg[3]===1&&worstRatio(fg,bg)>=4.5)continue;
      const dark=mode==='auto'?worstRatio([0,0,0],bg):0,light=mode==='auto'?worstRatio([255,255,255],bg):0;
      if(mode==='auto'&&Math.max(dark,light)<4.5){root.dataset.osContrastState='unverified';continue}
      const value=mode==='light'?'#ffffff':mode==='dark'?'#000000':dark>=light?'#000000':'#ffffff';
      if(mode!=='auto'&&bg&&worstRatio(mode==='light'?[255,255,255]:[0,0,0],bg)<4.5)root.dataset.osContrastState='unverified';
      el.style.setProperty('--os-context-fg',value);
      el.setAttribute('data-os-context-fg','');
    }
    // Flush the final policy while color transitions are disabled to avoid
    // measuring intermediate colors or briefly showing an unreadable frame.
    void document.documentElement.offsetWidth;
    } finally { document.documentElement.removeAttribute('data-os-contrast-measuring') }
  };
  let pending=false;const refresh=()=>{if(pending||!document.querySelector(roots)&&!document.querySelector('[data-os-context-fg]'))return;pending=true;requestAnimationFrame(()=>{pending=false;apply()})};
  window.osRefreshContextContrast=refresh;
  if(document.querySelector(roots))apply();
  {
    ['pointerover','pointerout','focusin','focusout','transitionend'].forEach(event=>document.addEventListener(event,refresh,true));
    window.addEventListener('resize',refresh);
  }
})()</script>`
