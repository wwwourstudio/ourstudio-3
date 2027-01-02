import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {leafCandidateIdentity,type LeafCandidate,type LeafCompileReceipt} from '../dojoSourceLeafPlan.ts'
import {candidateImportReplacement,translatedCandidateEdits,validCandidateImportRepairProposal,type CandidateImportRepairProposal} from '../candidateImportRepairContract.ts'
import {proposeLocalDiagnosticImport,verifyExactLocalSource,type ExactSourceManifest} from './localSourceDiagnostics.ts'
import {canonicalJson} from '../releaseProtocol.ts'
const sha=(s:string)=>createHash('sha256').update(s).digest('hex')
/** At most one unique TS2307 literal wholly within an already authorized candidate replacement. No source mutation. */
export async function proposeCandidateImportRepair(root:string,manifest:ExactSourceManifest,candidate:LeafCandidate,receipt:LeafCompileReceipt,signal:AbortSignal):Promise<CandidateImportRepairProposal|null>{
 if(signal.aborted||receipt.status!=='diagnostics'||receipt.total!==1||receipt.diagnostics[0]?.code!==2307||receipt.diagnostics[0].repair!=='relative-import'||receipt.candidateDigest!==sha(leafCandidateIdentity(candidate))||!verifyExactLocalSource(root,manifest))return null
 const diagnostic=receipt.diagnostics[0],ranges=translatedCandidateEdits(candidate,diagnostic.path);if(!ranges.length)return null
 const text=readFileSync(join(root,diagnostic.path),'utf8'),lines=text.split('\n');if(diagnostic.line>lines.length||diagnostic.column>lines[diagnostic.line-1].length+1)return null
 const offset=lines.slice(0,diagnostic.line-1).reduce((n,s)=>n+s.length+1,0)+diagnostic.column-1;if(!ranges.some(r=>offset>=r.start&&offset<r.end))return null
 const proposal=await proposeLocalDiagnosticImport(root,manifest,diagnostic,'candidate-repair:'+receipt.candidateDigest);if(!proposal||signal.aborted||!verifyExactLocalSource(root,manifest))return null
 const start=text.indexOf(proposal.proof.before),end=start+proposal.proof.before.length,matching=ranges.filter(r=>start>=r.start&&end<=r.end&&offset>=start&&offset<end);if(start<0||text.indexOf(proposal.proof.before,start+1)>=0||matching.length!==1)return null
 const range=matching[0],repair:CandidateImportRepairProposal={schema:'ourstudio.candidate-import-repair.v1',candidateDigest:receipt.candidateDigest,compilerOutputDigest:receipt.outputDigest,candidateManifestDigest:sha(canonicalJson(manifest)),path:proposal.path,leafId:range.edit.id,replacementStart:start-range.start,candidateBlob:proposal.blob,candidateFileSha256:sha(text),repairedFileSha256:proposal.candidateSha256,proof:proposal.proof,neoReceiptId:proposal.neoReceiptId,status:'unique-module-verified-not-recompiled'}
 return validCandidateImportRepairProposal(repair,receipt)&&candidateImportReplacement(candidate,repair)?repair:null
}

import {API,ScriptKind} from 'typescript/sync'
import {SyntaxKind,type Node} from 'typescript/ast'
import {allowedSystemSource} from '../protectedSystemProject.ts'
import {ownerCiImportTargets} from '../ownerCiImport.ts'
import {namedMissingIdentifierImport,candidateMissingIdentifierReplacement,validCandidateMissingIdentifierProposal,type CandidateMissingIdentifierProposal} from '../candidateImportRepairContract.ts'
import {validCompilerGeneratedProposal,type CompilerGeneratedProposal,type SourceDiagnostic} from '../ownerSourceDiagnostics.ts'
const nativeTsPath=(path:string)=>allowedSystemSource(path)&&/\.tsx?$/.test(path)&&!path.endsWith('.d.ts')
/** Independent native AST identification. Only direct named value exports;
 * named re-exports/aliases or another direct exporter fail closed. Do not
 * infer a target from filenames, text mentions, defaults, dynamic imports,
 * declarations without runtime value, or wildcard barrel exports. */
