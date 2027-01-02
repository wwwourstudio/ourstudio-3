import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,posix} from 'node:path'
import {API,ScriptKind} from 'typescript/sync'
import {SyntaxKind,type Node,type ImportDeclaration,type ExportDeclaration,type CallExpression,type StringLiteral} from 'typescript/ast'
import {sourceModulePath,externalSourceSpecifier,validSourceModuleGraph,type SourceModuleGraph,type SourceModuleLeaf,type SourceFunctionLeaf,type SourceCodeRegion} from '../sourceModuleGraph.ts'
import {verifyExactLocalSource,type ExactSourceManifest} from './localSourceDiagnostics.ts'
/** The actual pinned source snapshot supplies the complete module inventory.
 * Extract real native syntax-tree imports without executing candidate code. */
export function buildExactSourceModuleGraph(root:string,manifest:ExactSourceManifest,signal:AbortSignal,selectedPaths?:readonly string[]):SourceModuleGraph|null{
 if(signal.aborted||!verifyExactLocalSource(root,manifest))return null
 const tracked=manifest.files.filter(f=>sourceModulePath(f.path)),known=new Set(tracked.map(f=>f.path)),files:SourceModuleLeaf[]=[],selected=selectedPaths===undefined?null:new Set(selectedPaths);if(selected&&(!selected.size||selected.size!==selectedPaths!.length||[...selected].some(p=>!known.has(p))))return null;const admitted=selected?tracked.filter(f=>selected.has(f.path)):tracked;let api:API|undefined,complete=selected===null
 try{api=new API()
 for(const f of admitted){
  if(signal.aborted)return null
  const source=readFileSync(join(root,f.path),'utf8'),boundaries=new Map<number,string>([[0,'File preamble'],[source.length,'End of module']]);
  const imports=new Set<string>(),externalImports=new Set<string>(),unresolved=new Set<string>(),functions:SourceFunctionLeaf[]=[],calls=new Map<string,Set<string>>();let syntax:SourceModuleLeaf['syntax']='non-typescript'
  if(/\.(?:tsx?|jsx?|mjs)$/.test(f.path)){
   try{const lease=api.createSourceFile(join(root,f.path),source,{scriptKind:f.path.endsWith('.tsx')?ScriptKind.TSX:f.path.endsWith('.jsx')?ScriptKind.JSX:/\.(?:js|mjs)$/.test(f.path)?ScriptKind.JS:ScriptKind.TS})
    try{const fs=lease.sourceFile;function add(spec:string){if(!/^(?:\.\.?\/|@\/)[A-Za-z0-9_.@/-]+$/.test(spec)){if(externalSourceSpecifier(spec))externalImports.add(spec);return}
      const base=spec.startsWith('@/')?posix.normalize('src/'+spec.slice(2)):posix.normalize(posix.join(posix.dirname(f.path),spec)),candidates=[base,...['.ts','.tsx','.js','.jsx','.mjs','.css'].map(ext=>base+ext),...['index.ts','index.tsx','index.js','index.mjs'].map(name=>base+'/'+name)]
      const found=[...new Set(candidates.filter(p=>known.has(p)))];if(found.length===1)imports.add(found[0]);else unresolved.add(spec)}
     const functionKinds=new Map([[SyntaxKind.FunctionDeclaration,'Function'],[SyntaxKind.FunctionExpression,'Function expression'],[SyntaxKind.ArrowFunction,'Arrow function'],[SyntaxKind.MethodDeclaration,'Method'],[SyntaxKind.GetAccessor,'Getter'],[SyntaxKind.SetAccessor,'Setter'],[SyntaxKind.Constructor,'Constructor']])
     function visit(n:Node,parent:Node|null=null,outer:string|null=null){
      // Partition source on real AST statements, functions and control-flow
      // branches. Intervening syntax/trivia belongs to a contiguous range.
      const kindName=String(SyntaxKind[n.kind]??'Syntax')
      if(parent===fs||functionKinds.has(n.kind)||/(?:Statement|Clause|Block|ConditionalExpression|CaseClause|DefaultClause|JsxElement|JsxSelfClosingElement|VariableDeclaration)$/.test(kindName)){
       const start=n.getStart(fs),end=n.end
       if(start>=0&&end>start&&end<=source.length){boundaries.set(start,kindName.slice(0,64));if(!boundaries.has(end))boundaries.set(end,'Intervening syntax')}
      }
      let owner=outer
      if(functionKinds.has(n.kind)){
       // All executable functions, methods, arrow functions and nested code
       // components. Anonymous callbacks receive deterministic source IDs.
       const q=n as Node&{name?:Node;body?:Node},p=parent as (Node&{name?:Node})|null
       if(q.body){
        const start=n.getStart(fs),end=n.end,id='source-function:'+f.path+':'+start
        const declared=q.name?.getText(fs)??p?.name?.getText(fs)??'',name=(declared||('Anonymous '+String(functionKinds.get(n.kind))+' @'+start)).slice(0,120)
        functions.push({id,name,kind:String(functionKinds.get(n.kind)).slice(0,40),start,end,sha256:createHash('sha256').update(source.slice(start,end),'utf8').digest('hex'),parent:outer,dependencies:[]})
        calls.set(id,new Set());owner=id
       }
      }
      if(n.kind===SyntaxKind.ImportDeclaration||n.kind===SyntaxKind.ExportDeclaration){const m=(n as ImportDeclaration|ExportDeclaration).moduleSpecifier;if(m?.kind===SyntaxKind.StringLiteral)add((m as StringLiteral).text)}
      else if(n.kind===SyntaxKind.CallExpression){const c=n as CallExpression;if(c.expression.kind===SyntaxKind.ImportKeyword&&c.arguments.length===1&&c.arguments[0].kind===SyntaxKind.StringLiteral)add((c.arguments[0] as StringLiteral).text);else if(owner&&c.expression.kind===SyntaxKind.Identifier)calls.get(owner)?.add(c.expression.getText(fs))}
      for(const child of n.childrenIter())visit(child,n,owner)
     }

     visit(fs)
     // Bind only unique same-file declared identifiers. Ambiguous/rebound
     // identifiers remain unclaimed; import references are module edges.
     const named=new Map<string,SourceFunctionLeaf[]>();for(const fn of functions){const group=named.get(fn.name)??[];group.push(fn);named.set(fn.name,group)}
     for(const fn of functions){fn.dependencies=[...new Set([...(calls.get(fn.id)??[])].flatMap(n=>{const hits=named.get(n);return hits?.length===1&&hits[0].id!==fn.id?[hits[0].id]:[]}))].sort()}
     syntax='parsed'
    }finally{lease.dispose()}
   }catch{syntax='unavailable';complete=false}
  }
  const offsets=[...boundaries.keys()].sort((a,b)=>a-b),regions:SourceCodeRegion[]=[]
  for(let i=0;i+1<offsets.length;i++){const start=offsets[i],end=offsets[i+1];regions.push({start,end,kind:boundaries.get(start)??'Source',sha256:createHash('sha256').update(source.slice(start,end),'utf8').digest('hex')})}
  files.push({sourceLength:source.length,regions,path:f.path,blob:f.sha,externalImports:[...externalImports].sort(),imports:[...imports].filter(path=>!selected||selected.has(path)).sort(),unresolved:[...unresolved].sort(),functions,syntax})
 }
 const graph:SourceModuleGraph={schema:'ourstudio.source-module-graph.v1',revision:manifest.revision,tree:manifest.tree,files,edgeCount:files.reduce((n,f)=>n+f.imports.length,0),functionCount:files.reduce((n,f)=>n+f.functions.length,0),regionCount:files.reduce((n,f)=>n+(f.regions?.length??0),0),complete,...(selected?{}:{manifestFileCount:manifest.files.length,inventory:manifest.files.filter(f=>!sourceModulePath(f.path)).map(f=>({path:f.path,blob:f.sha,classification:'metadata-only' as const}))})}
 return !signal.aborted&&verifyExactLocalSource(root,manifest)&&validSourceModuleGraph(graph)?graph:null
 }catch{return null}finally{api?.close()}
}
