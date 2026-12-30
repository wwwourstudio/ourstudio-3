import assert from 'node:assert/strict'
import {test} from 'node:test'
import {projectDisplayName,projectNameAfterBuild} from '../src/projectDisplayName.ts'
import {createBlankProject} from '../src/projectStorage.ts'

test('generic display name uses actual current site title before brief; record and history stay intact',()=>{
 const p=createBlankProject('Untitled project','Build a portfolio website')
 p.versions.push({...p.versions[0],site:{...p.versions[0].site,title:'Riverside Studio'}});p.current=1
 const snapshot=JSON.stringify(p)
 assert.equal(projectDisplayName(p),'Riverside Studio')
 assert.equal(JSON.stringify(p),snapshot)
 assert.equal(projectDisplayName({...p,name:'Owner chosen label'}),'Owner chosen label')
 assert.equal(projectNameAfterBuild('Owner chosen label','Rebuilt website'),'Owner chosen label')
 assert.equal(projectNameAfterBuild('Untitled project','Riverside Studio'),'Riverside Studio')
})
test('explicit brief name or neutral placeholder never alters project ID or original prompt',()=>{
 const explicit=createBlankProject('Untitled project','Create a website called "Blue Studio"')
 assert.equal(projectDisplayName(explicit),'Blue Studio')
 const p=createBlankProject('Untitled project','Make a portfolio website')
 assert.equal(projectDisplayName(p),'Website draft')
 assert.equal(projectDisplayName(createBlankProject('Untitled project','Build a doctor website')),'Website draft')
 assert.equal(projectDisplayName(createBlankProject()),'Website draft')
 assert.equal(projectDisplayName(createBlankProject('Untitled project','Create a site without a blog')),'Website draft')
 assert.equal(p.name,'Untitled project')
 assert.notEqual(p.id,explicit.id)
})

test('durable site brand wins over a distinct headline; unbranded provisional headline remains neutral',()=>{
 const p=createBlankProject();const site={...p.versions[0].site,sourceKind:'axiom.local-preview.v2' as const,title:'A brighter tomorrow',textOverrides:{brand:'River Studio'}}
 const withBrand={...p,versions:[{...p.versions[0],site}]}
 assert.equal(projectDisplayName(withBrand),'River Studio')
 assert.equal(projectDisplayName({...withBrand,versions:[{...p.versions[0],site:{...site,textOverrides:{brand:''}}}]}),'Website draft')
 assert.equal(projectDisplayName({...withBrand,name:'My explicit project name'}),'My explicit project name')
 assert.equal(projectDisplayName({...p,versions:[{...p.versions[0],site:{...p.versions[0].site,title:'[Add your headline]'}}]}),'Website draft')
})
