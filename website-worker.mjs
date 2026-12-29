// Fixed deterministic Neo website action. No model, arbitrary tool, provider or network calls.
import {compileApprovedGraph,repairApprovedGraphLeaf} from './src/graphSiteCompiler.ts';
import {createHash} from 'node:crypto';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const exact=(x,k)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===k.length&&k.every(y=>Object.hasOwn(x,y));
let bytes=0,body='';for await(const part of process.stdin){bytes+=part.length;if(bytes>131072)process.exit(2);body+=part.toString('utf8')}
try{const q=JSON.parse(body);if(!exact(q,['op','plan','approval','site','leaf','previous'])||!['build','repair'].includes(q.op)||!['clinic','service','catalog'].includes(q.plan?.category))throw Error('unsupported exact task');let result;
 if(q.op==='build'){if(q.site!==null||q.leaf!==null||q.previous!==null)throw Error('invalid build');result=await compileApprovedGraph(q.plan,q.approval)}
 else{if(!['about-body','footer-tagline'].includes(q.leaf)||!q.site||!q.previous)throw Error('invalid repair');result=await repairApprovedGraphLeaf(q.site,q.plan,q.approval,q.leaf,q.previous)}
 const out={version:'axiom.neo.website-action.v1',op:q.op,inputHash:sha(q),outputHash:sha(result),result};process.stdout.write(JSON.stringify(out));
}catch{process.exitCode=3;process.stdout.write(JSON.stringify({version:'axiom.neo.website-action.v1',status:'blocked'}))}