export function exactMissingIdentifierSymbol(root:string,manifest:ExactSourceManifest,diagnostic:SourceDiagnostic,proposal:CompilerGeneratedProposal,signal:AbortSignal){
 const named=namedMissingIdentifierImport(proposal.addition);if(!named||signal.aborted||diagnostic.code!==2304||diagnostic.repair!=='review'||diagnostic.path!==proposal.path||!verifyExactLocalSource(root,manifest))return null
 const targets=manifest.files.filter(f=>ownerCiImportTargets(proposal.path,named.literal).includes(f.path)&&nativeTsPath(f.path));if(targets.length!==1||targets[0].path===proposal.path)return null
 const source=manifest.files.find(f=>f.path===proposal.path);if(!source||source.sha!==proposal.blob||!nativeTsPath(source.path))return null;const api=new API()
 const name=(n:Node|undefined,fs:Node)=>n?.kind===SyntaxKind.Identifier?n.getText(fs as any):null,mod=(n:any,k:SyntaxKind)=>Array.isArray(n.modifiers)?n.modifiers.some((m:any)=>m.kind===k):Boolean(n.modifiers&&Array.from(n.modifiers).some((m:any)=>m.kind===k))
 const read=(path:string)=>{const bytes=readFileSync(join(root,path));if(bytes.length>512000)throw Error('Source byte budget exceeded.');const text=bytes.toString('utf8');if(!Buffer.from(text).equals(bytes))throw Error('Source must be exact UTF-8.');return text}
 const parse=(path:string,text:string)=>api.createSourceFile(join(root,path),text,{scriptKind:path.endsWith('.tsx')?ScriptKind.TSX:ScriptKind.TS})
 try{
  const sourceText=read(source.path),lines=sourceText.split('\n');if(!Number.isSafeInteger(diagnostic.line)||diagnostic.line<1||diagnostic.line>lines.length||!Number.isSafeInteger(diagnostic.column)||diagnostic.column<1||diagnostic.column>lines[diagnostic.line-1].length+1)return null;const offset=lines.slice(0,diagnostic.line-1).reduce((n,l)=>n+l.length+1,0)+diagnostic.column-1
  const lease=parse(source.path,sourceText);let references=0
  try{const fs=lease.sourceFile;function walk(n:Node,parent:Node|null){if(n.kind===SyntaxKind.Identifier&&n.getStart(fs)===offset&&n.getText(fs)===named!.symbol&&parent){const p=parent as any,same=(a:Node|undefined)=>a?.kind===n.kind&&a.getStart(fs)===n.getStart(fs)&&a.end===n.end;const allowed=[SyntaxKind.ReturnStatement,SyntaxKind.ExpressionStatement,SyntaxKind.CallExpression,SyntaxKind.NewExpression].includes(parent.kind)&&same(p.expression)||parent.kind===SyntaxKind.VariableDeclaration&&same(p.initializer);if(allowed)references++}for(const child of n.childrenIter())walk(child,n)}walk(fs,null)}finally{lease.dispose()}
  if(references!==1)return null
  const found:{path:string;blob:string;start:number;end:number;sha256:string;direct:boolean}[]=[];let scanned=0
  for(const file of manifest.files){if(signal.aborted)return null;if(!nativeTsPath(file.path))continue;const text=read(file.path);if(!text.includes(named.symbol))continue;if(++scanned>128)return null;const lease=parse(file.path,text);try{const fs=lease.sourceFile;for(const statement of fs.statements){const st=statement as any;const push=(n:Node,direct:boolean)=>{const start=n.getStart(fs),end=n.end;found.push({path:file.path,blob:file.sha,start,end,sha256:sha(text.slice(start,end)),direct})};if(statement.kind===SyntaxKind.ExportDeclaration){const elements=st.exportClause?.elements;if(elements)for(const item of elements)if(name(item.name,fs)===named.symbol)push(item,false);continue}if(!mod(statement,SyntaxKind.ExportKeyword)||mod(statement,SyntaxKind.DefaultKeyword))continue;const declared=mod(statement,SyntaxKind.DeclareKeyword);if(statement.kind===SyntaxKind.VariableStatement){for(const d of st.declarationList?.declarations??[])if(name(d.name,fs)===named.symbol)push(statement,!declared&&Boolean(d.initializer));continue}if([SyntaxKind.FunctionDeclaration,SyntaxKind.ClassDeclaration,SyntaxKind.EnumDeclaration,SyntaxKind.InterfaceDeclaration,SyntaxKind.TypeAliasDeclaration].includes(statement.kind)&&name(st.name,fs)===named.symbol)push(statement,!declared&&(statement.kind===SyntaxKind.ClassDeclaration||statement.kind===SyntaxKind.EnumDeclaration||statement.kind===SyntaxKind.FunctionDeclaration&&Boolean(st.body)))}}finally{lease.dispose()}}
  if(found.length!==1||!found[0].direct||found[0].path!==targets[0].path||found[0].blob!==targets[0].sha||!verifyExactLocalSource(root,manifest)||signal.aborted)return null
  return {symbol:named.symbol,targetPath:found[0].path,targetBlob:found[0].blob,exportStart:found[0].start,exportEnd:found[0].end,exportSha256:found[0].sha256,diagnosticOffset:offset}
 }catch{return null}finally{api.close()}
}
/** The trusted compiler LSP action is qualified in another isolated copy by
 * the existing full noEmit routine. Independently bind it to the exact one
 * reviewed candidate range and unique actual exported identifier. */
