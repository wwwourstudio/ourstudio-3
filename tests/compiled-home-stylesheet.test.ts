import {test} from 'node:test'
import assert from 'node:assert/strict'
import {realpathSync} from 'node:fs'
import {safeCompiledHomeCss,validCompiledHomeStylesheet,MAX_COMPILED_HOME_CSS} from '../src/compiledHomeStylesheet'
import {renderConfinedHomeStylesheet} from '../src/server/confinedHomeStylesheet'

test('static CSS artifact rejects remote imports/URLs, HTML breaks, missing artifacts and oversized CSS',()=>{
 assert(safeCompiledHomeCss('.x { color:red; scroll-behavior:smooth; }'))
 assert(safeCompiledHomeCss('@font-face{src:url("data:font/ttf;base64,AAAA=")}'))
 for(const bad of ['',undefined,'@import "https://example.invalid/a.css";','.x{background:url(https://example.invalid/x)}','</style><script>alert(0)</script>','.x{behavior:url(a)}','.x{color:expression(x)}','.x{background:url(data:image/svg+xml,foo)}','x'.repeat(MAX_COMPILED_HOME_CSS+1)])assert.equal(safeCompiledHomeCss(bad),false)
 const value={css:'.x{gap:12px}',inputDigest:'1'.repeat(64),vocabularyDigest:'2'.repeat(64),markupDigest:'3'.repeat(64),tailwindVersion:'4.3.5',scannerVersion:'4.3.5'}
 assert(validCompiledHomeStylesheet(value));assert(!validCompiledHomeStylesheet({...value,markupDigest:'invalid'}));assert(!validCompiledHomeStylesheet({...value,extra:true}))
})

test('lock-pinned static styles compile actual emitted arbitrary utilities only from candidate markup',{skip:process.platform!=='darwin'},async()=>{
 const deps=realpathSync('node_modules'),signal=new AbortController().signal
 const before=await renderConfinedHomeStylesheet(process.cwd(),deps,'<main data-system-home-preview><span class="text-[22px] gap-2.5">Home</span></main>',signal)
 const after=await renderConfinedHomeStylesheet(process.cwd(),deps,'<main data-system-home-preview><span class="text-[18px] gap-[12px]">Home</span></main>',signal)
 assert(before&&after);assert.equal(before.inputDigest,after.inputDigest);assert.notEqual(before.vocabularyDigest,after.vocabularyDigest);assert.notEqual(before.markupDigest,after.markupDigest)
 assert(before.css.includes('font-size: 22px;'));assert(after.css.includes('font-size: 18px;'));assert(after.css.includes('gap: 12px;'));assert(!before.css.includes('.gap-\\[12px\\]'));assert(after.css.includes('.gap-\\[12px\\]'));assert(after.css.includes('data:font/ttf;base64,'))
 const denied=await renderConfinedHomeStylesheet(process.cwd(),deps,'<main data-system-home-preview class="bg-[url(https://example.invalid/x)]">Home</main>',signal)
 assert.equal(denied,null)
 const abort=new AbortController();abort.abort();assert.equal(await renderConfinedHomeStylesheet(process.cwd(),deps,'<main class="text-[18px]"/>',abort.signal),null)
})
