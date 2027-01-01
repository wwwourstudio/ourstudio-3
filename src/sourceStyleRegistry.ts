/** Qualified single-token static JSX operations. Scope and AST admission are separate. */
export type SourceStyleProperty='fontSize'|'textColor'|'backgroundColor'|'gap'
export type SourceStyleValue=string|number
type TokenClass='exact'|'related'|'other'
type PropertySpec={phrase:string;parse:(input:string)=>SourceStyleValue|null;accept:(v:unknown)=>v is SourceStyleValue;token:(v:SourceStyleValue)=>string;classify:(token:string)=>TokenClass}
const px=(min:number,max:number)=>(v:unknown):v is number=>typeof v==='number'&&Number.isInteger(v)&&v>=min&&v<=max
const parsePx=(min:number,max:number)=>(s:string)=>{if(!/^(?:0|[1-9][0-9]?)px$/.test(s))return null;const n=Number(s.slice(0,-2));return px(min,max)(n)?n:null}
const hex=(v:unknown):v is string=>typeof v==='string'&&/^#[a-f0-9]{6}$/.test(v)
const parseHex=(s:string)=>/^#[A-Fa-f0-9]{6}$/.test(s)?s.toLowerCase():null
const font=/^text-(?:xs|sm|base|lg|xl|[2-9]xl|\[\d{2}px\])$/
const palette='(?:black|white|transparent|current|inherit|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)|\\[#[A-Fa-f0-9]{6}\\])'
const textColor=new RegExp('^text-'+palette+'$'),backgroundColor=new RegExp('^bg-'+palette+'$')
const gap=/^gap-(?:0|px|0\.5|1\.5|2\.5|3\.5|[1-9]|1[01246]|2[04]|3[026]|4[048]|5[26]|6[04]|7[28]|80|96|\[(?:0|[1-9][0-9]?)px\])$/
const base=(token:string,prefix:string)=>{const i=token.search(new RegExp('(?:^|:|!)'+prefix));return i<0?null:token.slice(i).replace(/^[:!]/,'')}
const fontClass=(token:string):TokenClass=>{if(font.test(token))return 'exact';const b=base(token,'text-');if(!b)return 'other';if(textColor.test(b))return 'other';return /^text-(?:xs|sm|base|lg|xl|[2-9]xl|\[)/.test(b)?'related':'other'}
const textColorClass=(token:string):TokenClass=>{if(textColor.test(token))return 'exact';const b=base(token,'text-');if(!b)return 'other';if(font.test(b)||/^text-(?:xs|sm|base|lg|xl|[2-9]xl)\/[0-9.]+$/.test(b)||/^text-(?:left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/.test(b))return 'other';return 'related'}
const backgroundClass=(token:string):TokenClass=>{if(backgroundColor.test(token))return 'exact';const b=base(token,'bg-');if(!b)return 'other';if(/^bg-(?:auto|cover|contain|center|top|bottom|left|right|left-top|left-bottom|right-top|right-bottom|repeat|no-repeat|repeat-x|repeat-y|repeat-round|repeat-space|fixed|local|scroll|none|clip-(?:border|padding|content|text)|origin-(?:border|padding|content))$/.test(b))return 'other';return 'related'}
const gapClass=(token:string):TokenClass=>gap.test(token)?'exact':base(token,'gap-')?'related':'other'
const registry:Readonly<Record<SourceStyleProperty,PropertySpec>>={
 fontSize:{phrase:'font size',parse:parsePx(10,48),accept:px(10,48),token:v=>'text-['+v+'px]',classify:fontClass},
 textColor:{phrase:'text color',parse:parseHex,accept:hex,token:v=>'text-['+v+']',classify:textColorClass},
 backgroundColor:{phrase:'background color',parse:parseHex,accept:hex,token:v=>'bg-['+v+']',classify:backgroundClass},
 gap:{phrase:'gap',parse:parsePx(0,64),accept:px(0,64),token:v=>'gap-['+v+'px]',classify:gapClass}
}
export function sourceStyleSpec(property:unknown):PropertySpec|null{return typeof property==='string'&&Object.hasOwn(registry,property)?registry[property as SourceStyleProperty]:null}
export function parseSourceStyleValue(phrase:string,input:string){const normalized=phrase.toLowerCase().replace('colour','color'),property=(Object.keys(registry) as SourceStyleProperty[]).find(k=>registry[k].phrase===normalized);if(!property)return null;const value=registry[property].parse(input);return value===null?null:{property,value}}
function classTokens(text:string){if(text.length>400||!/^[A-Za-z0-9_!/:.#[\]%-]+(?: [A-Za-z0-9_!/:.#[\]%-]+)*$/.test(text))return null;const tokens=text.split(' ');for(const token of tokens){let depth=0;for(const c of token){if(c==='['&&++depth!==1)return null;if(c===']'&&--depth!==0)return null}if(depth!==0)return null}return tokens}
function exactIndex(tokens:string[],spec:PropertySpec){const indices=tokens.flatMap((token,i)=>spec.classify(token)==='exact'?[i]:[]);return indices.length===1&&!tokens.some((token,i)=>i!==indices[0]&&spec.classify(token)==='related')?indices[0]:-1}
export function makeSourceStyleDelta(before:string,property:SourceStyleProperty,value:SourceStyleValue):string|null{
 const spec=sourceStyleSpec(property),tokens=classTokens(before);if(!spec||!spec.accept(value)||!tokens)return null
 const index=exactIndex(tokens,spec);if(index<0||tokens[index]===spec.token(value))return null
 tokens[index]=spec.token(value);return tokens.join(' ')
}
/** Browser recomputes the authorization check from original bytes; does not trust proposed after string. */
export function verifySourceStyleDelta(before:string,after:string,property:SourceStyleProperty,value:SourceStyleValue){
 const spec=sourceStyleSpec(property),a=classTokens(before),b=classTokens(after);if(!spec||!spec.accept(value)||!a||!b||a.length!==b.length)return false
 const index=exactIndex(a,spec);if(index<0||b[index]!==spec.token(value)||a[index]===b[index])return false
 return a.every((token,i)=>i===index||token===b[i])&&exactIndex(b,spec)===index
}
