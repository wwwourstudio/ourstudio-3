import {localMotionSha} from './localMotionReceipt'
export const TUTORIAL_GRAPH='1e4f30a95472b3f4f909eb3acadf4c137da92f90d14724a9c4abbe70eec9d73e'
const SOURCE='235146e6aec10098e424234387a63e3ca7d1a97d8f19c97102b578925c549092'
const WORKER='31e1d395bb874f644bcbe10870e34554d1024f9f56572e9131f9e520810f1cc4'
export const TUTORIAL_STAGES=['source','license','scope','parse','capability','graph','design','build','verify','review','rank','receipt','promote'] as const
const policy={version:1,copy_source:false,raw_tutorial_retention:false,network:false,requires_independent_behavior_evidence:true,max_attempts:3}
const canonical=(x:unknown):string=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const sha=(x:unknown)=>localMotionSha(canonical(x))
const isHash=(s:unknown):s is string=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
const exact=(x:unknown,keys:readonly string[])=>!!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k))
const names=['owned-ease-first','owned-ease-second']
export type TutorialStageReceipt={stage:string;receiptHash:string}
export type TutorialLearningSummary={receiptHash:string;replayed:boolean;stages:TutorialStageReceipt[];verifiedJobs:2;executedStages:26}
/** Independent browser receipt and stage-graph verification; not remote identity attestation. */
export async function verifyTutorialReceipt(raw:unknown,boundRevision:{projectId:string;version:number;siteDigest:string}):Promise<TutorialLearningSummary>{
 const fail=()=>{throw Error('Local tutorial receipt did not match the qualified fixture.')}
 const x=raw as any
 if(!exact(x,['scope','fixture','boundRevision','receipt','result','replayed','productionAuthorized'])||x.scope!=='owner-local-operator-only'||x.fixture!=='owned-learning-procedure-v1'||x.productionAuthorized!==false||canonical(x.boundRevision)!==canonical(boundRevision)||typeof x.replayed!=='boolean')return fail()
 const r=x.receipt,t=x.result
 if(!r||!t||r.version!=='axiom.site-dojo-runtime.offline.v1'||r.siteId!=='axiom-tutorial-learning-offline'||r.principalId!=='synthetic-tutorial-owner'||r.sourceRevision!==TUTORIAL_GRAPH||r.graphDigest!==TUTORIAL_GRAPH||r.requestId!=='tutorial-'+TUTORIAL_GRAPH.slice(0,56)||r.taskKind!=='owned-tutorial-learning-recipe-v1'||r.recipeId!=='owned-learning-procedure-v1'||r.sourcePin!==SOURCE||r.workerPin!==WORKER||r.policyHash!==await sha(policy)||r.outcome!=='tutorial_fixture_verified'||r.behaviorFixtureVerified!==true||r.learnedModel!==false||r.productionAuthorized!==false||!isHash(r.dojoId)||!isHash(r.instanceId)||!isHash(r.receiptHash)||!isHash(r.resultHash))return fail()
 const {receiptHash,...body}=r
 if(receiptHash!==await sha(body)||r.resultHash!==await sha(t)||r.artifactPinsDigest!==await sha({'procedure.json':TUTORIAL_GRAPH,'owned-original.mjs':SOURCE,'worker.mjs':WORKER}))return fail()
 if(t.schema!=='axiom.tutorial-learning.fixture.v1'||t.reservedAttempts!==6||t.startedAttempts!==2||t.slotBudget!==2||t.executedStages!==26||t.learnedModel!==false||t.productionAuthorized!==false||!Array.isArray(t.jobs)||t.jobs.length!==2||canonical(t.rounds)!==canonical(TUTORIAL_STAGES.map(stage=>names.map(name=>name+':1:'+stage))))return fail()
 const definitions=Object.fromEntries(TUTORIAL_STAGES.map((stage,i)=>[stage,{version:1,parents:i?[TUTORIAL_STAGES[i-1]]:[]}]))
 const subjects:Record<string,unknown>={source:SOURCE,license:'self-authored-fixture-only',scope:'original deterministic ease function; no network or media',parse:'no external tutorial body',capability:'bounded numeric interpolation',graph:definitions,design:'original quadratic ease in-out',build:SOURCE,verify:[0,12.5,50,87.5,100],review:'numeric behavior only',rank:'exact five-point fixture',receipt:'method notes and verified results',promote:'local recipe only'}
 const all:TutorialStageReceipt[]=[]
 for(let j=0;j<2;j++){
  const job=t.jobs[j]
  if(!exact(job,['job','attempt','stages','state'])||job.job!==names[j]||job.attempt!==1||job.state!=='verified'||!exact(job.stages,TUTORIAL_STAGES))return fail()
  for(const [i,stage] of TUTORIAL_STAGES.entries()){
   const n=job.stages[stage],parents=i?{[TUTORIAL_STAGES[i-1]]:job.stages[TUTORIAL_STAGES[i-1]].receiptHash}:{}
   const evidence:Record<string,unknown>={fixture:'owned-ease',stage,artifactHash:await sha(subjects[stage])}
   if(stage==='license')evidence.licenseAllowed=true
   if(stage==='design')evidence.original=true
   if(stage==='verify')evidence.behavior=subjects.verify
   if(stage==='receipt')evidence.notesHash=await sha('Independent fixture result plus method notes; no copied tutorial content.')
   const expected={job:names[j],attempt:1,stage,definition:definitions[stage],parents,policyHash:r.policyHash,evidence}
   if(canonical(n)!==canonical({...expected,receiptHash:await sha(expected)}))return fail()
   all.push({stage,receiptHash:n.receiptHash})
  }
 }
 return {receiptHash,replayed:x.replayed,stages:all,verifiedJobs:2,executedStages:26}
}

