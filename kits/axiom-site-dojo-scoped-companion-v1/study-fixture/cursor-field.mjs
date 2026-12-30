// Independent, authored velocity field. All data is local and bounded.
export const SIZE=200;
export const BRUSHES=['solid','hatch','dots','cross','checker','star'];
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mod=(x,n)=>((x%n)+n)%n;
export function brushWeight(kind,x,y){
 const r=Math.hypot(x,y);if(r>=1)return 0;
 let p=1;
 switch(kind){
  case 'hatch':p=mod((x+y)*4.5,1)<.40?1:.05;break;
  case 'dots':p=Math.hypot(mod(x*4,1)-.5,mod(y*4,1)-.5)<.29?1:0;break;
  case 'cross':p=(Math.abs(x)<.18||Math.abs(y)<.18)?1:.07;break;
  case 'checker':p=mod(Math.floor((x+1)*5)+Math.floor((y+1)*5),2)===0?1:.08;break;
  case 'star':p=r<.48+.36*Math.cos(5*Math.atan2(y,x))?1:.02;break;
 }
 return (1-r)**1.25*p;
}
export function createField(size=SIZE){
 if(!Number.isInteger(size)||size<16||size>256)throw Error('bounded field only');
 return {size,data:new Float32Array(size*size*4),last:null};
}
export function clear(field){field.data.fill(0);field.last=null}
export function leave(field){field.last=null}
export function fade(field,dt,decay=.92){
 const amount=Math.pow(clamp(decay,.6,.995),clamp(dt,0,.1)*60);
 for(let i=0;i<field.data.length;i+=4){field.data[i]*=amount;field.data[i+1]*=amount;field.data[i+2]*=amount}
}
export function stamp(field,x,y,dx,dy,radius,kind,intensity=1,custom=null){
 if(![x,y,dx,dy,radius,intensity].every(Number.isFinite)||x<0||x>1||y<0||y>1||radius<1||radius>48||(!BRUSHES.includes(kind)&&kind!=='custom'))return;
 const size=field.size,a=field.data,cx=x*(size-1),cy=y*(size-1),speed=Math.hypot(dx,dy);
 if(speed<.000001)return;
 const magnitude=clamp(speed*18,.05,1)*clamp(intensity,0,2);
 const ux=-dx/speed,uy=-dy/speed;
 for(let j=Math.max(0,Math.floor(cy-radius));j<=Math.min(size-1,Math.ceil(cy+radius));j++){
  for(let i=Math.max(0,Math.floor(cx-radius));i<=Math.min(size-1,Math.ceil(cx+radius));i++){
   const lx=(i-cx)/radius,ly=(j-cy)/radius;
   const w=kind==='custom'&&custom&&Math.hypot(lx,ly)<1?custom(lx,ly)*(1-Math.hypot(lx,ly))**1.25:brushWeight(kind,lx,ly);
   if(w<=0)continue;
   const k=(j*size+i)*4,v=magnitude*w;
   a[k]=clamp(a[k]+ux*v*.014,-.09,.09);a[k+1]=clamp(a[k+1]+uy*v*.014,-.09,.09);a[k+2]=clamp(a[k+2]+v*.35,0,1);
  }
 }
}
export function step(field,point,dt,opts){
 fade(field,dt,opts.decay);
 if(!point){leave(field);return}
 const last=field.last;field.last=point;
 if(!last)return;
 const dx=point.x-last.x,dy=point.y-last.y,d=Math.hypot(dx,dy);
 if(d<.000005)return;
 const steps=Math.min(14,Math.max(1,Math.ceil(d*field.size/(opts.radius*.35))));
 for(let i=1;i<=steps;i++){const t=i/steps;stamp(field,last.x+dx*t,last.y+dy*t,dx/steps,dy/steps,opts.radius,opts.brush,opts.intensity,opts.custom)}
}
export const energy=field=>field.data.reduce((sum,v,i)=>i%4===2?sum+v:sum,0);
