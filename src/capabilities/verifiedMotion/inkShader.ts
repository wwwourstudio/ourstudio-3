// Original reviewed Organic Ink v1 GLSL algorithm from the prior source receipt; no external runtime.
export const rng=(seed: number)=>{let s=seed;return ()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};};
const shared=`precision highp float;precision highp int;
float hash3(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z)*2.-1.;}
`;
export const vertex=`#version 300 es
${shared} in vec2 pos;out vec2 uv;out vec2 warp;out vec2 mask;uniform float time,inkFreq,grainFreq,inkSpeed,grainSpeed;
void main(){uv=pos*.5+.5;warp=vec2(noise3(vec3(uv*2.,time*.1)),noise3(vec3(uv*2.+vec2(13,9),time*.1)))*.15;mask=vec2(noise3(vec3(uv*inkFreq,time*inkSpeed)),noise3(vec3(uv*grainFreq+vec2(253,-290),time*grainSpeed)));gl_Position=vec4(pos,0,1);}
`;
export const pre=`#version 300 es
${shared} in vec2 uv;in vec2 warp;out vec4 color;uniform vec2 points[12];uniform int count;
void main(){float f1=100.,f2=100.;for(int i=0;i<12;i++){if(i>=count)break;float d=distance(uv+warp,points[i]);if(d<f1){f2=f1;f1=d;}else if(d<f2)f2=d;}color=vec4(vec3(smoothstep(0.,.35,f2-f1)),1);}
`;
export const blur=`#version 300 es
${shared} in vec2 uv;out vec4 color;uniform sampler2D tex;uniform vec2 delta;
void main(){float s=0.,w=0.;for(int i=-8;i<=8;i++){float a=exp(-float(i*i)/32.);s+=texture(tex,uv+delta*float(i)).r*a;w+=a;}color=vec4(vec3(s/w),1);}
`;
export const final=`#version 300 es
${shared} in vec2 uv;in vec2 mask;out vec4 color;uniform sampler2D prepass,blurred,lut,easeA,easeB;uniform vec2 points[12],size,cssSize;uniform int count,stage,combine,blend;uniform float seed,stroke,cross,edge,noise,slant,curve,center,inkGain,grainGain,threshold;
float ease(float x){x=clamp(x,0.,1.);return x<.5?16.*pow(x,5.):1.-.5*pow(2.-2.*x,5.);}
float wave(float x){return sin(mod(x,stroke)/stroke*3.14159265);}
void main(){
float point=0.;for(int i=0;i<12;i++){if(i>=count)break;point=max(point,1.-smoothstep(.008,.012,distance(uv,points[i])));}
float v=texture(prepass,uv).r,b=texture(blurred,uv).r,level=smoothstep(.19,.8,b*.7+.1);
float h=hash3(vec3(floor(gl_FragCoord.xy),seed));float im=clamp((mask.x+.6)/2.6,0.,1.),gm=ease(clamp(mask.y+.6,0.,1.));
vec2 pixel=uv*cssSize;float aw=wave(pixel.x+pixel.y*slant),a=texture(easeA,vec2(aw,.5)).r;
float cb=(uv.y-center)*length(cssSize)*.5,bw=wave(cb),bb=texture(easeB,vec2(bw,.5)).r,cw=wave(cb*(uv.x+curve)),c=texture(easeB,vec2(cw,.5)).r;
float wh=hash3(vec3(floor(gl_FragCoord.xy)+vec2(977,389),seed))*noise;
float comb=a*c;if(combine==1)comb=min(a,c);if(combine==2)comb=max(a,c);if(combine==3)comb=a+c-a*c;if(combine==4)comb=abs(a-c);
float strokes=mix(a,comb,cross),thresholdNoise=strokes*wh,depth=clamp(level+im*inkGain,0.,.85)-h*.5;
float ink=clamp((smoothstep(thresholdNoise,thresholdNoise+edge,depth)+h*.32)/1.32,0.,1.);
float lifted=mix(.1,1.,clamp(level+mix(grainGain,0.,gm),0.,1.)),factor=mix(.8,1.8,h),gn=lifted*factor,grain=clamp((smoothstep(.12,1.,gn)+h*.2)/1.2,0.,1.);
float value=mix(ink,grain,gn);if(blend==1)value=mix(ink,grain,smoothstep(threshold-.05,threshold+.05,gn));if(blend==2)value=mix(ink,grain,gm);if(blend==3)value=mix(ink,grain,clamp(im/.6,0.,1.));if(blend==4)value=min(ink,grain);if(blend==5)value=ink*grain;
float vals[22]=float[22](point,v,b,level,h,im,gm,aw,a,bb,cw,c,wh,strokes,thresholdNoise,depth,ink,lifted,factor/1.8,gn/1.8,grain,value);
if(stage==22)color=texture(lut,vec2(uv.x,.5));else if(stage==23)color=texture(lut,vec2(clamp(value,0.,1.),.5));else color=vec4(vec3(clamp(vals[stage],0.,1.)),1);
}
`;
