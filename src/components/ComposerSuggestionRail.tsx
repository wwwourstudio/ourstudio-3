import { useLayoutEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react'

type Props = { label: string; children: ReactNode; className?: string }

export function ComposerSuggestionRail({ label, children, className = '' }: Props) {
  const rail = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })

  function measure() {
    const el = rail.current
    if (!el) return
    const left = el.scrollLeft > 1
    const right = el.scrollWidth - el.clientWidth - el.scrollLeft > 1
    setEdges(prev => prev.left === left && prev.right === right ? prev : { left, right })
  }

  useLayoutEffect(() => {
    const el = rail.current!
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const child of el.children) observer.observe(child)
    return () => observer.disconnect()
  }, [children])

  useLayoutEffect(() => {
    const el = rail.current!
    // Keep horizontal trackpads, pinch zoom and touch native. Let the page
    // take over at either end when using a vertical mouse wheel.
    function wheel(event: WheelEvent) {
      if (event.deltaX || event.ctrlKey || event.shiftKey || !event.cancelable) return
      const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
        : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? el.clientWidth : 1
      const before = el.scrollLeft
      el.scrollLeft += event.deltaY * step
      if (el.scrollLeft !== before) event.preventDefault()
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  function reveal(event: FocusEvent<HTMLDivElement>) {
    const el = event.currentTarget
    if (!(event.target instanceof HTMLButtonElement)) return
    const inset = parseFloat(getComputedStyle(el).scrollPaddingLeft)
    const bounds = el.getBoundingClientRect()
    const pill = event.target.getBoundingClientRect()
    if (pill.left < bounds.left + inset) el.scrollLeft += pill.left - bounds.left - inset
    else if (pill.right > bounds.right - inset) el.scrollLeft += pill.right - bounds.right + inset
    measure()
  }

  return (
    <div ref={rail} role="group" aria-label={label}
      className={`os-composer-suggestions min-w-0 gap-1.5 ${className}`}
      data-overflow-left={edges.left} data-overflow-right={edges.right}
      onScroll={measure} onFocusCapture={reveal}>
      {children}
    </div>
  )
}
