import {API,ScriptKind} from 'typescript/sync'
import {SyntaxKind} from 'typescript/ast'
import {createHash} from 'node:crypto'

// Only explicit data/generated paths are exempt. Never exempt directories marked
// "generated" by the candidate or arbitrary files based on a comment.
export const SOURCE_SIZE_TARGET=300
export const SOURCE_SIZE_MAX=500
export const SOURCE_SIZE_EXCLUSIONS=Object.freeze({
 'package-lock.json':'Generated npm dependency lock.',
 'functions/package-lock.json':'Generated npm dependency lock.',
 'config/source-size-adoption.json':'Immutable initial debt inventory, not executable code.',
})
const sourceExtension=/\.(?:[cm]?[jt]sx?|css|scss|sass|less|wgsl|glsl|rs|swift|py|sh|bash|zsh|ya?ml|rules|html|sql|go|java|kt|c|h|cc|cpp|hpp|toml)$/i
export const isMeasuredSource=(path)=>sourceExtension.test(path)&&!Object.hasOwn(SOURCE_SIZE_EXCLUSIONS,path)
const canonicalDataPaths=new Set([
 'accounts-and-shared-services','admin-access-experience-capabilities','admin-data-axiom-operations','application-builder','axiom-foundation',
 'branch-compile-and-publish','capability-authoring','creative-media','creative-primitives','dojo-planning-intelligence','editor-interface',
 'graph-presentation','infrastructure-and-versions','matrix-orchestration-and-policy','matrix-request-and-graph-routing','mutation-and-work-envelope',
 'neo-execution-engine','rules-and-enforcement','site-feature-platform-and-release','source-ingestion-and-assembly','source-inventory-coverage','worlds-and-integrations',
].map(name=>'src/graphs/'+name+'.ts'))
const js=/\.(?:[cm]?[jt]sx?)$/i
function staticMatrixRows(file){
 const statements=file.statements
 if(statements.length!==2||statements[0].kind!==SyntaxKind.ImportDeclaration||!/^import type\s*\{\s*MatrixSeedRow\s*\}\s*from\s*['"]\.\/matrix-seed-types['"];?$/.test(statements[0].getText(file).trim()))return null
 const statement=statements[1]
 if(statement.kind!==SyntaxKind.VariableStatement||!/^export const [A-Za-z_][A-Za-z0-9_]*:\s*readonly MatrixSeedRow\[\]\s*=/.test(statement.getText(file).trim()))return null
 const decl=statement.declarationList.declarations
 if(decl.length!==1||decl[0].initializer?.kind!==SyntaxKind.ArrayLiteralExpression)return null
 const strings=n=>n?.kind===SyntaxKind.ArrayLiteralExpression&&n.elements.every(c=>c.kind===SyntaxKind.StringLiteral)
 const rows=decl[0].initializer.elements
 if(rows.length===0||!rows.every(n=>n.kind===SyntaxKind.ArrayLiteralExpression&&n.elements.length===6&&[0,1,2].every(i=>n.elements[i].kind===SyntaxKind.StringLiteral)&&strings(n.elements[3])&&[SyntaxKind.StringLiteral,SyntaxKind.NullKeyword].includes(n.elements[4].kind)&&strings(n.elements[5])))return null
 return rows.length
}
const count=(text)=>text===''?0:text.replace(/\r\n|\r/g,'\n').replace(/\n$/,'').split('\n').length
const digest=(text)=>createHash('sha256').update(text).digest('hex')
// Count a width-normalized form and syntactic delimiters as well as physical
// lines. Joining statements/markup/CSS rules must not conceal a large module.
function width(text){return text.split(/\r\n|\r|\n/).reduce((n,l)=>n+Math.ceil(l.trim().length/120),0)}
function lexical(text){
 const clean=text.replace(/\/\*[\s\S]*?\*\//g,'').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`/g,'_')
 return (clean.match(/[;{}]/g)??[]).length
}
// The contextual parser distinguishes actual delimiters from quoted strings,
// regex literals, apostrophes in JSX text, comments and template text. Count
// template substitution braces explicitly; they are part of template tokens.
function parsedDelimiters(file){
 let count=0
 const stack=[file]
 while(stack.length){
  const node=stack.pop(),kind=node.kind
  if(kind===SyntaxKind.OpenBraceToken||kind===SyntaxKind.CloseBraceToken||kind===SyntaxKind.SemicolonToken||kind===SyntaxKind.TemplateHead||kind===SyntaxKind.TemplateTail)count++
  else if(kind===SyntaxKind.TemplateMiddle)count+=2
  for(const child of node.getChildren(file))stack.push(child)
 }
 return count
}
export function createSourceSizeMeter(){
 const api=new API()
 return {measure(path,text){
  const physical=count(text)
  let normalized=text,dataRows=null,delimiters
  if(js.test(path)){
   const kind=/\.tsx$/i.test(path)?ScriptKind.TSX:/\.jsx$/i.test(path)?ScriptKind.JSX:/\.[cm]?js$/i.test(path)?ScriptKind.JS:ScriptKind.TS
   const lease=api.createSourceFile(path,text,{scriptKind:kind})
   try{normalized=api.printer.printFile(lease.sourceFile).trimEnd();if(canonicalDataPaths.has(path))dataRows=staticMatrixRows(lease.sourceFile)}finally{lease.dispose()}
   const printed=api.createSourceFile(path,normalized,{scriptKind:kind})
   try{delimiters=parsedDelimiters(printed.sourceFile)}finally{printed.dispose()}
  }
  const canonical=Math.max(count(normalized),width(normalized),delimiters??lexical(normalized))
  // Pure static rows are measured by physical lines AND row count; no executable expressions qualify.
  const logical=dataRows===null?canonical:dataRows
  return {physical,logical,sha256:digest(text),...(canonicalDataPaths.has(path)?{dataOnly:dataRows!==null,canonical}: {})}
 },close(){api.close()}}
}
export const overSize=(m)=>Math.max(m.physical,m.logical)>SOURCE_SIZE_MAX
export const overTarget=(m)=>Math.max(m.physical,m.logical)>SOURCE_SIZE_TARGET
export function sourceSizeIssue(path,before,after){
 if(!isMeasuredSource(path))return null
 if(canonicalDataPaths.has(path)&&after.dataOnly!==true)return path+': canonical data module must contain only exact static Matrix row literals and a type-only import.'
 if(!before||!overSize(before))return overSize(after)?path+': maximum '+SOURCE_SIZE_MAX+' lines (physical '+after.physical+', normalized '+after.logical+'). Split into reusable modules.':null
 if(after.physical>before.physical||after.logical>before.logical)return path+': legacy oversized source must never grow; '+before.physical+'/'+before.logical+' -> '+after.physical+'/'+after.logical+'.'
 if(after.sha256!==before.sha256&&(after.logical>=before.logical||Math.max(after.physical,after.logical)>=Math.max(before.physical,before.logical)))return path+': edited oversized source must reduce its effective size. Extract a real reusable component; whitespace compression is not a repair.'
 return null
}
export function validateSourceSizeInventory(current,previous){
 const errors=[],warnings=[],legacy={}
 for(const [path,m] of Object.entries(current).sort(([a],[b])=>a.localeCompare(b))){
  if(!isMeasuredSource(path))continue
  const issue=sourceSizeIssue(path,previous[path],m);if(issue)errors.push(issue)
  if(overTarget(m))warnings.push(path+': '+m.physical+' physical / '+m.logical+' normalized; target '+SOURCE_SIZE_TARGET)
  if(overSize(m))legacy[path]=m
 }
 return {errors,warnings,legacy}
}

// Admission of a single exact old/new source pair. A compiler is still required.
export function sourceSizeIssueForText(path,beforeText,afterText){
 if(!isMeasuredSource(path))return null
 const meter=createSourceSizeMeter()
 try{return sourceSizeIssue(path,beforeText===null?undefined:meter.measure(path,beforeText),meter.measure(path,afterText))}finally{meter.close()}
}
