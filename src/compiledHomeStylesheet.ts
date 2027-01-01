/** Scriptless artifact admission shared by the owner-local producer and browser.
 * A full qualified CSS artifact is required; no current-page CSS fallback. */
export const MAX_COMPILED_HOME_CSS=256_000
export type CompiledHomeStylesheet={css:string;inputDigest:string;vocabularyDigest:string;markupDigest:string;tailwindVersion:string;scannerVersion:string}
const hex=(value:unknown)=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
const version=(value:unknown)=>typeof value==='string'&&/^\d+\.\d+\.\d+$/.test(value)
export function safeCompiledHomeCss(css:unknown):css is string{
 if(typeof css!=='string'||!css.trim()||new TextEncoder().encode(css).length>MAX_COMPILED_HOME_CSS||/<\/style|<script|@import\b|@namespace\b|expression\s*\(|-moz-binding|(?:^|[;{])\s*behavior\s*:/i.test(css))return false
 // No remote/resource URL in returned CSS. The only permitted URL is the
 // embedded exact local font bytes, usable inside the no-network iframe CSP.
 const scrubbed=css.replace(/url\((?:"|')?data:font\/ttf;base64,[A-Za-z0-9+/=]+(?:"|')?\)/g,'')
 return !/url\s*\(/i.test(scrubbed)
}
export function validCompiledHomeStylesheet(raw:unknown):raw is CompiledHomeStylesheet{
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return false
 const r=raw as CompiledHomeStylesheet
 return Object.keys(raw).sort().join(',')==='css,inputDigest,markupDigest,scannerVersion,tailwindVersion,vocabularyDigest'&&safeCompiledHomeCss(r.css)&&hex(r.inputDigest)&&hex(r.vocabularyDigest)&&hex(r.markupDigest)&&version(r.tailwindVersion)&&version(r.scannerVersion)
}
