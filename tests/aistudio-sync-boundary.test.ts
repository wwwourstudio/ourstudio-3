import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync} from 'node:fs'
import {dojoStatus} from '../src/dojoCapabilities'
test('verified worker and independent verifier retain exact compatible immutable pins',()=>{
 const pin=(path:string)=>createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex')
 assert.equal(pin('../website-worker.mjs'),'78f818ff2207980df6042dedba33d86fe7bd5bc2e1b266a1c42a586ccd7004de')
 assert.equal(pin('../website-verifier.mjs'),'281f35767386bca7cd9b9d1eb6476d9bccf875247671e98aa5927e0b20b7284f')
})
test('unqualified recovered engines and audit PDF are not active source or public assets',()=>{
 for(const path of ['../src/components/DojoDrillDownPanel.tsx','../src/server/dojoJepaEngine.ts','../src/server/dojoLocalEngine.ts','../tests/axiom-evidence-adapter.test.mjs','../tests/dojoLocalEngine.test.mjs','../public/assets/aistudio/UX_and_dependency_graph_audit_093f0142.pdf'])assert.equal(existsSync(new URL(path,import.meta.url)),false,'Quarantined path requires independent review: '+path)
 const status=dojoStatus()
 assert.equal(status.execution,'none')
 assert.equal(status.productionAuthorized,false)
 assert.equal(status.runtime,'unavailable')
})

test('the reserved AI Studio review attachment directory is never public or present in builds',()=>{
 for(const path of ['../public/assets/aistudio','../dist/assets/aistudio','../dist-local/assets/aistudio'])
  assert.equal(existsSync(new URL(path,import.meta.url)),false,'Review attachments must not be served or copied: '+path)
})
