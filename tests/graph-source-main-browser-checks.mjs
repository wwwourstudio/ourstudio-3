import assert from 'node:assert/strict'
export async function verifyGraphMainBrowser(page,{graph,handoff,run,revision,commit,getPosts,getMain,setMain,setBranchInvalid,setBranchUnknown}){
 await page.evaluate(async ({graph,handoff,run})=>{const {mountGraphMainReview}=await import('/tests/graph-source-main-review-ui.tsx');await mountGraphMainReview(graph,handoff,run)},{graph,handoff,run})
 const reviewButton=page.getByRole('button',{name:'Review main publication'}),publishButton=page.getByRole('button',{name:'Publish exact commit to main'}),close=page.getByRole('button',{name:'Close main review'})
 await reviewButton.click();await publishButton.waitFor();assert.equal(getPosts(),0);await close.click();assert.equal(getPosts(),0)
 await reviewButton.click();await publishButton.waitFor();setBranchInvalid(true);await publishButton.click();await page.getByText(/candidate branch or CI receipt changed/).waitFor();assert.equal(getPosts(),0);setBranchInvalid(false);await close.click()
 await reviewButton.click();await publishButton.waitFor();setBranchUnknown(true);await publishButton.click();await page.getByText(/candidate branch or CI receipt changed/).waitFor();assert.equal(getPosts(),0);setBranchUnknown(false);await close.click()
 await reviewButton.click();await publishButton.waitFor();setMain('f'.repeat(40));await publishButton.click();await page.getByText(/Main changed. Prepare a fresh candidate/).waitFor();assert.equal(getPosts(),0);setMain(revision);await close.click()
 await reviewButton.click();await publishButton.waitFor();assert.equal(getPosts(),0);await publishButton.click();await page.getByText('Exact commit verified on GitHub main. Hosting has not been updated.',{exact:true}).waitFor({timeout:120000});assert.equal(getPosts(),1);assert.equal(getMain(),commit)
}
