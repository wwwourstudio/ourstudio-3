import test from 'node:test'
import assert from 'node:assert/strict'
import {isAxiomChatCommand,parseAxiomChatCommand,validAxiomChatReceipt} from '../src/axiomBrowserRuntime/chat'
test('Dojo specialist commands carry exact inputs, no fabricated curriculum values',()=>{
 assert.deepEqual(parseAxiomChatCommand('Dojo math: a + b ≤ cap'),{kind:'math_proposal',goal:'a + b ≤ cap'})
 assert.deepEqual(parseAxiomChatCommand('Dojo JEPA: [0,.2,.4,.6,.8,1]'),null)
 assert.deepEqual(parseAxiomChatCommand('Dojo JEPA: [0,0.2,0.4,0.6,0.8,1]'),{kind:'teacher_plan',state:[0,.2,.4,.6,.8,1]})
 assert.equal(parseAxiomChatCommand('Dojo JEPA: help me build a website'),null)
 assert.equal(isAxiomChatCommand('build a website'),false)
 assert.equal(isAxiomChatCommand('Dojo math: '),true)
 assert(!validAxiomChatReceipt({sourceCommit:'fake'}))
})
