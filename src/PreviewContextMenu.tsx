import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronRight,
  Copy,
  HelpCircle,
  ImagePlus,
  LayoutGrid,
  Move,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react'
import type { SelectedElement } from './builderData'

export type ContextMenuTab = 'content' | 'style' | 'layout' | 'motion'
export type ContextMenuMediaTab = 'library' | 'generate' | 'edit' | 'video'

type PreviewContextMenuProps = {
  x: number
  y: number
  selected: SelectedElement
  parentLabel: string | null
  hasOverrides: boolean
  hasGeometryOverrides?: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  canDuplicate: boolean
  canDelete: boolean
  deleteLabel?: string
  onClose: () => void
  onOpenTab: (tab: ContextMenuTab, mediaTab?: ContextMenuMediaTab) => void
  onAskAiPair: () => void
  onAiRemix?: () => void
  onDuplicate?: () => void
  onMove: (delta: -1 | 1) => void
  onSelectParent: () => void
  onReset: () => void
  onResetGeometry?: () => void
  onDelete?: () => void
}

const HELP_SHORTCUTS = [
  { label: 'Click header link', detail: 'Switch pages' },
  { label: 'Double-click text', detail: 'Edit inline' },
  { label: 'Drag corner dots', detail: 'Move or resize' },
  { label: 'Shift + click', detail: 'Select multiple' },
  { label: 'Tools button', detail: 'Open element settings' },
  { label: 'Right-click', detail: 'Open this menu' },
]

