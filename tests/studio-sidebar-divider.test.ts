import test from 'node:test'
import assert from 'node:assert/strict'
import {studioSidebarBounds} from '../src/components/StudioSidebarDivider'
test('desktop divider always protects chat and preview minimums and never grows beyond its absolute or proportional cap',()=>{
  for(let width=1024;width<5000;width+=17){
    const {min,max}=studioSidebarBounds(width)
    assert.equal(min,300);assert(max>=min&&max<=720&&max<=width*.6&&width-max>=480)
  }
  assert.deepEqual(studioSidebarBounds(1024),{min:300,max:544})
  assert.deepEqual(studioSidebarBounds(1440),{min:300,max:720})
})
