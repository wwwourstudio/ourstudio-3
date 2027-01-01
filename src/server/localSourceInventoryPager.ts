import {buildExactSourceModuleGraph} from './sourceModuleGraphReader.ts'
import {verifyExactLocalSource,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {createExactSourceInventoryPager} from '../sourceInventoryPageBuilder.ts'
/** Opt-in owner-local adapter for an already authorized immutable tracked source snapshot. No new HTTP route or entitlement. */
export async function createLocalSourceInventoryPager(root:string,manifest:ExactSourceManifest,signal:AbortSignal){const graph=buildExactSourceModuleGraph(root,manifest,signal);if(!graph||signal.aborted)return null;const pager=await createExactSourceInventoryPager(graph,signal);if(signal.aborted||!verifyExactLocalSource(root,manifest)){pager.close();return null}return pager}
