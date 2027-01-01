import React from 'react'
import {createRoot} from 'react-dom/client'
import {auth} from '../src/firebase'
import {original} from '../src/builderData'
import {GraphSourceMainReview} from '../src/components/GraphSourceMainReview'
import {openMatrixDraftStore} from '../src/matrixGraphDraftStore'
import type {SourceModuleGraph} from '../src/sourceModuleGraph'
import type {GraphSourceHandoffReview} from '../src/graphBoundSourceHandoff'
import type {OwnerCiRun} from '../src/server/githubOwnerCi'
export async function mountGraphMainReview(graph:SourceModuleGraph,handoff:GraphSourceHandoffReview,run:OwnerCiRun){
 const user=auth.currentUser!,store=await openMatrixDraftStore(user.uid,()=>true);store.close()
 const element=document.createElement('div');document.body.append(element);createRoot(element).render(<GraphSourceMainReview scope={{user,site:original,graph,matrixRevision:0}} handoff={handoff} run={run}/>)
}
