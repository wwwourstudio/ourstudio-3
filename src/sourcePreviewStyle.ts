/** Reuse current compiled shared stylesheet, never external stylesheets. */
export function actualCompiledCss(){
 const rules:string[]=[]
 for(const sheet of Array.from(document.styleSheets)){
  try{if(sheet.href&&new URL(sheet.href,location.href).origin!==location.origin)continue
   for(const r of Array.from(sheet.cssRules))if(r.type!==CSSRule.IMPORT_RULE)rules.push(r.cssText)
  }catch{/* Unreadable external stylesheet is not imported into a private preview. */}
 }
 return rules.join('\n').replace(/<\/style/gi,'<\\/style')
}
