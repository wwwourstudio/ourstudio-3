import {safeCompiledHomeCss} from './compiledHomeStylesheet'
import {MAX_COMPILED_HOME_MARKUP} from './compiledHomePreviewContract'
const tags=new Set('main header footer nav section article aside div span p h1 h2 h3 h4 h5 h6 strong em small br hr ul ol li a form label input textarea button select option fieldset legend img svg path g circle rect line polyline polygon ellipse defs lineargradient radialgradient stop clippath mask title desc'.split(' '))
const attributes=new Set('class id role title alt type name value placeholder rows cols disabled readonly checked selected multiple size width height viewbox fill stroke strokewidth stroke-width stroke-linecap stroke-linejoin strokelinecap strokelinejoin d x y x1 y1 x2 y2 cx cy r rx ry points opacity transform pathlength stroke-dasharray stroke-dashoffset fill-rule clip-rule offset stop-color stop-opacity gradientunits gradienttransform fx fy xlink:href'.split(' '))
const safeImage=(s:string)=>s.length<=100000&&/^data:image\/(?:png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(s)
/** Parse in inert template (not a document or live DOM), remove active/remote
 * content before serialization. Static preview never executes candidate scripts. */
export function sanitizeCompiledHomeMarkup(markup:string){
 if(typeof markup!=='string'||new TextEncoder().encode(markup).length>MAX_COMPILED_HOME_MARKUP)throw Error('Compiled Home markup unavailable.')
 const template=document.createElement('template');template.innerHTML=markup
 for(const node of [...template.content.querySelectorAll('*')]){
  const tag=node.localName.toLowerCase();if(!tags.has(tag)){node.remove();continue}
  for(const attr of [...node.attributes]){const name=attr.name.toLowerCase(),value=attr.value
   if(name==='src'&&tag==='img'&&safeImage(value))continue
   if(name==='style'&&!/url\s*\(|@import|expression\s*\(|\\|[<>]/i.test(value))continue
   if((attributes.has(name)||/^aria-[a-z-]+$/.test(name)||/^data-[a-z0-9_-]+$/.test(name))&&!/^xlink:href$/.test(name)&&!/[\u0000-\u001f]/.test(value)&&!/javascript:|vbscript:|url\s*\(\s*[^#]/i.test(value))continue
   node.removeAttribute(attr.name)
  }
  if(['button','input','select','textarea','fieldset'].includes(tag)){node.setAttribute('disabled','');node.setAttribute('tabindex','-1')}
 }
 const root=template.content.querySelector('[data-system-home-preview]');if(!root)throw Error('Qualified Home markup was absent after sanitization.');root.removeAttribute('inert');root.removeAttribute('aria-hidden')
 return template.innerHTML
}
export function staticCompiledHomeDocument(markup:string,css:string){if(!safeCompiledHomeCss(css))throw Error('Exact compiled Home stylesheet unavailable.');const safe=sanitizeCompiledHomeMarkup(markup);return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'"><style>${css}html,body{margin:0;height:100%;min-height:100%;background:#101012}</style></head><body>${safe}</body></html>`}
