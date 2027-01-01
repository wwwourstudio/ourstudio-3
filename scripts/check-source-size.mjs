import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync,lstatSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createSourceSizeMeter,isMeasuredSource,validateSourceSizeInventory,overSize} from '../src/server/sourceSizePolicy.mjs'

const root=resolve(import.meta.dirname,'..')
const git=(...args)=>execFileSync('git',args,{cwd:root,maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']})
const listed=(buffer)=>[...new Set(buffer.toString('utf8').split('\0').filter(Boolean))].filter(isMeasuredSource)
const read=(path)=>{const full=join(root,path);if(!lstatSync(full).isFile())throw Error('Non-regular source path: '+path);return new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(full))}
const meter=createSourceSizeMeter()
try{
 const argument=process.argv.slice(2)
 if(argument.length>2||argument.length&&!(argument.length===2&&argument[0]==='--base'&&/^[0-9a-f]{40}$/.test(argument[1])))throw Error('Expected --base <exact Git commit SHA>.')
 const base=argument.length?argument[1]:git('rev-parse','HEAD').toString().trim()
 if(!/^[0-9a-f]{40}$/.test(base))throw Error('Exact Git base unavailable.')
 git('cat-file','-e',base+'^{commit}')
 const basePaths=listed(git('ls-tree','-r','--name-only','-z',base))
 const tracked=listed(git('ls-files','-z','--cached'))
 const untracked=listed(git('ls-files','-z','--others','--exclude-standard')).filter(p=>!p.startsWith('.vite-')) // untracked Vite scratch only; tracked sources are always measured
 const currentPaths=[...new Set([...tracked,...untracked])].filter(p=>existsSync(join(root,p)))
 const policyPath='config/source-size-adoption.json'
 const hasPolicy=git('ls-tree','--name-only',base,policyPath).toString().trim()===policyPath
 const current={};for(const p of currentPaths)current[p]=meter.measure(p,read(p))
 const prior={}
 // A one-time adoption inventory explicitly records the combined initial
 // release's accepted legacy debt. Every subsequent gate uses exact base bytes.
 if(hasPolicy){
  const priorPaths=new Set(basePaths),changed=new Set(listed(git('diff','--no-ext-diff','--no-renames','--name-only','-z',base,'--')))
  if(!readFileSync(join(root,policyPath)).equals(git('show',base+':'+policyPath)))throw Error('Initial debt inventory is immutable after adoption.')
  for(const p of currentPaths){if(!priorPaths.has(p))continue;const m=changed.has(p)?meter.measure(p,new TextDecoder('utf-8',{fatal:true}).decode(git('show',base+':'+p))):current[p];if(overSize(m))prior[p]=m}
 }else{
  const raw=JSON.parse(readFileSync(join(root,policyPath),'utf8'))
  if(raw.schema!=='ourstudio.source-size-adoption.v1'||!Array.isArray(raw.acceptedBases)||!raw.acceptedBases.includes(base)||!raw.legacy||Array.isArray(raw.legacy))throw Error('Exact initial source-size adoption record required.')
  if(Object.keys(raw.legacy).some(p=>!basePaths.includes(p)))throw Error('Initial legacy inventory cannot admit newly created paths.')
  Object.assign(prior,raw.legacy)
 }
 // Bootstrap debt entries must be exact source bytes, not adjustable caps.
 if(!hasPolicy){for(const [p,m] of Object.entries(prior)){const a=current[p];if(!a||m.sha256!==a.sha256||m.physical!==a.physical||m.logical!==a.logical||!overSize(a))throw Error('Initial debt inventory differs from actual source: '+p)}}
 const result=validateSourceSizeInventory(current,prior)
 for(const warning of result.warnings)console.warn('SOURCE SIZE WARNING '+warning)
 for(const error of result.errors)console.error('SOURCE SIZE ERROR '+error)
 console.log('Source-size gate: '+currentPaths.length+' measured files, '+result.warnings.length+' target warnings, '+Object.keys(result.legacy).length+' legacy oversized files, '+result.errors.length+' failures.')
 if(result.errors.length)process.exitCode=1
}catch(error){console.error('SOURCE SIZE ERROR '+error.message);process.exitCode=1}finally{meter.close()}
