import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {join} from 'node:path'
import {readFileSync,realpathSync,lstatSync} from 'node:fs'
import {validCompiledHomeStylesheet,type CompiledHomeStylesheet} from '../compiledHomeStylesheet.ts'

const sha=(input:string|Buffer)=>createHash('sha256').update(input).digest('hex')
const imports=[
 'src/styles/workspace/foundation-motion.css',
 'src/styles/workspace/assistant-controls.css',
 'src/styles/workspace/account-and-editor-controls.css',
 'src/styles/workspace/activity-and-route-motion.css',
 'src/styles/workspace/home-composer-and-menus.css',
 'src/styles/workspace/route-and-editor-layout.css',
 'src/styles/workspace/map-and-builder-controls.css',
] as const
const remote="@import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@500&family=Inter:wght@400;500;600;700;800&family=Playfair+Display:wght@600;700&family=Space+Grotesk:wght@600;700&family=Syne:wght@700;800&display=swap');"
const localFont="url('/fonts/kodchasan-700-latin.ttf')"
function regular(root:string,path:string,limit:number){
 const p=join(root,path),resolved=realpathSync(p);if(resolved!==p||!resolved.startsWith(root+'/')||!lstatSync(p).isFile()||lstatSync(p).size>limit)throw Error('Exact static stylesheet input unavailable.')
 return readFileSync(p)
}
function text(bytes:Buffer){const s=bytes.toString('utf8');if(!Buffer.from(s).equals(bytes))throw Error('Non-UTF8 stylesheet input.');return s}
/** Trusted pinned compiler operates on data only: exact fixed stylesheet inputs
 * and confined SSR markup. The native scanner receives content, not a project
 * glob/path, and no config/plugin/import hooks are provided to Tailwind. */
export async function renderConfinedHomeStylesheet(root:string,dependencyRoot:string,markup:string,signal:AbortSignal):Promise<CompiledHomeStylesheet|null>{
 if(signal.aborted||Buffer.byteLength(markup)>200_000)return null
 try{
  const source=realpathSync(root),deps=realpathSync(dependencyRoot),lock=JSON.parse(text(regular(source,'package-lock.json',2_000_000)))
  const tailwind=JSON.parse(text(regular(deps,'tailwindcss/package.json',32_000)))
  const scanner=JSON.parse(text(regular(deps,'@tailwindcss/oxide/package.json',32_000)))
  const native=process.platform==='darwin'&&['arm64','x64'].includes(process.arch)?'@tailwindcss/oxide-darwin-'+process.arch:''
  if(!native||lock.packages?.['node_modules/tailwindcss']?.version!==tailwind.version||lock.packages?.['node_modules/@tailwindcss/oxide']?.version!==scanner.version||lock.packages?.['node_modules/'+native]?.version!==scanner.version||JSON.parse(text(regular(deps,native+'/package.json',32_000))).version!==scanner.version||tailwind.exports?.['.']?.require!=='./dist/lib.js'||!/^\d+\.\d+\.\d+$/.test(tailwind.version)||!/^\d+\.\d+\.\d+$/.test(scanner.version))return null
  // The exact snapshot is already manifest-verified before/after this call.
  // Fail closed if imports change; never actually load the external font import.
  const entries=regular(source,'src/index.css',16_000),expected=[remote,"@import 'tailwindcss';",...imports.map(p=>"@import './"+p.slice(4)+"';")].join('\n')
  if(text(entries).trim()!==expected)return null
  const tw=regular(deps,'tailwindcss/index.css',128_000),local=imports.map(p=>regular(source,p,128_000)),assist=regular(source,'src/components/PromptAssistActions.css',128_000),font=regular(source,'public/fonts/kodchasan-700-latin.ttf',100_000)
  const cssInput=[text(tw),...local.map(text),text(assist)].join('\n')
  if(/@(import|plugin|config|source)\b/i.test(cssInput)||cssInput.split(localFont).length!==2)return null
  const input=cssInput.replace(localFont,'url("data:font/ttf;base64,'+font.toString('base64')+'")')
  const {compile}=createRequire(join(deps,'tailwindcss/package.json'))('./dist/lib.js') as typeof import('tailwindcss')
  const {Scanner}=createRequire(join(deps,'@tailwindcss/oxide/package.json'))('./index.js') as typeof import('@tailwindcss/oxide')
  const vocabulary=new Scanner({sources:[]}).scanFiles([{content:markup,extension:'html'}]).sort()
  if(signal.aborted||vocabulary.length>4096||vocabulary.some(t=>Buffer.byteLength(t)>512))return null
  const compiler=await compile(input,{loadModule:async()=>{throw Error('No CSS plugins/config permitted.')},loadStylesheet:async()=>{throw Error('No CSS imports permitted.')}})
  if(signal.aborted)return null
  const css=compiler.build(vocabulary)
  const value={css,inputDigest:sha(JSON.stringify([tailwind.version,scanner.version,sha(entries),sha(tw),...local.map(sha),sha(assist),sha(font)])),vocabularyDigest:sha(JSON.stringify(vocabulary)),markupDigest:sha(markup),tailwindVersion:tailwind.version,scannerVersion:scanner.version}
  return !signal.aborted&&validCompiledHomeStylesheet(value)?value:null
 }catch{return null}
}
