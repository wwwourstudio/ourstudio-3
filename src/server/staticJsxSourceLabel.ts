import {API,ScriptKind} from 'typescript/sync'
import {SyntaxKind,type Node,type JsxAttribute,type ImportDeclaration} from 'typescript/ast'
import {transformSync} from 'esbuild'
import {resolve} from 'node:path'
import type {SourceLabelRequest} from '../dojoSourceLabelRequest.ts'
import type {SourceChange} from '../protectedSystemProject.ts'
/** Qualification gate: existing locked TS7 native syntax API + independent syntax transform.
 * The unique textual marker must be an actual static JSX node, not arbitrary program text. */
export function verifyStaticJsxSourceLabel(source:string,request:SourceLabelRequest,change:SourceChange){
 if(change.path!==request.path||source.indexOf(change.before)<0||source.indexOf(change.before,source.indexOf(change.before)+1)>=0)return false
 const start=source.indexOf(change.before);let api:API|undefined;try{transformSync(source,{loader:'tsx',sourcefile:request.path,sourcemap:false});api=new API();const lease=api.createSourceFile(resolve(request.path),source,{scriptKind:ScriptKind.TSX});try{const file=lease.sourceFile;let count=0;function visit(node:Node){if(request.kind!=='className'&&node.kind===SyntaxKind.JsxText&&node.pos-1===start&&source.slice(node.pos,node.end)===request.before&&change.before==='>'+request.before+'<')count++;if(node.kind===SyntaxKind.JsxAttribute){const attr=node as JsxAttribute;if(attr.getStart(file)===start&&attr.name.kind===SyntaxKind.Identifier&&(request.kind==='className'?attr.name.text==='className':['aria-label','title'].includes(attr.name.text))&&attr.initializer?.kind===SyntaxKind.StringLiteral&&attr.initializer.text===request.before&&attr.getText(file)===change.before)count++}for(const child of node.childrenIter())visit(child)}visit(file);return count===1}finally{lease.dispose()}}catch{return false}finally{api?.close()}
}

/** Restrict compiler-diagnosed path correction to a genuine static import declaration. */
export function verifyStaticRelativeImport(source:string,change:SourceChange){const start=source.indexOf(change.before);if(start<0||source.indexOf(change.before,start+1)>=0)return false;let api:API|undefined;try{transformSync(source,{loader:change.path.endsWith('.tsx')?'tsx':'ts',sourcefile:change.path,sourcemap:false});api=new API();const lease=api.createSourceFile(resolve(change.path),source,{scriptKind:change.path.endsWith('.tsx')?ScriptKind.TSX:ScriptKind.TS});try{const file=lease.sourceFile;let count=0;function visit(node:Node){if(node.kind===SyntaxKind.ImportDeclaration){const m=(node as ImportDeclaration).moduleSpecifier;if(m?.kind===SyntaxKind.StringLiteral&&m.getStart(file)===start&&m.getText(file)===change.before)count++}for(const child of node.childrenIter())visit(child)}visit(file);return count===1}finally{lease.dispose()}}catch{return false}finally{api?.close()}}
