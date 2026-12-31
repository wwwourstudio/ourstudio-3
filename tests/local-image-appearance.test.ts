import assert from 'node:assert/strict'
import test from 'node:test'
import {imageAppearanceFilter,checkedImageAppearance} from '../src/localImageAppearance'
import {checkedCssValue} from '../src/graphParameterStyles'
import {applyDojoGraphEdit} from '../src/dojoGraphEdit'
import {normalizeSite,original} from '../src/builderData'
import {historicalProgress} from '../src/chatProgressPresentation'
import {DOJO_UNAVAILABLE} from '../src/dojoCapabilities'
test('only bounded local appearance edits qualify, never generative or external content',()=>{
 assert.equal(imageAppearanceFilter('Brighten image'),'brightness(1.15)')
 assert.equal(imageAppearanceFilter('Make image black and white'),'grayscale(1)')
 assert.equal(imageAppearanceFilter('Set brightness to 120%'),'brightness(1.2)')
 assert.equal(imageAppearanceFilter('Set saturation to 50%'),'saturate(0.5)')
 for(const p of ['replace the sky','add a dog','make the sky golden hour, add gentle fog','url(https://evil.example)','Set brightness to 1000%','Set contrast to 0%','Brighten image and remove person'])assert.equal(imageAppearanceFilter(p),null,p)
 for(const v of ['url(https://evil.example)','brightness(9)','blur(100px)','grayscale(1);color:red','brightness(1) url(https://evil.example)'])assert.equal(checkedImageAppearance(v),null,v)
 assert.equal(checkedCssValue('filter','grayscale(1)'),'grayscale(1)')
})
test('typed image appearance changes just style, not source data, and old failures are only presented differently',()=>{
 const base=normalizeSite(structuredClone(original)),plan={kind:'style' as const,id:'hero-img',key:'filter' as const,value:'grayscale(1)',shared:false}
 const result=applyDojoGraphEdit(base,plan);assert.deepEqual(result.mediaOverrides,base.mediaOverrides);assert.equal(result.styles['hero-img'].filter,'grayscale(1)');assert.deepEqual({...result,styles:base.styles},base)
 assert.throws(()=>applyDojoGraphEdit(base,{...plan,value:'url(https://evil.example)'}));assert.throws(()=>applyDojoGraphEdit(base,{...plan,shared:true}))
 const originalMessage={prompt:'Change the image',reply:'AI edit failed: '+DOJO_UNAVAILABLE},copy=structuredClone(originalMessage),p=historicalProgress(originalMessage,true,1)
 assert(!p.reply.includes(DOJO_UNAVAILABLE));assert.equal(p.retryDraft,originalMessage.prompt);assert.deepEqual(originalMessage,copy)
})