/** Exact locally reviewed shader fragment; never a repository execution grant.
 * The source-review provenance is authenticated by the caller's independent read port. */
export type ReviewedShaderPin={repository:string;revision:string;path:string;referenceBlob:string;referenceSha256:string;dependencies:[];renderPasses:1;license:'MIT';licenseSha256:string;reviewReceiptDigest:string;normalizedSha256:string}
export type ReviewedShaderScope={ownerId:string;projectId:string;revision:number}
export type ReviewedShaderInput={schema:'ourstudio.reviewed-fragment-shader.v1';scope:ReviewedShaderScope;siteDigest:string;sourcePin:ReviewedShaderPin;text:string;controls:[number,number,number,number]}
export type ShaderFrameWitness={width:number;height:number;time:number;pixelDigest:string;opaquePixels:number}
export const shaderWitnessFrames=Object.freeze([Object.freeze({width:64,height:64,time:0}),Object.freeze({width:96,height:64,time:1})] as const)
export const shaderHash=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v)
const shaderKeys=(v:unknown,keys:string)=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys
export function validShaderWitnesses(value:unknown):value is ShaderFrameWitness[]{return Array.isArray(value)&&value.length===shaderWitnessFrames.length&&value.every((w,i)=>shaderKeys(w,'height,opaquePixels,pixelDigest,time,width')&&w.width===shaderWitnessFrames[i].width&&w.height===shaderWitnessFrames[i].height&&w.time===shaderWitnessFrames[i].time&&w.opaquePixels===w.width*w.height&&shaderHash(w.pixelDigest))}
export function validReviewedShaderInput(value:unknown):value is ReviewedShaderInput{
 if(!shaderKeys(value,'controls,schema,scope,siteDigest,sourcePin,text'))return false
 const v=value as ReviewedShaderInput,p=v.sourcePin,s=v.scope
 return v.schema==='ourstudio.reviewed-fragment-shader.v1'&&shaderKeys(s,'ownerId,projectId,revision')&&[s.ownerId,s.projectId].every(x=>typeof x==='string'&&/^[A-Za-z0-9_:-]{1,128}$/.test(x))&&Number.isSafeInteger(s.revision)&&s.revision>=0&&shaderHash(v.siteDigest)&&shaderKeys(p,'dependencies,license,licenseSha256,normalizedSha256,path,referenceBlob,referenceSha256,renderPasses,repository,reviewReceiptDigest,revision')&&typeof p.repository==='string'&&/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(p.repository)&&p.repository.length<=240&&typeof p.revision==='string'&&/^[a-f0-9]{40}$/.test(p.revision)&&typeof p.path==='string'&&p.path.length<=260&&/^(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.glsl$/.test(p.path)&&typeof p.referenceBlob==='string'&&/^[a-f0-9]{40}$/.test(p.referenceBlob)&&p.renderPasses===1&&Array.isArray(p.dependencies)&&p.dependencies.length===0&&p.license==='MIT'&&[p.referenceSha256,p.licenseSha256,p.normalizedSha256,p.reviewReceiptDigest].every(shaderHash)&&Array.isArray(v.controls)&&v.controls.length===4&&v.controls.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1)&&typeof v.text==='string'&&boundedReviewedShaderText(v.text)
}
/** A deliberately small finite fragment subset. Unknown studies remain blocked,
 * not silently rewritten or evaluated. No loops, other functions, macros,
 * texture samplers, external channels, arrays, or arbitrary JS are admitted. */
