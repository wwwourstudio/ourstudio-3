import type {Site} from './builderData'
export type PreviewCopyKind='photography'|'gallery'|'portfolio'|'clinic'|'rentals'|'products'|'listings'|'services'|'bakery'|'architecture'
/** Provisional wording from explicit positive brief nouns only. Not owner facts or completed requirements. */
export function previewCopyKind(positive:string):PreviewCopyKind|undefined{
 const kinds:readonly [PreviewCopyKind,RegExp][]=[
  ['photography',/\b(?:photography|photographer)\b/i],['clinic',/\b(?:doctor|clinic|medical practice|healthcare clinic)\b/i],
  ['bakery',/\b(?:bakery|baker)\b/i],['architecture',/\b(?:architecture|architect)\b/i],
  ['rentals',/\brentals?\b/i],['products',/\b(?:products?|catalog|store|shop)\b/i],['listings',/\blistings?\b/i],
  ['portfolio',/\bportfolio\b/i],['gallery',/\bgallery\b/i],['services',/\b(?:services?|service business)\b/i]
 ]
 return kinds.find(([,r])=>r.test(positive))?.[0]
}
const copy:Record<PreviewCopyKind,readonly [string,string]>={
 photography:['Photography','Explore the gallery and discover the work.'],
 gallery:['Gallery','Explore the work and find out more.'],
 portfolio:['Selected work','Explore the portfolio and get to know the work.'],
 clinic:['Healthcare','Find information about the practice and how to get in touch.'],
 rentals:['Rentals','Explore rental options and find out more.'],
 products:['Products','Explore the catalog and find out more.'],
 listings:['Listings','Explore the listings and find out more.'],
 services:['Services','Learn more about the services and how to get in touch.'],
 bakery:['Bakery','Find out more about the bakery and its offerings.'],
 architecture:['Architecture','Explore the work and learn about the practice.'],
}
export function previewStarterCopy(site:Site,id:string):string|undefined{
 if(site.sourceKind!=='axiom.local-preview.v2')return undefined
 const key=site.previewCopyKind
 const values=key&&Object.hasOwn(copy,key)?copy[key]:undefined
 if(id==='brand'||id==='footer-brand')return values?.[0]
 if(id==='about-body')return key==='photography'?'Meet the person behind the lens. This is a place to introduce your photographic approach, subjects and creative story before publication.':'Introduce the people, purpose and approach behind this website. The owner’s own story and details belong here before publication.'
 if(id==='contact-body')return 'Contact details are pending. Add the preferred inquiry method and public contact information before publication.'
 if(id==='hero-subtitle'&&site.previewComposition==='complete-v1'&&['photography','gallery','portfolio'].includes(key??'')&&!site.pages?.some(p=>p.sections.includes('journeys')))return 'Learn more about the work and its creative direction.'
 return id==='hero-title'?values?.[0]:id==='hero-subtitle'?values?.[1]:undefined
}
