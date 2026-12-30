import {parentPort,workerData} from 'node:worker_threads'
import {createHash} from 'node:crypto'
import {transformSync} from 'esbuild'
const digest=s=>createHash('sha256').update(s).digest('hex')
try {
 const {jobId,source,before,after,path}=workerData
 if(!/^[a-f0-9]{64}$/.test(jobId)||typeof source!=='string'||typeof before!=='string'||!before||typeof after!=='string')throw Error('invalid source')
 const i=source.indexOf(before)
 if(i<0||source.indexOf(before,i+1)>=0||before===after)throw Error('nonunique or unchanged literal')
 const candidate=source.slice(0,i)+after+source.slice(i+before.length)
 const extension=path.split('.').at(-1),loader=extension==='mjs'?'js':extension
 if(!['ts','tsx','js','css'].includes(loader))throw Error('unsupported compiler leaf')
 // Only a parser/compiler transform of text. No imports resolved, scripts, execution, credentials, or shell.
 const output=transformSync(candidate,{loader,sourcefile:path,target:'es2022',legalComments:'none',sourcemap:false})
 parentPort.postMessage({ok:true,jobId,candidate,beforeSha256:digest(source),afterSha256:digest(candidate),compiledSha256:digest(output.code)})
} catch {parentPort.postMessage({ok:false})}
