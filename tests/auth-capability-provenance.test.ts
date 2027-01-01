import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {CAPABILITY_RECIPES,recipeKey,validateCapabilityCatalog} from '../src/capabilityRegistry'

test('owner auth recipe points to the shared modal and actual extracted SDK action definitions',()=>{
 const recipe=CAPABILITY_RECIPES.find(item=>item.id==='auth');assert(recipe)
 assert.equal(recipeKey(recipe),'auth@1');assert.equal(recipe.scope,'studio-owner')
 assert.deepEqual(recipe.leaves.map(leaf=>leaf.id),['sign-in','verify-session'])
 const expected={
   'src/firebase.ts':['signInWithGoogle','signInWithGithub','signInWithEmail','signUpWithEmail','resetPassword','sendVerificationEmail','reloadCurrentUser'],
   'src/components/AuthModal.tsx':['AuthModal','createGuestAuthActions','createManagedAccountActions'],
   'src/components/authModal/createGuestAuthActions.ts':['export function createGuestAuthActions','await signInWithGoogle()','await signInWithGithub()','await signInWithEmail(','await signUpWithEmail(','await resetPassword('],
   'src/components/authModal/createManagedAccountActions.ts':['export function createManagedAccountActions','await sendVerificationEmail()','await reloadCurrentUser()'],
 } as const
 assert.deepEqual(recipe.source.map(ref=>ref.split(':')[0]),Object.keys(expected))
 for(const [path,markers] of Object.entries(expected)){
  const src=readFileSync(new URL('../'+path,import.meta.url),'utf8')
  for(const marker of markers)assert(src.includes(marker),path+' missing '+marker)
 }
 assert(validateCapabilityCatalog(CAPABILITY_RECIPES).ok)
})
