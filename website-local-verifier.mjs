// Independent finite result verifier: compare exact approved values, topology, receipt keys and full SiteState.
import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v),sha=x=>createHash('sha256').update(canonical(x)).digest('hex'),eq=(a,b)=>canonical(a)===canonical(b);
const version='axiom.local-text-site.v1',tplSha='24764711b682dc1162e2213b0531e0427540ca0d90101c284d05fc4a024e7d7d';const templates=JSON.parse(readFileSync(new URL('./src/server/axiom/saved-templates.json',import.meta.url)));
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
const hash=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const palettes={'Clean blue and white':{body:'#f8fafc',text:'#102a43',header:'#123a5c',hero:'#e7f0fa',accent:'#1d4ed8'},'Minimal black and white':{body:'#ffffff',text:'#181818',header:'#181818',hero:'#eeeeee',accent:'#222222'},'Warm neutral':{body:'#fcf8f2',text:'#3b2c20',header:'#443120',hero:'#f0e5d5',accent:'#78350f'}};
export function verifyWebsiteAction(q,result){try{
 if(!exact(q,['op','plan','approval','site','leaf','previous'])||!['build','repair'].includes(q.op)||!exact(result,['site','receipt','metrics']))return false;
 const p=q.plan;
 if(!exact(p,['version','projectId','baseVersion','category','evidenceDigest','templateDigest','templateSha','binding','paletteChoice','seal'])||!['clinic','service','catalog'].includes(p.category)||p.version!==version||p.templateSha!==tplSha||!hash(p.evidenceDigest)||!hash(p.seal)||!Number.isSafeInteger(p.baseVersion)||p.baseVersion<0||!/^proj-[a-z0-9-]{4,80}$/.test(p.projectId))return false;
 const {seal,...base}=p;if(sha(base)!==seal)return false;
 const template=p.category==='catalog'?templates.catalog:templates.service,label=p.category==='catalog'?'Products':'Services';
 if(p.templateDigest!==template.templateDigest||!eq(q.approval,{projectId:p.projectId,baseVersion:p.baseVersion,planSeal:p.seal,explicit:true}))return false;
 if(q.op==='build'&&(q.site!==null||q.leaf!==null||q.previous!==null))return false;
 if(q.op==='repair'&&(!['about-body','footer-tagline'].includes(q.leaf)||q.site?.sourceKind!==version||q.site?.buildPhase!=='compiled'||typeof q.site?.textOverrides?.[q.leaf]!=='string'||q.site.textOverrides[q.leaf].trim()!==''))return false;
 if(!exact(p.binding,['input','answers'])||!exact(p.binding.input,['protocol','category','phase','answers'])||p.binding.input.protocol!=='ourstudio.axiom.advisory-plan.v1'||p.binding.input.category!==p.category||!['auto','review'].includes(p.binding.input.phase)||!Array.isArray(p.binding.answers)||p.binding.answers.length!==4||!Array.isArray(p.binding.input.answers)||p.binding.input.answers.length!==4)return false;
 for(const a of p.binding.answers){
  if(!exact(a,['field','value','salt','reference','source'])||!['brand','identity','offer','contact'].includes(a.field)||typeof a.value!=='string'||a.value!==a.value.trim()||a.value.length<1||a.value.length>(a.field==='identity'?140:256)||typeof a.salt!=='string'||!/^[a-f0-9]{32}$/.test(a.salt)||!hash(a.reference))return false;
  if(a.source!==(a.field==='brand'&&a.value==='You decide the creative direction'?'delegated-creative-choice':'explicit-owner-reference')||(/^(?:skipped|skip|unknown|not sure|i don.t know|i do not know|tbd|n\/a|none|you decide(?: the creative direction)?)$/i.test(a.value)&&a.source!=='delegated-creative-choice'))return false;
  if(createHash('sha256').update(Buffer.from(a.salt,'hex')).update(a.value,'utf8').digest('hex')!==a.reference||p.binding.input.answers.filter(x=>eq(x,{field:a.field,reference:a.reference,source:a.source})).length!==1)return false;
 }
 const facts=Object.fromEntries(p.binding.answers.map(a=>[a.field,a.value]));if(Object.keys(facts).sort().join(',')!=='brand,contact,identity,offer')return false;const choice=facts.brand==='You decide the creative direction'?'Clean blue and white':facts.brand;if(choice!==p.paletteChoice||!palettes[choice])return false;const palette=palettes[choice],rows=[];
 for(const n of template.nodes){const parents=n.deps.map(id=>rows.find(r=>r.id===id));if(parents.some(x=>!x))return false;let output;
  if(Object.hasOwn(facts,n.id))output={type:'owner-input',field:n.id,value:facts[n.id]};
  else if(n.id==='header')output={type:'header',identity:facts.identity,palette};
  else if(n.id==='content')output={type:'content',offering:facts.offer,label,palette};
  else if(n.id==='footer')output={type:'footer',contact:facts.contact,palette};
  else if(n.id==='site')output={type:'site-structure',header:parents[0].output,content:parents[1].output,footer:parents[2].output};else return false;
  const key=sha([version,tplSha,p.templateDigest,p.projectId,p.category,n.id,n.claim,n.required.map(f=>facts[f]),parents.map(d=>d.receipt)]),artifact=sha(output),receipt=sha([key,artifact,'independent-site-structure-v1']);rows.push({id:n.id,key,artifact,output,receipt});}
 const onDark={color:'#ffffff',backgroundColor:palette.header},onLight={color:palette.text,backgroundColor:palette.body};
 const former={title:facts.identity,subtitle:facts.offer,accent:palette.accent,compact:false,about:true,sections:['hero','about'],heroOrder:['title','cta'],journeys:[],pricing:[],testimonials:[],faq:[],pages:[{id:'home',name:'Home',slug:'home',sections:['hero','about']}],activePageId:'home',textOverrides:{brand:facts.identity,'footer-brand':facts.identity,'header-cta':'Contact','hero-title':facts.identity,'hero-cta':'View '+label.toLowerCase(),'about-label':label.toUpperCase(),'about-title':label,'about-body':facts.offer,'footer-tagline':facts.contact,'footer-top':'Back to top ↑'},styles:{body:onLight,main:onLight,header:onDark,footer:onDark,'section-hero':{backgroundColor:palette.hero,color:palette.text},'section-about':onLight},mediaOverrides:{},linkOverrides:{'hero-cta':'#about','header-cta':'#contact'},modules:[],buildPhase:'compiled',archetype:'services',sourceKind:version};
 const role=label.toLowerCase();
 const built={...former,sections:['hero'],heroOrder:['title','subtitle','cta'],pages:[{id:'home',name:'Home',slug:'home',sections:['hero']},{id:role,name:label,slug:role,sections:['about']},{id:'contact',name:'Contact',slug:'contact',sections:['contact']}],textOverrides:{...former.textOverrides,'hero-subtitle':facts.offer,'contact-title':'Contact','contact-body':facts.contact},styles:{...former.styles,'section-contact':onLight},linkOverrides:{'hero-cta':'page:'+role,'header-cta':'page:contact'}};
 const candidateReceipt={version,projectId:p.projectId,planSeal:p.seal,templateDigest:p.templateDigest,rows,siteDigest:sha(built)},priorReceipt={...candidateReceipt,siteDigest:sha(former)};
 const expectedReceipt=q.op==='repair'&&eq(q.previous,priorReceipt)?priorReceipt:candidateReceipt;
 const expected=q.op==='build'?built:{...q.site,textOverrides:{...q.site.textOverrides,[q.leaf]:built.textOverrides[q.leaf]}};
 if(q.op==='repair'&&!eq(q.previous,expectedReceipt))return false;
 if(!eq(result.site,expected)||!eq(result.receipt,expectedReceipt))return false;
 return eq(result.metrics,q.op==='build'?{recipes:8,reused:0,invalidated:0}:{recipes:0,reused:8,invalidated:0});
}catch{return false}}
