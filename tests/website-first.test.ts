import test from 'node:test'
import assert from 'node:assert/strict'
import {paletteFromAccent} from '../src/brandPalette'
import {contrastRatio} from '../src/branding'
import {allocateLocalGraph} from '../src/localCompute'
import {draftContent,recoverDrafts} from '../src/ownerDrafts'
import {createBlankProject} from '../src/projectStorage'

test('perceptual palette stays in gamut with readable text across saturated, neutral and boundary colors',()=>{
  for(let i=0;i<256;i+=17) for(let j=0;j<256;j+=17) for(let k=0;k<256;k+=17){
    const seed='#'+[i,j,k].map(c=>c.toString(16).padStart(2,'0')).join('')
    const c=paletteFromAccent(seed)
    for(const color of Object.values(c))assert.match(color,/^#[0-9a-f]{6}$/)
    for(const ratio of [contrastRatio(c.bodyBg,c.bodyText),contrastRatio(c.headerBg,c.headerText),
        contrastRatio(c.heroText,c.heroBg),contrastRatio(c.accent,'#f8faf8')])assert.ok(ratio>=4.5,seed)
  }
  assert.throws(()=>paletteFromAccent('red'))
  assert.notDeepEqual(paletteFromAccent('#ff0000'),paletteFromAccent('#0000ff'))
})

test('single-device allocation enforces check budget and prerequisite order',()=>{
  const nodes=[{id:'brand' as const,deps:[]},{id:'header' as const,deps:['brand' as const]}]
  assert.deepEqual(allocateLocalGraph(nodes,2).checks,['brand','header'])
  assert.throws(()=>allocateLocalGraph(nodes,1))
  assert.throws(()=>allocateLocalGraph(nodes.reverse(),2))
  assert.throws(()=>allocateLocalGraph([nodes[1],nodes[1]],2))
})

test('offline recovery keeps base revision, skips no-ops and never recreates confirmed deletions',()=>{
  const project={...createBlankProject('A'),cloudRevision:'base'}
  const remote={...project,cloudRevision:'new',updatedAt:'later'}
  assert.equal(draftContent(project),draftContent(remote))
  assert.deepEqual(recoverDrafts([remote],[{project,pending:true}]).projects,[remote])
  assert.deepEqual(recoverDrafts([],[{project,pending:false}]).projects,[])
  const edit={...project,name:'Local'}
  const local=[{project:edit,pending:true}]
  assert.equal(recoverDrafts([project],local).conflicts.size,0)
  assert.ok(recoverDrafts([],local).conflicts.has(project.id))
  assert.ok(recoverDrafts([remote],local).conflicts.has(project.id))
  assert.equal(recoverDrafts([remote],local).projects[0].cloudRevision,'base')
})
