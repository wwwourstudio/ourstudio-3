import type {Site} from './builderData'
import {buildElementGraph,findGraphInstances,verifyElementGraph} from './elementGraph'
import type {BlogInstallParams} from './project-graph/site-blog-contract'
/** The actual inert document renderer must contain exactly the new owner
 * editorial route and article, without demo media or a subscribe form. */
export function verifyBoundBlogRenderer(site:Site,params:BlogInstallParams){
 try{
  const rootPage='modpage-'+params.slug,prefix='mod-'+params.slug,graph=buildElementGraph(site)
  if(!verifyElementGraph(graph).structuralVerified)return false
  const unique=(id:string)=>{const x=findGraphInstances(graph,id);return x.length===1&&x[0].pageId===rootPage?x[0]:null}
  const section=unique('section-'+prefix),heading=unique(prefix+'-heading'),intro=unique(prefix+'-subtitle'),article=unique(prefix+'-post-first-article'),title=unique(prefix+'-post-first-article-title'),excerpt=unique(prefix+'-post-first-article-excerpt')
  return !!section&&section.attributes['data-module-type']==='blog'&&heading?.directText===params.name&&intro?.directText===params.intro&&article?.attributes['data-post-body']===params.articleBody&&article.attributes['data-post-title']===params.articleTitle&&title?.directText===params.articleTitle&&excerpt?.directText===params.articleBody.slice(0,160)&&!Object.values(graph.instances).some(n=>n.pageId===rootPage&&(Object.hasOwn(n.attributes,'data-mod-subscribe')||n.elementId===prefix+'-post-first-article-img'))
 }catch{return false}
}
