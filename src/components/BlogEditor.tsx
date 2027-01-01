import {useState} from 'react'
import type {Site} from '../builderData'
import {ownerBlogModule} from '../site-modules/owner-blog'
import {saveArticle} from '../localBlog'

export function BlogEditor({site,save}:{site:Site;save:(next:Site)=>void}) {
  const [id,select]=useState('')
  const [error,setError]=useState('')
  const module=ownerBlogModule(site),data=module?.data
  if(!module||data?.kind!=='blog')return null
  const post=data.posts.find(p=>p.id===id)
  const field='block w-full rounded-lg border border-line bg-shell p-2 text-sm'
  return <details className="rounded-xl border border-line p-3">
    <summary className="cursor-pointer font-medium">Blog posts · {data.posts.length}</summary>
    <select className={field+' mt-3'} aria-label="Choose article" value={id} onChange={e=>{select(e.target.value);setError('')}}>
      <option value="">New article</option>
      {data.posts.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
    </select>
    <form key={id} className="mt-2 space-y-2" onSubmit={e=>{
      e.preventDefault()
      const form=new FormData(e.currentTarget)
      try {save(saveArticle(site,id,String(form.get('title')),String(form.get('story')),String(form.get('category'))))}
      catch(err){setError(err instanceof Error?err.message:'Article could not be saved.')}
    }}>
      <input className={field} name="title" required maxLength={120} aria-label="Article title" placeholder="Article title" defaultValue={site.textOverrides['mod-'+module.id+'-post-'+id+'-title']??post?.title}/>
      <input className={field} name="category" maxLength={32} aria-label="Article category" placeholder="Category" defaultValue={post?.category}/>
      <textarea className={field} name="story" required maxLength={12000} rows={5} aria-label="Article body" placeholder="Write your story…" defaultValue={post?.body}/>
      {error&&<p role="alert">{error}</p>}
      <button className="rounded-lg bg-white px-3 py-2 font-semibold text-black">Save to draft</button>
      <p className="text-muted">Updates the preview. Publishing and subscriptions are separate.</p>
    </form>
  </details>
}
