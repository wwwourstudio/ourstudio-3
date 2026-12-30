import assert from 'node:assert/strict'
import test from 'node:test'
import {createLocalPromptBrief,createInlinePromptBrief,originalLocalPrompt,advisoryPromptFor} from '../src/promptBrief'
import {detectCategory,encodePlanInputWithBinding} from '../src/plannerContract'
test('bounded local graph projection retains intent and does not supply unknown answers',async()=>{
 for(const [original,category] of [['Build a doctor website','clinic'],['Create a service website','service'],['Build a product catalog website with clean blue and white colors','catalog']] as const){
   const brief=createLocalPromptBrief(original)!
   assert(brief);assert.equal(brief.original,original);assert.equal(brief.category,category);assert.equal(brief.graph.length,8)
   assert.equal(originalLocalPrompt(brief.text),original);assert.equal(detectCategory(advisoryPromptFor(brief.text)),category)
   assert.equal(brief.unknown.length,4)
   const raw=await encodePlanInputWithBinding({intent:'new-site',prompt:advisoryPromptFor(original)})
   const enhanced=await encodePlanInputWithBinding({intent:'new-site',prompt:advisoryPromptFor(brief.text)})
   assert.deepEqual(enhanced,raw);assert.deepEqual(enhanced?.input.answers,[])
   assert(!JSON.stringify(enhanced).includes(original))
   assert.equal(createLocalPromptBrief(brief.text),null)
   const tampered=brief.text.replace('Scope:', 'Changed scope:')
   assert.equal(originalLocalPrompt(tampered),tampered);assert.equal(detectCategory(tampered),'unspecified')
 }
 const b=createLocalPromptBrief('Build a product catalog website with clean blue and white colors')!
 assert.equal(b.requestedPalette,'Clean blue and white');assert(b.unknown.includes('Confirm requested palette'))
})
test('unsupported requests remain untouched; direct blog retains title and style',()=>{
 const blog=createLocalPromptBrief('Create a travel blog called River Journal')!
 assert.equal(blog.category,'blog');assert.equal(blog.declaredTitle,'River Journal');assert.equal(blog.requestedStyle,'travel');assert.equal(originalLocalPrompt(blog.text),blog.original);assert(!blog.unknown.includes('Public blog name'))
 for(const x of ['Delete the store','Generate an image','Build a doctor website! '+ 'x'.repeat(1000)])assert.equal(createLocalPromptBrief(x),null)
 for(const x of ['Design a blue and green photography website','Build a website','Build a doctor site and connect my database']){
   const brief=createLocalPromptBrief(x)!;assert.equal(brief.category,'general');assert.equal(originalLocalPrompt(brief.text),x);assert(brief.graph.includes('dashboard'));assert(brief.graph.includes('release'))
 }
})

test('inline graph paragraph preserves exact original, legacy decoding, and planner binding',async()=>{
 for(const original of ['Build a doctor website','Create a service website','Build a product catalog website with clean blue and white colors','Create a travel blog called River Journal','Design a blue and green photography website','Build a website with appointment booking']){
  const legacy=createLocalPromptBrief(original)!,brief=createInlinePromptBrief(original)!;assert(legacy&&brief);assert.deepEqual(brief.graph,legacy.graph);assert.deepEqual(brief.unknown,legacy.unknown);assert.equal(brief.original,original);assert(brief.text.startsWith(original+'\n\nBuild requirements: '));assert.equal(brief.text.split('\n').length,3);assert.match(brief.text,/Ask me for missing details/);assert.doesNotMatch(brief.text,/Unresolved:|active capabilities|authorized connections/);assert.equal(originalLocalPrompt(brief.text),original);assert.equal(originalLocalPrompt(legacy.text),original);assert.equal(advisoryPromptFor(brief.text),advisoryPromptFor(original));assert.equal(createInlinePromptBrief(brief.text),null);assert.equal(createInlinePromptBrief(legacy.text),null);const altered=brief.text+' Additional user instruction.';assert.equal(originalLocalPrompt(altered),altered);assert.deepEqual(await encodePlanInputWithBinding({intent:'new-site',prompt:advisoryPromptFor(brief.text)}),await encodePlanInputWithBinding({intent:'new-site',prompt:advisoryPromptFor(original)}));
 }
 for(const x of ['Delete the store','Generate an image','Build a doctor website! '+ 'x'.repeat(1000)])assert.equal(createInlinePromptBrief(x),null)
})
