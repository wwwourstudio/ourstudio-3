import type {Site,SitePage,SectionId} from './builderData'
import type {GoalScope} from './generalDojoGraph'
import type {PreviewGraphNode} from './initialPreviewGraph'
import {pageTextOverrideKey} from './pageTextOverrides'
/** Only explicitly requested, static presentation routes. No module, owner data,
 * real endpoint, published site or synthetic business record is installed. */
export const STATIC_FEATURE_ROUTES={gallery:{id:'gallery',name:'Gallery',section:'journeys'},portfolio:{id:'portfolio',name:'Portfolio',section:'journeys'},services:{id:'services',name:'Services',section:'about'},rentals:{id:'rentals',name:'Rentals',section:'journeys'},catalog:{id:'products',name:'Products',section:'journeys'},listings:{id:'listings',name:'Listings',section:'journeys'}} as const
export type StaticFeature=keyof typeof STATIC_FEATURE_ROUTES
const routeFor=(feature:StaticFeature):SitePage=>{const r=STATIC_FEATURE_ROUTES[feature];return {id:r.id,name:r.name,slug:r.id,sections:[r.section] as SectionId[]}}
export function requestedStaticRoutes(scope:GoalScope):SitePage[]{return (Object.keys(STATIC_FEATURE_ROUTES) as StaticFeature[]).filter(id=>scope.requested.includes(id)&&!scope.excluded?.includes(id)&&!scope.uncertain?.includes(id)).map(routeFor)}
export function requestedPageRole(requirementId:string):SitePage|undefined{const [prefix,feature,kind]=requirementId.split(':');if(prefix!=='feature'||kind!=='page'||!(feature in STATIC_FEATURE_ROUTES))return;const r=routeFor(feature as StaticFeature);if(requirementId.split(':')[3]===r.slug||feature==='rentals'&&requirementId.endsWith(':rental-listings'))return r}
export function hasRequestedPage(site:Site,requirementId:string):boolean{const r=requestedPageRole(requirementId);if(!r)return false;return Boolean(site.pages?.some(p=>p.slug===r.slug&&p.sections.includes(r.sections[0])||p.slug===r.slug&&p.moduleId&&site.modules?.some(m=>m.id===p.moduleId&&m.type===r.slug)))}
/** Existing owner routes and records are never overwritten or duplicated. A second
 * collection with existing real records needs the owner to select its content. */
export function appendRequestedPreviewPages(site:Site,scope:GoalScope,options:{explicitAbout?:boolean;only?:readonly string[]}={}):Site{
 if(scope.kind!=='website'||site.sourceKind!=='axiom.local-preview.v2'||!site.pages||site.pages.length===1)return site
 const pages=[...site.pages],overrides={...site.textOverrides},graph=site.previewGraph?[...site.previewGraph]:null,added:SitePage[]=[]
 const desired=requestedStaticRoutes(scope);if(options.explicitAbout&&!pages.some(p=>p.id==='about'))desired.push({id:'about',name:'About',slug:'about',sections:['about']})
 for(const route of desired){if(options.only&&!options.only.includes(route.id)||pages.some(p=>p.id===route.id||p.slug===route.slug)||route.sections.includes('journeys')&&site.journeys.length)continue
  pages.push(route);added.push(route)
  const put=(id:string,value:string)=>{const key=pageTextOverrideKey(route.id,id);if(key&&!Object.hasOwn(overrides,key))overrides[key]=value}
  if(route.sections.includes('journeys')){put('journeys-title',route.name);put('journeys-label','Overview')}
  else{put('about-title',route.name);put('about-label',route.name);put('about-body','')}
 }
 if(!added.length)return site
 if(graph){const release=graph.find(n=>n.id==='release');if(!release)return site
  const next:PreviewGraphNode[]=graph.filter(n=>n.id!=='release');for(const page of added){const content='requested-content:'+page.id,layout='requested-layout:'+page.id;next.push({id:content,parents:['intent'],state:'owner-input'},{id:layout,parents:['intent'],state:'provisional'},{id:'page:'+page.id,parents:['hero',layout],state:'provisional'})}next.push({...release,parents:[...release.parents,...added.flatMap(p=>['requested-content:'+p.id,'requested-layout:'+p.id,'page:'+p.id])]});return {...site,pages,textOverrides:overrides,previewComposition:'complete-v2',previewGraph:next}
 }
 return {...site,pages,textOverrides:overrides,previewComposition:'complete-v2'}
}