export function PreviewContextMenu({
  x,
  y,
  selected,
  parentLabel,
  hasOverrides,
  hasGeometryOverrides = false,
  canMoveUp,
  canMoveDown,
  canDuplicate,
  canDelete,
  deleteLabel = 'Delete',
  onClose,
  onOpenTab,
  onAskAiPair,
  onAiRemix,
  onDuplicate,
  onMove,
  onSelectParent,
  onReset,
  onResetGeometry,
  onDelete,
}: PreviewContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState({ left: x, top: y })
  const [helpOpen, setHelpOpen] = useState(false)
  const [helpSide, setHelpSide] = useState<'right' | 'left'>('right')

  const isMedia = selected.kind === 'media' || selected.id === 'section-hero'
  const isText = selected.kind === 'text'

  useLayoutEffect(() => {
    const el = menuRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const pad = 10
    const nextLeft = Math.max(pad, Math.min(x, window.innerWidth - rect.width - pad))
    const nextTop = Math.max(pad, Math.min(y, window.innerHeight - rect.height - pad))
    setPos({ left: nextLeft, top: nextTop })
    setHelpSide(nextLeft + rect.width + 236 > window.innerWidth ? 'left' : 'right')
  }, [x, y])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('resize', onClose)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose])

  const rowClass =
    'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-white/90 transition-colors duration-100 hover:bg-white/[0.08] hover:text-white disabled:pointer-events-none disabled:opacity-35'

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={`Actions for ${selected.label}`}
      style={{ left: pos.left, top: pos.top }}
      className="os-fade-in fixed z-[120] w-[236px] rounded-xl bg-[#1a1a1c]/95 p-1.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl"
    >
      <div className="mb-1 flex items-center justify-between gap-2 px-2 pb-1.5 pt-0.5">
        <span className="truncate text-[11px] font-semibold text-white">{selected.label}</span>
        <span className="shrink-0 font-mono text-[9.5px] text-white/45">&lt;{selected.tag}&gt;</span>
      </div>
      <div className="mb-1 h-px bg-white/[0.06]" />

      <div className="space-y-0.5">
        {isMedia ? (
          <>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenTab('content', 'generate')
                onClose()
              }}
              className="flex w-full items-center gap-2.5 rounded-lg bg-white px-2.5 py-1.5 text-left text-[12px] font-semibold text-black transition-colors duration-100 hover:bg-white/90"
            >
              <Sparkles className="size-3.5" />
              <span>AI generate image</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onOpenTab('content', 'edit')
                onClose()
              }}
              className={rowClass}
            >
              <Wand2 className="size-3.5 text-white/55" />
              <span>AI edit current image</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                if (onAiRemix) onAiRemix()
                else onAskAiPair()
                onClose()
              }}
              className="flex w-full items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-left text-[12px] font-semibold text-black transition-colors duration-100 hover:bg-white/90"
            >
              <span className="flex items-center gap-2.5">
                <Sparkles className="size-3.5" />
                <span>AI remix this</span>
              </span>
              <span className="text-[10px] font-semibold opacity-60">Auto</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onAskAiPair()
                onClose()
              }}
              className={rowClass}
            >
              <Wand2 className="size-3.5 text-white/55" />
              <span>AI style pair (Auto)</span>
            </button>
          </>
        )}
      </div>

      <div className="my-1 h-px bg-white/[0.06]" />

      <div className="space-y-0.5">
        {(isText || isMedia) && (
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              onOpenTab('content', isMedia ? 'library' : undefined)
              onClose()
            }}
            className={rowClass}
          >
            {isMedia ? <ImagePlus className="size-3.5 text-white/55" /> : <Type className="size-3.5 text-white/55" />}
            <span>{isMedia ? 'Swap media' : 'Edit text'}</span>
          </button>
        )}
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onOpenTab('style')
            onClose()
          }}
          className={rowClass}
        >
          <Palette className="size-3.5 text-white/55" />
          <span>Style &amp; font</span>
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onOpenTab('layout')
            onClose()
          }}
          className={rowClass}
        >
          <LayoutGrid className="size-3.5 text-white/55" />
          <span>Layout &amp; spacing</span>
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onOpenTab('motion')
            onClose()
          }}
          className={rowClass}
        >
          <Move className="size-3.5 text-white/55" />
          <span>Motion &amp; shader</span>
        </button>
      </div>

      {(parentLabel || canDuplicate || canMoveUp || canMoveDown || hasGeometryOverrides || hasOverrides || canDelete) && (
        <>
          <div className="my-1 h-px bg-white/[0.06]" />
          <div className="space-y-0.5">
            {parentLabel && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelectParent()
                  onClose()
                }}
                className={rowClass}
              >
                <ArrowUpRight className="size-3.5 text-white/55" />
                <span className="truncate">Select {parentLabel}</span>
              </button>
            )}
            {canDuplicate && onDuplicate && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDuplicate()
                  onClose()
                }}
                className={rowClass}
              >
                <Copy className="size-3.5 text-white/55" />
                <span>Duplicate</span>
              </button>
            )}
            {(canMoveUp || canMoveDown) && (
              <>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canMoveUp}
                  onClick={() => {
                    onMove(-1)
                    onClose()
                  }}
                  className={rowClass}
                >
                  <ArrowUp className="size-3.5 text-white/55" />
                  <span>Move earlier</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!canMoveDown}
                  onClick={() => {
                    onMove(1)
                    onClose()
                  }}
                  className={rowClass}
                >
                  <ArrowDown className="size-3.5 text-white/55" />
                  <span>Move later</span>
                </button>
              </>
            )}
            {hasGeometryOverrides && onResetGeometry && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onResetGeometry()
                  onClose()
                }}
                className={rowClass}
              >
                <RotateCcw className="size-3.5 text-white/75" />
                <span>Reset size &amp; position</span>
              </button>
            )}
            {hasOverrides && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onReset()
                  onClose()
                }}
                className={rowClass}
              >
                <RotateCcw className="size-3.5 text-white/55" />
                <span>Reset styles</span>
              </button>
            )}
            {canDelete && onDelete && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onDelete()
                  onClose()
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-white/75 transition-colors duration-100 hover:bg-white/[0.1] hover:text-white"
              >
                <Trash2 className="size-3.5 text-white/55" />
                <span>{deleteLabel}</span>
              </button>
            )}
          </div>
        </>
      )}

      <div className="my-1 h-px bg-white/[0.06]" />

      <div
        className="relative"
        onMouseEnter={() => setHelpOpen(true)}
        onMouseLeave={() => setHelpOpen(false)}
      >
        <button
          type="button"
          role="menuitem"
          aria-haspopup="menu"
          aria-expanded={helpOpen}
          onClick={() => setHelpOpen(prev => !prev)}
          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-white/75 transition-colors duration-100 hover:bg-white/[0.08] hover:text-white"
        >
          <span className="flex items-center gap-2.5">
            <HelpCircle className="size-3.5 text-white/55" />
            <span>Help &amp; shortcuts</span>
          </span>
          <ChevronRight className="size-3.5 text-white/45" />
        </button>

        {helpOpen && (
          <div
            role="menu"
            aria-label="Editor help shortcuts"
            className={`os-fade-in absolute bottom-0 z-[130] w-[224px] rounded-xl bg-[#1a1a1c]/95 p-2.5 shadow-[0_18px_50px_rgba(0,0,0,0.68)] backdrop-blur-xl ${
              helpSide === 'right' ? 'left-full ml-1.5' : 'right-full mr-1.5'
            }`}
          >
            <div className="mb-2 px-1 text-[10px] font-semibold tracking-wider text-white/45 uppercase">
              Quick guide
            </div>
            <div className="space-y-1.5">
              {HELP_SHORTCUTS.map(item => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.045] px-2.5 py-1.5"
                >
                  <span className="text-[11px] font-medium text-white/90">{item.label}</span>
                  <span className="text-[10px] text-white/50">{item.detail}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
