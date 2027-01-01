import {Film,ImagePlus,Sparkles,Wand2} from 'lucide-react'
import type {MediaStudioTab} from './mediaStudioTypes'
import type {MediaStudioModel} from './useMediaStudio'
const tabs: Array<{ id: MediaStudioTab; label: string; icon: typeof ImagePlus }> = [
    { id: 'library', label: 'Library', icon: ImagePlus },
    { id: 'generate', label: 'Generate', icon: Sparkles },
    { id: 'edit', label: 'Edit', icon: Wand2 },
    { id: 'video', label: 'Video', icon: Film },
  ]


export function MediaStudioTabs({model}:{model:Pick<MediaStudioModel,'subTab'|'setSubTab'|'setError'>}){
 const {subTab,setSubTab,setError}=model
 return (
      <div
        role="tablist"
        aria-label="Media studio modes"
        className="os-media-tabs grid gap-0.5 rounded-lg bg-white/[0.04] p-0.5"
      >
        {tabs.map(item => {
          const Icon = item.icon
          const active = subTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSubTab(item.id)
                setError('')
              }}
              className={`inline-flex min-w-0 min-h-9 items-center justify-center gap-1 rounded-md px-1.5 py-1 text-[10.5px] font-medium transition-colors duration-150 ${
                active ? 'bg-white text-black' : 'text-muted/80 hover:text-white'
              }`}
            >
              <Icon className="size-3 shrink-0" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </div>


 )
}
