import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildDependencyMap} from '../src/dependencyMap'
import {createDefaultProject} from '../src/projectStorage'
test('Site DNA owns the shared Brand Kit and optional Evolution branch exactly once',()=>{
 const site=createDefaultProject().versions[0].site
 const map=buildDependencyMap(site)
 assert.equal(map.parentMap['group-site-dna'],'site-root')
 assert.equal(map.parentMap['group-theme'],'group-site-dna')
 assert.equal(map.parentMap['leaf-brand-kit'],'group-theme')
 assert.equal(map.parentMap['leaf-evolution'],'group-site-dna')
 assert.match(map.nodeMap['leaf-evolution'].sublabel,/not connected/)
 assert.equal(map.nodeMap['leaf-evolution'].issueCount,0)
 const visit=(n:typeof map.root):string[]=>[n.id,...n.children.flatMap(visit)]
 const ids=visit(map.root)
 assert.equal(ids.length,new Set(ids).size)
 assert.equal(map.nodeMap['group-site-dna'].errorCount,map.nodeMap['group-theme'].errorCount)
 assert.equal(map.root.errorCount,Object.values(map.nodeMap).flatMap(n=>n.issues).filter(i=>i.severity==='error').length)
 const changed=buildDependencyMap({...site,accent:'not-a-color'})
 assert(changed.nodeMap['group-site-dna'].errorCount>0)
 assert.equal(changed.compiled,false)
})
