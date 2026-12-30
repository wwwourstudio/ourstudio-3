export const MODES=Object.freeze([
 ['paper','Print reveal'],['film','Clear sleeve'],['album','Collectible'],['tear','Ragged edge'],['anytear','Free-direction tear'],['decal','Contour label'],['stamp','Perforated ticket'],['door','Surprise flap'],['wall','Layered surface'],['seal','Inspection seal'],['polar','Optical filter'],['instant','Developed print'],['transfer','Dry transfer'],['paint','Paint separation'],['poster','Removed display'],['plaster','Protective patch'],['drop','Move collectible'],['word','Type reveal']
].map(([id,title])=>Object.freeze({id,title})));
const ids=new Set(MODES.map(x=>x.id)); const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export function create(id,now=0,delay=5000){if(!ids.has(id)||!Number.isFinite(now)||!Number.isFinite(delay)||delay<1000||delay>60000) throw Error('invalid configuration');return {id,layer:id==='wall'?3:1,progress:0,removed:false,rub:0,paint:0,placed:false,start:null,vector:[1,0],readyAt:now+delay,delay};}
export function ready(s,now){return (s.id!=='instant'||now>=s.readyAt)&&(s.id!=='transfer'||s.rub>=1);}
export function begin(s,x,y,now){if(![x,y,now].every(Number.isFinite)||x<0||x>1||y<0||y>1||s.removed||!ready(s,now)||s.start)return s;return {...s,start:[x,y],progress:0};}
export function move(s,x,y){if(!s.start||![x,y].every(Number.isFinite))return s;const dx=x-s.start[0],dy=y-s.start[1],d=Math.hypot(dx,dy);if(d<.005)return s;return {...s,vector:[dx/d,dy/d],progress:clamp(d/.85)};}
export function finish(s){if(!s.start)return s;if(s.progress<.62)return {...s,start:null,progress:0};if(s.layer>1)return {...s,layer:s.layer-1,start:null,progress:0};return {...s,start:null,progress:1,removed:true,paint:s.id==='paint'?1:s.paint};}
export function cancel(s){return {...s,start:null,progress:s.removed?1:0};}
export function keyboard(s,now){return finish(move(begin(s,.1,.1,now),.95,.95));}
export function rub(s,amount){if(s.id!=='transfer'||s.removed||!Number.isFinite(amount)||amount<=0)return s;return {...s,rub:clamp(s.rub+amount)};}
export function restore(s,now){return create(s.id,now,s.delay);}
export function place(s){return s.id==='drop'&&s.removed?{...s,placed:true}:s;}
export function squash(s){return s.id==='paint'&&s.removed?{...s,paint:0}:s;}