export async function bindCandidateMissingIdentifierProposal(root:string,manifest:ExactSourceManifest,candidate:LeafCandidate,receipt:LeafCompileReceipt,compiler:CompilerGeneratedProposal,signal:AbortSignal):Promise<CandidateMissingIdentifierProposal|null>{
 if(signal.aborted||candidate.edits.length!==1||receipt.status!=='diagnostics'||receipt.total!==1||receipt.diagnostics[0]?.code!==2304||receipt.diagnostics[0].repair!=='review'||receipt.candidateDigest!==sha(leafCandidateIdentity(candidate))||receipt.revision!==manifest.revision||receipt.tree!==manifest.tree||!validCompilerGeneratedProposal(compiler,{total:receipt.total,diagnostics:receipt.diagnostics})||compiler.path!==receipt.diagnostics[0].path||!verifyExactLocalSource(root,manifest))return null
 const edit=candidate.edits[0],diagnostic=receipt.diagnostics[0],range=translatedCandidateEdits(candidate,diagnostic.path)[0];if(!range||range.edit.id!==edit.id||compiler.start<range.start||compiler.start>range.end||edit.path!==diagnostic.path)return null
 const symbol=exactMissingIdentifierSymbol(root,manifest,diagnostic,compiler,signal);if(!symbol||symbol.diagnosticOffset<range.start||symbol.diagnosticOffset>=range.end||symbol.targetPath===edit.path)return null
 const text=readFileSync(join(root,edit.path),'utf8');if(text.slice(range.start,range.end)!==edit.replacement||sha(text.slice(0,compiler.start)+compiler.addition+text.slice(compiler.start))!==compiler.candidateSha256)return null
 const {diagnosticOffset:_,...exportProof}=symbol,p:CandidateMissingIdentifierProposal={schema:'ourstudio.candidate-missing-identifier.v1',candidateDigest:receipt.candidateDigest,compilerOutputDigest:receipt.outputDigest,path:edit.path,leafId:edit.id,...exportProof,candidateBlob:compiler.blob,candidateFileSha256:sha(text),repairedFileSha256:compiler.candidateSha256,replacementStart:compiler.start-range.start,addition:compiler.addition,compilerGraphId:compiler.graphId,compilerSha256:compiler.compilerSha256,status:'whole-project-typechecked-awaiting-explicit-review'}
 return validCandidateMissingIdentifierProposal(p,receipt)&&candidateMissingIdentifierReplacement(candidate,p)&&verifyExactLocalSource(root,manifest)&&!signal.aborted?p:null
}
export async function proposeCandidateMissingIdentifier(root:string,deps:string,manifest:ExactSourceManifest,candidate:LeafCandidate,receipt:LeafCompileReceipt,signal:AbortSignal){
 const d=receipt.diagnostics[0];if(signal.aborted||candidate.edits.length!==1||receipt.status!=='diagnostics'||receipt.total!==1||d?.code!==2304||d.repair!=='review'||d.path!==candidate.edits[0].path||receipt.candidateDigest!==sha(leafCandidateIdentity(candidate))||!verifyExactLocalSource(root,manifest))return null
 const q=await import('./neoCompilerActionQualification.ts').then(m=>m.qualifyLocalCompilerActionCandidate(root,deps,manifest,d,signal));return q?bindCandidateMissingIdentifierProposal(root,manifest,candidate,receipt,q,signal):null
}
