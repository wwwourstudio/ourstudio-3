// Independent arithmetic references; never imports original worker or its kernels.
const clamp=x=>Math.min(1,Math.max(0,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const near=(a,b)=>typeof a==='number'&&Number.isFinite(a)&&Math.abs(a-b)<1e-8;
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(v=>Object.hasOwn(x,v));
function ghostFrame(f,w,h){
 if(!exact(f,['w','h','anchors','ghosts','count','progress'])||f.w!==w||f.h!==h||f.count!==150||f.anchors?.length!==7||f.ghosts?.length!==6||f.progress?.length!==4)return false;
 const small=w<650,text='RESIDUE',a=Array.from(text,(letter,i)=>({letter,x:w*(i%2?(small?.7:.76):(small?.3:.24)),y:h*(1.14+i*.83),scale:.78+(i%3)*(small?.07:.13)}));
 const p=(x,y)=>({x,y});
 const blend=(a,b,t)=>p(lerp(a.x,b.x,t),lerp(a.y,b.y,t));
 const decast=(a,b,c,d,t)=>{const u=blend(a,b,t),v=blend(b,c,t),z=blend(c,d,t);return blend(blend(u,v,t),blend(v,z,t),t)};
 const samples=Math.round(55+Math.abs(w*.19)/8),sizes=Array(6).fill(Math.floor(150/6));
 sizes[5]=150-sizes.slice(0,5).reduce((s,v)=>s+v,0);
 if(a.some((v,i)=>!exact(f.anchors[i],['letter','x','y','scale'])||f.anchors[i].letter!==v.letter||!near(f.anchors[i].x,v.x)||!near(f.anchors[i].y,v.y)||!near(f.anchors[i].scale,v.scale)))return false;
 for(let i=0;i<6;i++){
  if(!Array.isArray(f.ghosts[i])||f.ghosts[i].length!==sizes[i])return false;
  const start=a[i],end=a[i+1],bend=(i%2?-1:1)*w*.19,b=p(start.x+bend,lerp(start.y,end.y,.25)),c=p(end.x-bend,lerp(start.y,end.y,.75));
  for(let j=0;j<sizes[i];j++){
   const t=j/(sizes[i]-1),u=Math.round(t*(samples-1))/(samples-1),v=decast(start,b,c,end,u),g=f.ghosts[i][j];
   if(!exact(g,['x','y','letter','scale'])||!near(g.x,v.x)||!near(g.y,v.y)||g.letter!==(t<.5?start.letter:end.letter)||!near(g.scale,lerp(start.scale,end.scale,t)))return false;
  }
 }
 return [0,h,2*h,0].every((scroll,i)=>near(f.progress[i],clamp((scroll+h*1.22-a[0].y)/(h*.72))));
}
function pixelFrame(f,seed){
 if(!exact(f,['seed','cells','blend','widths'])||f.seed!==seed||f.cells?.length!==150||f.blend?.length!==150||f.widths?.length!==5)return false;
 let state=BigInt(seed);const random=()=>{state=(1664525n*state+1013904223n)&4294967295n;return Number(state)/4294967296};
 const cells=Array.from({length:150},(_,id)=>({id,row:Math.floor(id/25),active:false,accent:false,threshold:random()*.88}));
 for(const c of cells)c.active=random()<[.1,.2,.5,.7,1,1][c.row];
 const accents=cells.filter(c=>c.row<4&&c.active).sort((a,b)=>a.threshold-b.threshold).slice(0,6);for(const c of accents)c.accent=true;
 if(cells.some((c,i)=>!exact(f.cells[i],Object.keys(c))||c.id!==f.cells[i].id||c.row!==f.cells[i].row||c.active!==f.cells[i].active||c.accent!==f.cells[i].accent||!near(c.threshold,f.cells[i].threshold)))return false;
 for(let i=0;i<150;i++){if(f.blend[i]?.length!==5)return false;for(let j=0;j<5;j++)if(!near(f.blend[i][j],cells[i].active?clamp(([0,.4,1,.4,0][j]-cells[i].threshold)/.12):0))return false;}
 return equal(f.widths,[0,.25,.5,.75,1].map(t=>Math.max(1,Math.min(632,Math.round(18+(632-18)*t**2.5)))));
}
// Independent fixed coordinate reference, synthetic inputs only.
function cursorResult(r){
 if(!exact(r,['id','stamped','faded','brushes'])||r.stamped?.length!==1024||r.faded?.length!==1024||r.brushes?.length!==6)return false;
 const expected=[];for(let y=0;y<16;y++)for(let x=0;x<16;x++){const distance=Math.sqrt((x-8)*(x-8)+(y-8)*(y-8))/4;const strength=distance>=1?0:.72*Math.pow(1-distance,1.25);expected.push(Math.fround(-strength*.014),0,Math.fround(strength*.35),0)}
 if(expected.some((v,i)=>!near(r.stamped[i],v)||!near(r.faded[i],Math.fround(v*.92**3))))return false;
 // Independently derive each conventional shape mask at the exact sampled coordinates.
 const coords=[[0,0],[.3,.2],[.61,-.13],[1,0]],frac=z=>z-Math.floor(z);
 for(let k=0;k<6;k++){if(r.brushes[k]?.length!==4)return false;
  for(let i=0;i<4;i++){const [x,y]=coords[i],rad=Math.sqrt(x*x+y*y);let a=1;
   if(k===1)a=frac((x+y)*4.5)<.4?1:.05;
   if(k===2)a=((frac(x*4)-.5)**2+(frac(y*4)-.5)**2)<.29**2?1:0;
   if(k===3)a=Math.abs(x)<.18||Math.abs(y)<.18?1:.07;
   if(k===4)a=(Math.floor((x+1)*5)+Math.floor((y+1)*5))%2===0?1:.08;
   if(k===5)a=rad<.48+.36*Math.cos(5*Math.atan2(y,x))?1:.02;
   if(!near(r.brushes[k][i],rad>=1?0:Math.pow(1-rad,1.25)*a))return false;
  }
 }
 return true
}
function squareFrame(f,w,h,iw,ih){
 if(!exact(f,['w','h','iw','ih','cover','q','zero','center','warps','offset','damped'])||!equal([f.w,f.h,f.iw,f.ih],[w,h,iw,ih]))return false;
 const uv=[.63,.42],ratio=(w/h)/(iw/ih),mapped=ratio>=1?[uv[0],.5+(uv[1]-.5)/ratio]:[.5+(uv[0]-.5)*ratio,uv[1]],side=.4*Math.min(w,h),local=[.13*w/side,-.08*h/side];
 const vec=(a,b)=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>near(a[i],v));
 if(!vec(f.cover,mapped)||!exact(f.q,['mask','local','side'])||!vec(f.q.local,local)||!near(f.q.side,side)||f.q.mask!==Number(Math.abs(local[0])<.5&&Math.abs(local[1])<.5)||!exact(f.zero,['mask','local','side'])||f.zero.mask!==0||f.zero.side!==0||!vec(f.zero.local,[0,0])||!exact(f.center,['mask','local','side'])||f.center.mask!==1||!vec(f.center.local,[0,0])||!near(f.center.side,side))return false;
 const rs=local[0]**2+local[1]**2,warpFactor=[-2*rs/(1+2*rs),0,2*rs];
 if(f.warps?.length!==3||!warpFactor.every((k,i)=>vec(f.warps[i],[uv[0]-local[0]*k*side/w,uv[1]-local[1]*k*side/h])))return false;
 return vec(f.offset,local.map(v=>v*.02))&&vec(f.damped,[.6-.5*.9**3,.8-.6*.9**3]);
}
export function verifyStudyResult(id,result){
 if(result?.id!==id)return false;
 if(id==='cursor-trail')try{return cursorResult(result)}catch{return false}
 if(!exact(result,['id','frames'])||result.frames?.length!==3)return false;
 try{return id==='ghost-trails'?[[320,568],[390,844],[1440,900]].every(([w,h],i)=>ghostFrame(result.frames[i],w,h)):id==='pixel-transition'?[1,3812,4294967295].every((s,i)=>pixelFrame(result.frames[i],s)):id==='square-lens'?[[1440,900,960,640],[390,844,960,640],[320,568,300,800]].every(([w,h,iw,ih],i)=>squareFrame(result.frames[i],w,h,iw,ih)):false}catch{return false}
}
