export const MOTION_CSS = `
  [data-anim-scroll]{will-change:transform,opacity;transition:transform .68s cubic-bezier(.16,1,.3,1),opacity .68s cubic-bezier(.16,1,.3,1)}
  [data-anim-scroll].os-inline-anim,[data-anim-hover].os-inline-anim{display:inline-block}
  :where([data-anim-scroll="fade-up"]:not(.os-in-view)){opacity:0;transform:translate3d(0,26px,0)}
  :where([data-anim-scroll="fade-in"]:not(.os-in-view)){opacity:0}
  :where([data-anim-scroll="zoom-in"]:not(.os-in-view)){opacity:0;transform:scale(.93)}
  :where([data-anim-scroll="slide-left"]:not(.os-in-view)){opacity:0;transform:translate3d(28px,0,0)}
  :where([data-anim-scroll="parallax"]){transition:transform .1s linear;transform:translate3d(0,var(--os-parallax,0px),0)}
  :where([data-anim-scroll].os-in-view:not([data-anim-scroll="parallax"])){opacity:1;transform:translate3d(0,0,0) scale(1)}

  [data-anim-hover]{transition:transform .24s cubic-bezier(.16,1,.3,1),box-shadow .24s ease,filter .24s ease}
  [data-anim-hover="lift"]:hover{transform:translate3d(0,-5px,0);box-shadow:0 14px 28px rgba(0,0,0,.28)}
  [data-anim-hover="scale"]:hover{transform:scale(1.035)}
  [data-anim-hover="glow"]:hover{box-shadow:0 0 0 1px rgba(255,255,255,.35),0 0 28px rgba(230,246,106,.36);filter:brightness(1.08)}
  [data-anim-hover="tilt"]{transform-style:preserve-3d;transform:perspective(700px) rotateX(var(--os-rx,0deg)) rotateY(var(--os-ry,0deg))}
  [data-anim-hover="shimmer"]{position:relative;overflow:hidden}
  [data-anim-hover="shimmer"]::after{content:"";position:absolute;inset:-20% -60%;pointer-events:none;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.32) 50%,transparent 65%);transform:translate3d(-100%,0,0);transition:transform .65s cubic-bezier(.16,1,.3,1);z-index:2}
  [data-anim-hover="shimmer"]:hover::after{transform:translate3d(100%,0,0)}

  .os-shader-host{position:relative;overflow:hidden}
  .os-shader-host > :not(.os-shader-canvas):not(.hero-media){position:relative;z-index:3}
  .os-shader-host > .hero-copy{position:relative;z-index:4}
  .os-shader-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;z-index:1;opacity:0;transition:opacity .32s ease;mix-blend-mode:screen}
  .os-shader-canvas.os-shader-light{mix-blend-mode:normal}
  .os-shader-canvas.os-shader-over{z-index:2}
  .os-shader-canvas.os-shader-active{opacity:1}

  @media(prefers-reduced-motion:reduce){
    [data-anim-scroll]{opacity:1 !important;transform:none !important;transition:none !important}
    [data-anim-hover]{transition:none !important}
    .os-shader-canvas{display:none !important}
  }
`
