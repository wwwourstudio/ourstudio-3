import {ExternalLink,Copy,Trash2} from 'lucide-react'
import type {PublishModalProps} from './publishModalTypes'
import type {PublishModalModel} from './usePublishModal'
export function PublishedLinksPanel({model,props}:{model:Pick<PublishModalModel,'publishedDetails'|'loadList'|'listLoading'|'listError'|'publishedList'|'handleCopy'|'copiedSlug'|'publishing'|'busySlug'|'releaseCompiled'|'handlePublish'|'handleUnpublish'>;props:Pick<PublishModalProps,'authUser'>}){
 const {publishedDetails,loadList,listLoading,listError,publishedList,handleCopy,copiedSlug,publishing,busySlug,releaseCompiled,handlePublish,handleUnpublish}=model
 const {authUser}=props
 return (
<>            {authUser&&<details ref={publishedDetails} className="border-b border-white/10 pb-2" onToggle={e=>{if(e.currentTarget.open)void loadList()}}>
              <summary className="cursor-pointer py-2 text-xs text-white/75">Published links</summary>
              {listLoading&&<p className="py-2 text-xs text-white/55">Loading…</p>}
              {listError&&<p role="alert" className="break-words py-2 text-xs text-white/75">{listError}</p>}
              {!listLoading&&!listError&&!publishedList.length&&<p className="py-2 text-xs text-white/55">No confirmed published links.</p>}
              {publishedList.map(item=><div key={item.slug} className="space-y-2 border-t border-white/10 py-3"><p className="truncate text-xs text-white">{item.title}</p><p className="truncate text-[10px] text-white/55">/?preview={item.slug}</p><div className="flex flex-wrap gap-1.5">
                <a href={item.url} target="_blank" rel="noreferrer" className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px]"><ExternalLink className="mr-1 inline size-3"/>Open</a>
                <button type="button" onClick={()=>void handleCopy(item.url,item.slug)} className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px]"><Copy className="mr-1 inline size-3"/>{copiedSlug===item.slug?'Copied':'Copy'}</button>
                <button type="button" disabled={publishing||busySlug===item.slug||!releaseCompiled} onClick={()=>void handlePublish(item.slug)} className="rounded-md bg-white/[.08] px-2.5 py-2 text-[11px] disabled:opacity-40">Update</button>
                <button type="button" disabled={busySlug===item.slug} onClick={()=>void handleUnpublish(item.slug)} aria-label={'Unpublish '+item.slug} className="rounded-md px-2.5 py-2 text-[11px] text-white/60"><Trash2 className="mr-1 inline size-3"/>Unpublish</button>
              </div></div>)}
            </details>}

</>
 )
}
