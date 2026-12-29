import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {test} from 'node:test'
import {AXIOM_DIFFUSION_WEIGHTS_SHA256,verifyDiffusionWeights,verifyDiffusionWeightBytes,runPinnedDiffusion,synthesizeAxiomRaster,runDojoGenerateImages,runDojoSingleImage,runDojoEditImage,encodeRgbaPng,diffusionImageMakerEnabled} from '../src/server/axiomImageMaker.ts'
const hash=(x:Buffer)=>createHash('sha256').update(x).digest('hex')
const mf=Math.fround
const w=32,h=32,n=w*h*3
const artifact=new URL('../src/server/axiom/conditional-diffusion-m1-v2.weights.json',import.meta.url)
// Independent scalar FP32 implementation of original c2cbb610 experiment.swift
// cpuStep and diffusion.metal (blob 1c3eefc7), using identical inputs at every step.
function sourceStep(noisy:Float32Array,g:Float32Array, t:number,weights:number[],alpha:number[]) {
 const out=new Float32Array(n);const pix=(r:Float32Array,x:number,y:number,c:number)=>r[(Math.min(h-1,Math.max(0,y))*w+Math.min(w-1,Math.max(0,x)))*3+c]
 const sub=(a:number,b:number)=>mf(a-b), sum=(a:number,b:number)=>mf(a+b),mul=(a:number,b:number)=>mf(a*b)
 for(let i=0;i<n;i++){
   const c=i%3,x=Math.floor(i/3)%w,y=Math.floor(i/3/w),center=g[i]
   const v=[1];let mean=0
   for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++){v.push(sub(pix(noisy,x+xx,y+yy,c),pix(g,x+xx,y+yy,c)));mean=sum(mean,pix(g,x+xx,y+yy,c))}
   v.push(center,sub(mf(mean/9),center))
   for(let yy=-1;yy<=1;yy++)for(let xx=-1;xx<=1;xx++)if(xx||yy)v.push(sub(pix(g,x+xx*4,y+yy*4,c),center))
   const fx=(x%4+.5)/4-.5,fy=(y%4+.5)/4-.5
   const l=sub(pix(g,x-4,y,c),center),r=sub(pix(g,x+4,y,c),center),u=sub(pix(g,x,y-4,c),center),d=sub(pix(g,x,y+4,c),center)
   const cross=sum(sub(sub(pix(g,x+4,y+4,c),pix(g,x-4,y+4,c)),pix(g,x+4,y-4,c)),pix(g,x-4,y-4,c))
   const corner=sub(pix(g,x+(fx<0?-4:4),y+(fy<0?-4:4),c),center)
   v.push(fx,fy,mul(Math.abs(fx),fx<0?l:r),mul(Math.abs(fy),fy<0?u:d),mul(mul(fx,fx),sum(l,r)),mul(mul(fy,fy),sum(u,d)),mul(mul(fx,fy),cross),mul(Math.abs(mul(fx,fy)),corner))
   assert.equal(v.length,28)
   let p=weights[(t-1)*28]
   for(let j=1;j<28;j++)p=sum(p,mul(weights[(t-1)*28+j],v[j]))
   p=Math.max(-1,Math.min(1,sum(p,center)))
   const a=alpha[t],prev=alpha[t-1],eps=mf(sub(noisy[i],mul(mf(Math.sqrt(a)),p))/mf(Math.sqrt(Math.max(sub(1,a),1e-8))))
   out[i]=sum(mul(mf(Math.sqrt(prev)),p),mul(mf(Math.sqrt(Math.max(0,sub(1,prev)))),eps))
 }
 return out
}
test('pinned weights source identity, detached verification and full independent FP32 reverse chains',()=>{
 const verified=verifyDiffusionWeights();assert(verified.verified&&verified.weights);assert.equal(hash(readFileSync(artifact)),AXIOM_DIFFUSION_WEIGHTS_SHA256)
 const frozen=verified.weights;const before=frozen.weights[0];frozen.weights[0]=100;assert.equal(verifyDiffusionWeights().weights?.weights[0],before);frozen.weights[0]=before
 let max=0, changed=0
 for(let seed=1;seed<=4;seed++){
  const guide=Float32Array.from({length:n},(_,i)=>Math.sin(Math.floor((i%96)/12)+Math.floor(i/384)+i%3+seed)*.5)
  const start=Float32Array.from({length:n},(_,i)=>Math.sin(i*1.7+seed)*2+guide[i]*.09)
  let expected:Float32Array=new Float32Array(start)
  for(let t=16;t>=1;t--)expected=sourceStep(expected,guide,t,frozen.weights,frozen.alpha_bar)
  const actual=runPinnedDiffusion(guide,start)
  for(let i=0;i<n;i++){max=Math.max(max,Math.abs(expected[i]-actual[i]));if(Math.abs(actual[i]-guide[i])>1e-5)changed++}
  assert.deepEqual(runPinnedDiffusion(guide,start),actual)
 }
 assert(max<=5e-6,`FP32 parity max ${max}`);assert(changed>n*3,`learned field differs from raw guide ${changed}`);console.log({maxFP32Error:max,learnedValuesDifferent:changed,fullChains:4,steps:64})
 assert.throws(()=>runPinnedDiffusion(new Float32Array(1),new Float32Array(n)))
 const invalid=new Float32Array(n);invalid[0]=NaN;assert.throws(()=>runPinnedDiffusion(invalid,new Float32Array(n)))
})
function decodeGenerated(png:Buffer){assert(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));const width=png.readUInt32BE(16),height=png.readUInt32BE(20);const len=png.readUInt32BE(33);assert.equal(png.subarray(37,41).toString(),'IDAT');const raw=inflateSync(png.subarray(41,41+len));assert.equal(raw.length,(width*4+1)*height);return {width,height,raw}}
test('all raster output aspect ratios, repeatable output and learned field distinct from guide',()=>{
 for(const [aspect,width,height] of [['1:1',320,320],['16:9',480,270],['4:3',400,300],['3:2',420,280],['3:4',279,372],['9:16',270,480]] as const){
  const a=synthesizeAxiomRaster('warm geometric orbit',aspect);const b=synthesizeAxiomRaster('warm geometric orbit',aspect)
  assert.equal(a.width,width);assert.equal(a.height,height);const d=decodeGenerated(a.png);assert.equal(d.width,width);assert.equal(d.height,height);assert.equal(a.outputSha256,hash(a.png));assert(a.guideFieldSha256!==a.modelFieldSha256);assert.deepEqual(a.png,b.png);assert(new Set(d.raw).size>50)
 }
 const p=runDojoGenerateImages({prompt:'green geometric landscape',aspectRatio:'16:9',batch:2});assert.notEqual(p.a.src,p.b.src);assert.equal(p.dojoReceipt.diffusionSteps,16);assert.equal(p.dojoReceipt.backend,'javascript-cpu');assert.equal(p.dojoReceipt.photorealistic,false);assert.equal(p.dojoReceipt.evidenceFrontierVerified,false);assert.equal(p.dojoReceipt.outputSha256[0],hash(Buffer.from(p.a.src.split(',')[1],'base64')));assert.equal(p.dojoReceipt.outputSha256[1],hash(Buffer.from(p.b.src.split(',')[1],'base64')));assert.equal(p.dojoReceipt.modelFieldSha256?.length,2)
 assert.throws(()=>runDojoGenerateImages({prompt:'x',aspectRatio:'invalid'}));assert.throws(()=>runDojoGenerateImages({prompt:'x',batch:1000}));assert.throws(()=>runDojoSingleImage({prompt:{}}));assert.throws(()=>synthesizeAxiomRaster('x','invalid'));assert.throws(()=>synthesizeAxiomRaster('x','1:1',{seedOffset:Infinity}));
})
test('real PNG edit, honest no diffusion receipt, bad source and unsupported operation refuse',()=>{
 const original=encodeRgbaPng(2,1,new Uint8Array([10,100,200,255,255,128,0,128]));const b64=original.toString('base64')
 const edit=runDojoEditImage({imageData:b64,mimeType:'image/png',prompt:'invert'});const png=Buffer.from(edit.src.split(',')[1],'base64');assert.deepEqual(Array.from(decodeGenerated(png).raw),[0,245,155,55,255,0,127,255,128]);assert.equal(edit.dojoReceipt.diffusionSteps,0);assert.equal(edit.dojoReceipt.weightsSha256,undefined);assert.equal(edit.dojoReceipt.outputSha256[0],hash(png));assert.throws(()=>runDojoEditImage({imageData:b64,prompt:'make a dinosaur'}));assert.throws(()=>runDojoEditImage({imageData:'bm90IHBuZw==',prompt:'invert'}));assert.throws(()=>runDojoEditImage({imageData:b64,mimeType:'image/jpeg',prompt:'invert'}));const broken=Buffer.from(original);broken[50]^=1;assert.throws(()=>runDojoEditImage({imageData:broken.toString('base64'),prompt:'invert'}));assert.throws(()=>encodeRgbaPng(2,1,new Uint8Array(1)))
})
test('experiment default-off; corrupted pinned bytes fail hash admission without mutating shared assets',()=>{
 const old=process.env.OURSTUDIO_AXIOM_IMAGE_EXPERIMENT;const bytes=readFileSync(artifact)
 try{delete process.env.OURSTUDIO_AXIOM_IMAGE_EXPERIMENT;assert.equal(diffusionImageMakerEnabled(),false);process.env.OURSTUDIO_AXIOM_IMAGE_EXPERIMENT='1';assert.equal(diffusionImageMakerEnabled(),true);assert.equal(verifyDiffusionWeightBytes(Buffer.concat([bytes,Buffer.from(' ')])).verified,false);assert.equal(verifyDiffusionWeightBytes(Buffer.alloc(0)).verified,false);assert.equal(verifyDiffusionWeights().verified,true)}finally{if(old===undefined)delete process.env.OURSTUDIO_AXIOM_IMAGE_EXPERIMENT;else process.env.OURSTUDIO_AXIOM_IMAGE_EXPERIMENT=old}
})
