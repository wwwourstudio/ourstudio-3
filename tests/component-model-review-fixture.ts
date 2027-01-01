import type {SourceModuleGraph,SourceModuleLeaf} from '../src/sourceModuleGraph'
export function componentReviewGraph(revision='a'.repeat(40),tree='b'.repeat(40)):SourceModuleGraph{
 const file=(path:string,syntax:SourceModuleLeaf['syntax']='parsed'):SourceModuleLeaf=>({path,blob:'c'.repeat(40),sourceLength:12,regions:[{start:0,end:12,kind:'Source',sha256:'d'.repeat(64)}],imports:[],externalImports:[],unresolved:[],functions:[],syntax})
 const files=[file('src/components/StudioCard.tsx'),file('src/components/ExistingModel.ts'),file('src/components/AuthPanel.tsx'),file('src/components/PublishModal.tsx'),file('src/components/sub/NestedCard.tsx'),file('src/components/Unparsed.tsx','unavailable'),file('src/Unrelated.ts')]
 return {schema:'ourstudio.source-module-graph.v1',revision,tree,files,edgeCount:0,functionCount:0,regionCount:files.length,complete:false,manifestFileCount:files.length,inventory:[]}
}
