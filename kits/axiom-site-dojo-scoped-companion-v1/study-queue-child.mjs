// Trusted fixed local child entry. Parent has already reserved a durable exact job.
import {lstatSync,realpathSync,openSync,closeSync,existsSync} from 'node:fs';
import {join,resolve,isAbsolute} from 'node:path';
import {OfflineRegistry} from './registry.mjs';
import {constructStudyGraph,STUDY_ID,studyNode} from './study-runner.mjs';
let raw='';for await(const b of process.stdin){raw+=b;if(Buffer.byteLength(raw)>2048)process.exit(2)}
try{
 const x=JSON.parse(raw);
 if(!x||Object.keys(x).sort().join(',')!=='attempt,dir,id,owner,revision'||!Number.isInteger(x.attempt)||x.attempt<1||x.attempt>3||!isAbsolute(x.dir)||realpathSync(x.dir)!==resolve(x.dir))throw Error('Invalid local task');
 const parent=lstatSync(x.dir);if(!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&0o077)!==0||(typeof process.getuid==='function'&&parent.uid!==process.getuid()))throw Error('Private directory required');
 const graph=constructStudyGraph(x.owner,x.revision,x.id),p=join(x.dir,'reviewed-study-neo-'+graph.tutorial.id+'.sqlite');
 if(!existsSync(p)){try{const fd=openSync(p,'wx',0o600);closeSync(fd)}catch(e){if(e.code!=='EEXIST')throw e}}
 const st=lstatSync(p);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||(st.mode&0o077)!==0||(typeof process.getuid==='function'&&st.uid!==process.getuid()))throw Error('Private receipt shard required');
 const reg=new OfflineRegistry({statePath:p,coreDir:join(x.dir,'no-core'),pythonPath:join(x.dir,'no-python'),studyGraph:graph});
 try{
  if(reg.approveStudyGraph(x.owner).status!=='approved')throw Error('Study enrollment refused');
  const token=reg.openLocalSession(graph.siteId,x.owner),request=JSON.stringify({version:'axiom.site.v1',requestId:'study-'+x.id+'-'+x.attempt,siteId:graph.siteId,sourceRevision:graph.scopeDigest,page:'learning',component:studyNode(x.id),capability:STUDY_ID,kind:'proposal',inputs:{graph:graph.digest},evidence:[]});
  const response=reg.dispatch(token,request);
  if(!response.receipt||!reg.validateReceipt(token,request,JSON.stringify(response.receipt))||response.replayed)throw Error('Uncertain outcome');
  console.log(JSON.stringify({reason:response.reason,receipt:response.receipt,rssBytes:process.memoryUsage().rss,executionWindow:response.executionWindow}));
 }finally{reg.close()}
}catch{process.exitCode=2}