export function boundedReviewedShaderText(text:string){
 if(typeof text!=='string'||!text.trim()||new TextEncoder().encode(text).length>8192||/[^\x09\x0a\x0d\x20-\x7e]/.test(text))return false
 const clean=text.replace(/\/\*[\s\S]*?\*\//g,' ').replace(/\/\/[^\n\r]*/g,' '),match=/^\s*vec4\s+ourstudioShade\s*\(\s*vec2\s+uv\s*,\s*vec2\s+resolution\s*,\s*float\s+time\s*,\s*vec4\s+controls\s*\)\s*\{([\s\S]*)\}\s*$/.exec(clean)
 if(!match)return false
 const body=match[1];if(/[{}#\[\]"'\\]|\/\*|\*\//.test(body)||/\b(?:for|while|do|if|else|switch|case|break|continue|discard|struct|uniform|varying|layout|precision|attribute|inout|out|in|void|sampler\w*|image\w*|atomic\w*|texture\w*|gl_\w*|ourstudioShade)\b/.test(body))return false
 const tok=body.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|(?:<=|>=|==|!=|&&|\|\||\+=|-=|\*=|\/=)|[+\-*/%=<>!?:;,.()]/g)??[]
 if(!tok.length||tok.length>800||tok.join('')!==body.replace(/\s/g,''))return false
 let depth=0,statements=0,returns=0
 const functions=new Set(['float','int','bool','vec2','vec3','vec4','abs','sign','floor','ceil','fract','mod','min','max','clamp','mix','step','smoothstep','length','distance','dot','cross','normalize','reflect','refract','sin','cos','tan','asin','acos','atan','pow','exp','exp2','log','log2','sqrt','inversesqrt','radians','degrees'])
 for(let i=0;i<tok.length;i++){const t=tok[i];if(t==='('&&++depth>16||t===')'&&--depth<0)return false;if(t===';'&&++statements>48)return false;if(t==='return'&&++returns>1)return false;if(/^[A-Za-z_]\w*$/.test(t)&&(t.length>32||tok[i+1]==='('&&!functions.has(t)))return false;if(/^(?:\d|\.\d)/.test(t)&&(!Number.isFinite(Number(t))||Math.abs(Number(t))>1e6))return false}
 return depth===0&&statements>0&&returns===1&&/\breturn\s+[^;]+;\s*$/.test(body)
}
export async function shaderBytesSha(bytes:Uint8Array<ArrayBuffer>){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')}

/** Bounded detached WebGL2 context, called only inside a fresh disposable worker.
 * Never uses a page canvas, external textures, network, media, or supplied JS. */
export async function observeReviewedShader(input:ReviewedShaderInput,onFrame?:(frame:ShaderFrameWitness,pixels:Uint8Array<ArrayBuffer>)=>void):Promise<ShaderFrameWitness[]> {
 if(!validReviewedShaderInput(input)||await shaderBytesSha(new TextEncoder().encode(input.text))!==input.sourcePin.normalizedSha256||typeof OffscreenCanvas==='undefined')throw Error('Exact bounded reviewed fragment required.')
 const canvas=new OffscreenCanvas(96,64),gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,antialias:false,alpha:true,depth:false,stencil:false,premultipliedAlpha:false})
 if(!gl)throw Error('Worker WebGL2 unavailable.')
 const must=<T,>(v:T|null):T=>{if(!v)throw Error('Shader resource unavailable.');return v},shaders:WebGLShader[]=[],program=must(gl.createProgram());let vao:WebGLVertexArrayObject|null=null
 const vertexText='#version 300 es\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));gl_Position=vec4(p*2.0-1.0,0.0,1.0);}'
 const fragmentText='#version 300 es\nprecision highp float;\nuniform vec2 uResolution;uniform float uTime;uniform vec4 uControls;out vec4 outColor;\n'+input.text+'\nvoid main(){vec4 c=ourstudioShade(gl_FragCoord.xy/uResolution,uResolution,uTime,uControls);if(any(isnan(c))||any(isinf(c))){outColor=vec4(0.0);return;}outColor=vec4(clamp(c.rgb,0.0,1.0),1.0);}'
 try{
  for(const [type,source] of [[gl.VERTEX_SHADER,vertexText],[gl.FRAGMENT_SHADER,fragmentText]] as const){const shader=must(gl.createShader(type));shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Reviewed shader compile rejected.');gl.attachShader(program,shader)}
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Reviewed shader link rejected.');gl.useProgram(program);vao=must(gl.createVertexArray());gl.bindVertexArray(vao);gl.disable(gl.BLEND);gl.disable(gl.DITHER);gl.disable(gl.DEPTH_TEST);const result:ShaderFrameWitness[]=[]
  const resolution=gl.getUniformLocation(program,'uResolution'),time=gl.getUniformLocation(program,'uTime'),controls=gl.getUniformLocation(program,'uControls')
  for(const frame of shaderWitnessFrames){if(gl.isContextLost())throw Error('WebGL context lost.');const {width,height}=frame;gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(resolution,width,height);gl.uniform1f(time,frame.time);gl.uniform4fv(controls,input.controls);gl.drawArrays(gl.TRIANGLES,0,3);const pixels=new Uint8Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Shader render/readback rejected.');let opaquePixels=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]===255)opaquePixels++;if(opaquePixels!==width*height)throw Error('Nonfinite or incomplete shader output.');const witness={...frame,pixelDigest:await shaderBytesSha(pixels),opaquePixels};result.push(witness);onFrame?.(witness,pixels)}
  return result
 }finally{if(vao)gl.deleteVertexArray(vao);for(const shader of shaders)gl.deleteShader(shader);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()}
}
