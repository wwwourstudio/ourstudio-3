import { test } from 'node:test'
import assert from 'node:assert/strict'
import { questionsFor, BRAND_CHOICES } from '../src/plannerContract'
import { questionnaireSuggestions, requiredAnswerError } from '../src/questionnaireSuggestions'

test('explicit current brief facts are optional suggestions, no guessed or cross-project fact', () => {
 const [id, offer, contact, brand] = questionsFor('catalog')
 const brief='Build a product catalog; Business name: Example Shop; Products: Shoes; Public email: shop@example.invalid'
 for(const [q,value] of [[id,'Example Shop'],[offer,'Shoes'],[contact,'shop@example.invalid']] as const){
  assert.deepEqual(questionnaireSuggestions(q,brief).options,[{value,source:'From your brief'}])
  assert.equal(questionnaireSuggestions(q,'Build a new store').options.length,0)
  assert.equal(questionnaireSuggestions(q).options.length,0)
 }
 assert.equal(questionnaireSuggestions(id,'Business name: First; Business name: Second').options.length,0)
 assert.equal(questionnaireSuggestions(id,'Business name: unknown').options.length,0)
 assert.deepEqual(questionnaireSuggestions(brand,brief).options.map(x=>x.value),BRAND_CHOICES)
})
test('required answers stay open for placeholders and unsupported typed options',()=>{
 const [id, offer, contact, brand]=questionsFor('clinic')
 for(const value of ['','unknown','skip','I do not know','n/a','you decide']) {
   for (const q of [id,offer,contact]) assert.ok(requiredAnswerError(q,value,true))
 }
 assert.ok(requiredAnswerError(id,'x'.repeat(141),true))
 assert.ok(requiredAnswerError(brand,'Made-up palette',true))
 assert.ok(requiredAnswerError(questionsFor('unspecified')[0], 'Other project',true))
 assert.equal(requiredAnswerError(brand,'You decide the creative direction',true),undefined)
 assert.equal(requiredAnswerError(id,'Example Clinic',true),undefined)
})
