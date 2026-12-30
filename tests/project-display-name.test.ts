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
test('explicit brief name or bounded descriptive suggestion never alters project ID or original prompt',()=>{
 const explicit=createBlankProject('Untitled project','Create a website called "Blue Studio"')
 assert.equal(projectDisplayName(explicit),'Blue Studio')
 const p=createBlankProject('Untitled project','Make a portfolio website')
 assert.equal(projectDisplayName(p),'Portfolio (suggested)')
 assert.equal(projectDisplayName(createBlankProject('Untitled project','Build a doctor website')),'Clinic website (suggested)')
 assert.equal(projectDisplayName(createBlankProject()),'Website draft (suggested)')
 assert.equal(projectDisplayName(createBlankProject('Untitled project','Create a site without a blog')),'Website draft (suggested)')
 assert.equal(p.name,'Untitled project')
 assert.notEqual(p.id,explicit.id)
})
