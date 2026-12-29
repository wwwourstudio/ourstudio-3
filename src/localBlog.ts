import type {Site} from './builderData'
import {attachModuleToSite,createDefaultModule,normalizeModule} from './modules'
import {paletteFromAccent} from './brandPalette'

// Only a direct new-blog brief selects this local authoring workflow. Other
// intents continue through the planner, including mixed store/blog requests.
export function startBlog(base:Site,brief:string):Site|null {
  const match=/^(?:(?:i want to |i would like to |please )?(?:make|build|create|design|start)(?: me)? )?(?:my |a |an |the )?(?:(dark|light|minimal|modern|personal|travel|food|photography) )?(?:blog(?: website| site)?|custom editorial website with a blog)(?: (?:called|named) [“"]?([\p{L}\p{N} &'-]{1,56})[”"]?)?[.!]?$/iu.exec(brief.trim())
  if(!match || base.buildPhase!=='awaiting-clarification')return null
  const title=match[2]?.trim()||'Untitled journal'
  const style=match[1]?.toLowerCase()
  const c=paletteFromAccent(style==='food'?'#b65326':style==='travel'?'#156948':'#4456ac')
  const dark=style==='dark'||style==='photography'
  const paper={color:dark?c.headerText:c.bodyText,backgroundColor:dark?c.bodyText:c.bodyBg}
  const module=createDefaultModule('blog')
  module.capabilities=['category-filter','post-search','article-reader-view']
  module.data={kind:'blog',heading:title,subtitle:'Add a short introduction',categories:['All'],authors:[],posts:[]}
  const site=attachModuleToSite({...base,title,pages:[],archetype:'blog',sourceKind:'ourstudio.blog.v1',
    branding:{wordmarkOnly:true},accent:c.accent,styles:{body:paper,header:paper,footer:paper,main:paper},
    textOverrides:{brand:title,'header-cta':'Articles','footer-brand':title,'footer-tagline':'','footer-top':'Back to top ↑'},
    linkOverrides:{'header-cta':'#articles'}},module)
  return site
}

export function saveArticle(site:Site,id:string,title:string,body:string,category:string):Site {
  const blog=site.modules?.find(m=>m.id==='blog')
  if(site.sourceKind!=='ourstudio.blog.v1'||blog?.data.kind!=='blog')throw Error('This blog is no longer open.')
  title=title.trim();body=body.trim();category=category.trim()||'Journal'
  if(!title||!body||title.length>120||body.length>12000||category.length>32||category.toLowerCase()==='all')throw Error('Enter a title, story and a category other than All.')
  const posts=[...blog.data.posts]
  const index=posts.findIndex(p=>p.id===id)
  if(id && index<0)throw Error('This article has changed. Reopen it to edit.')
  const post={id:id||crypto.randomUUID(),title,category,body,excerpt:body.slice(0,160),author:'',date:'',imageIndex:0,
    readTime:Math.ceil(body.split(/\s+/).length/220)+' min read'}
  if(index<0)posts.unshift(post)
  else posts[index]={...posts[index],...post}
  const updated=normalizeModule({...blog,data:{...blog.data,posts,categories:['All',...new Set(posts.map(p=>p.category))]}})
  const textOverrides={...site.textOverrides}
  for(const field of ['title','excerpt'])delete textOverrides['mod-blog-post-'+post.id+'-'+field]
  return {...site,textOverrides,modules:site.modules?.map(m=>m===blog?updated:m)}
}
