import type {Site} from '../builderData'
import type {SiteModule,BlogPost} from './types'
/** Owner-authored journals never invent stock cover images, subscribers or
 * author/date metadata. This is a rendering/content provenance flag, not authority. */
export function isOwnerAuthoredBlog(site:Site,mod:SiteModule){return mod.data.kind==='blog'&&(mod.data.authoring==='owner-authored'||site.sourceKind==='ourstudio.blog.v1'&&mod.id==='blog')}
export function ownerBlogModule(site:Site){
 const rows=(site.modules??[]).filter(m=>isOwnerAuthoredBlog(site,m))
 return rows.find(m=>m.rootPageId===site.activePageId)??(rows.length===1?rows[0]:undefined)
}
export function createOwnerArticle(id:string,title:string,body:string,category:string):BlogPost{
 title=title.trim();body=body.trim();category=category.trim()
 if(!id||!title||!body||!category||title.length>120||body.length>12000||category.length>32||category.toLowerCase()==='all')throw Error('Enter a title, story and a category other than All.')
 return {id,title,category,body,excerpt:body.slice(0,160),author:'',date:'',imageIndex:0,readTime:Math.ceil(body.split(/\s+/).length/220)+' min read'}
}
