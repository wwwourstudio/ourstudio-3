import { useEffect, useRef } from 'react'
import { getSharedRafScheduler } from './rafScheduler'

export type WaveMode = 'ambient' | 'active' | 'success'
export const WAVEGRID_SPACING = 22

type WaveguideBackgroundProps = {
  pulseKey: number
  mode?: WaveMode
  interactive?: boolean
  active?: boolean
  background?: string
  /** A single route burst using the same particle field; no ambient or cursor wake. */
  oneShotMs?: number
  onOneShotFrame?: (progress: number, renderer: 'canvas2d' | 'fallback') => void
}

type Ripple = {
  x: number
  y: number
  start: number
  strength: number
}

export function WaveguideBackground({
  pulseKey,
  mode = 'ambient',
  interactive = true,
  active = true,
  background = '#141414',
  oneShotMs,
  onOneShotFrame,
}: WaveguideBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const frameCallback = useRef(onOneShotFrame)
  frameCallback.current = onOneShotFrame
  const pulseStartRef = useRef<number | null>(pulseKey > 0 && active ? performance.now() : null)
  const interactiveRef=useRef(interactive)
  const prevPulseKeyRef = useRef(pulseKey)
  const modeRef = useRef<WaveMode>(mode)
  const energyRef = useRef(mode === 'success' ? 1 : mode === 'active' ? 0.65 : 0)
  const ripplesRef = useRef<Ripple[]>([])

  useEffect(() => {
    modeRef.current = mode
  }, [mode])
  useEffect(()=>{interactiveRef.current=interactive},[interactive])

  useEffect(() => {
    if (pulseKey !== prevPulseKeyRef.current) {
      prevPulseKeyRef.current = pulseKey
      pulseStartRef.current = active?performance.now():null
    }
    if(!active)pulseStartRef.current=null
  }, [pulseKey,active])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !active) return
    let ctx: CanvasRenderingContext2D | null = null
    try { ctx = canvas.getContext('2d') } catch { /* A matching CSS grid can still reveal the route. */ }
    const oneShot = typeof oneShotMs === 'number' && oneShotMs > 0
    if (!ctx && !oneShot) return
    const started = performance.now()
    let canvasLost = false

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const spacing = WAVEGRID_SPACING
    const baseRadius = 1.05
    let width = 0
    let height = 0
    let stopScheduler: (() => void) | null = null
    let lastPointerSpawn = 0

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (oneShot || !interactiveRef.current || reducedMotion) return
      const now = performance.now()
      if (now - lastPointerSpawn < 95) return
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return
      lastPointerSpawn = now
      ripplesRef.current.push({ x, y, start: now, strength: 0.42 })
      if (ripplesRef.current.length > 6) {
        ripplesRef.current.shift()
      }
    }

    const drawFrame = (now: number) => {
      const progress = oneShot ? Math.min(1, Math.max(0, (now-started)/oneShotMs!)) : 0
      // The shared burst normally spans a little over two seconds. Scale only
      // its clock to the route choreography; the exact same centers, harmonic
      // rings, radius, grayscale and draw geometry drive both surfaces.
      const virtualBurstAge = progress * 2.1
      const envelope = Math.min(1, progress / .10) * Math.min(1, (1-progress)/.2)
      const schedule = () => {
        if (oneShot) frameCallback.current?.(progress, ctx && !canvasLost ? 'canvas2d' : 'fallback')
        if (reducedMotion || (oneShot && progress >= 1)) {
          stopScheduler?.()
          stopScheduler = null
        }
      }
      if (!ctx || canvasLost) { schedule(); return }
      ctx.fillStyle = background
      ctx.fillRect(0, 0, width, height)

      const cx = width * 0.5
      const cy = height * 0.5
      const maxDist = Math.hypot(cx, cy) + spacing

      // Smoothly ramp field energy based on auth workflow state
      const targetEnergy =
        modeRef.current === 'success' ? 1.0 : modeRef.current === 'active' ? 0.6 : 0.0
      energyRef.current += (targetEnergy - energyRef.current) * 0.045
      const energy = oneShot ? 0 : energyRef.current

      // Multi-ring login / action shockwave burst
      let burst = 0
      let burstElapsed = 0
      if ((oneShot || pulseStartRef.current !== null) && !reducedMotion) {
        burstElapsed = oneShot ? virtualBurstAge : (now - pulseStartRef.current!) / 1000
        if (burstElapsed < 3.2) {
          const attack = Math.min(1, burstElapsed / 0.14)
          const decay = Math.exp(-burstElapsed * 0.92)
          burst = attack * decay
        } else {
          pulseStartRef.current = null
        }
      }

      // Prune finished pointer wake ripples
      if (ripplesRef.current.length > 0) {
        ripplesRef.current = ripplesRef.current.filter(r => now - r.start < 1850)
      }

      const t = now * 0.001
      const offsetX = (width % spacing) * 0.5
      const offsetY = (height % spacing) * 0.5
      const speedScale = 1 + energy * 1.15

      // Gently drifting secondary interference centers for organic silk waves
      const src1x = cx + Math.sin(t * 0.34) * width * 0.28
      const src1y = cy + Math.cos(t * 0.27) * height * 0.22
      const src2x = cx - Math.cos(t * 0.29) * width * 0.26
      const src2y = cy + Math.sin(t * 0.31) * height * 0.24

      for (let y = offsetY; y <= height; y += spacing) {
        const dy = y - cy
        const dy1 = y - src1y
        const dy2 = y - src2y

        for (let x = offsetX; x <= width; x += spacing) {
          const dx = x - cx
          const dist = Math.hypot(dx, dy)

          let intensity = 0
          let shiftX = 0
          let shiftY = 0
          let routeMask = oneShot ? 0 : 1

          if (!reducedMotion) {
            // Layered interference wave field: radial center + drifting twin swells + diagonal silk shear
            const centerWave = Math.sin(dist * 0.036 - t * 1.45 * speedScale)
            const swellA = Math.sin(Math.hypot(x - src1x, dy1) * 0.029 - t * 1.1 * speedScale)
            const swellB = Math.sin(Math.hypot(x - src2x, dy2) * 0.026 + t * 0.85 * speedScale)
            const ribbon = Math.sin((x * 0.014 + y * 0.019) - t * 1.05 * speedScale)

            const field =
              centerWave * 0.36 + swellA * 0.28 + swellB * 0.2 + ribbon * 0.28
            const crest = Math.pow(Math.max(0, field * 0.72 + 0.28), 3.1)

            intensity = oneShot ? 0 : crest * (0.34 + energy * 0.36)

            // Subtle flowing wave displacement so particles visibly drift like silk
            if (!oneShot) shiftX += Math.sin(y * 0.018 + t * 0.9 * speedScale) * (1.2 + energy * 1.4)
            if (!oneShot) shiftY += Math.cos(x * 0.016 - t * 0.85 * speedScale) * (1.6 + energy * 1.8)

            // Interactive cursor ripple wake
            for (let i = 0; i < ripplesRef.current.length; i++) {
              const rp = ripplesRef.current[i]
              const age = (now - rp.start) / 1000
              const rdx = x - rp.x
              const rdy = y - rp.y
              const rDist = Math.hypot(rdx, rdy)
              const ring = age * 210
              const sigma = 28 + age * 18
              const env = Math.exp(-((rDist - ring) ** 2) / (2 * sigma * sigma))
              const fade = Math.max(0, 1 - age / 1.85) * rp.strength
              const wave = env * fade
              intensity = Math.min(1, intensity + wave * 0.85)
              if (rDist > 0.001) {
                shiftX += (rdx / rDist) * wave * 3.8
                shiftY += (rdy / rDist) * wave * 3.8
              }
            }

            // Three-ring cascading harmonic burst on login / signup / success
            if (burst > 0.001) {
              const speed = Math.max(390, maxDist * 0.76)
              const ring1 = burstElapsed * speed
              const ring2 = (burstElapsed - 0.24) * speed
              const ring3 = (burstElapsed - 0.48) * speed
              const sigma = 44 + burstElapsed * 26

              const e1 = Math.exp(-((dist - ring1) ** 2) / (2 * sigma * sigma))
              const e2 =
                burstElapsed > 0.24
                  ? Math.exp(-((dist - ring2) ** 2) / (2 * (sigma * 0.88) ** 2)) * 0.78
                  : 0
              const e3 =
                burstElapsed > 0.48
                  ? Math.exp(-((dist - ring3) ** 2) / (2 * (sigma * 0.76) ** 2)) * 0.56
                  : 0
              const harmonic =
                Math.max(0, Math.sin(dist * 0.07 - burstElapsed * 11.5)) * 0.36
              const burstWave = Math.min(1, e1 + e2 + e3 + harmonic * Math.max(e1, e2, e3))

              intensity = Math.min(1, intensity + burstWave * (0.6 + burst * 0.45))
              if (oneShot) routeMask = burstWave * envelope
              if (dist > 0.001) {
                const push = burstWave * burst * (modeRef.current === 'success' ? 6.2 : 3.6)
                shiftX += (dx / dist) * push
                shiftY += (dy / dist) * push
              }
            }
          }

          const px = x + shiftX
          const py = y + shiftY

          // Soft vignette so the particle field recedes gently toward the edges
          const normDist = dist / maxDist
          const edgeFade = Math.max(0.42, 1 - normDist * normDist * 0.42)
          const r = baseRadius + intensity * (1.55 + burst * 0.55 + energy * 0.28)
          const shade = Math.min(
            255,
            Math.round((86 + intensity * (158 + burst * 42 + energy * 20)) * edgeFade),
          )
          const alpha = Math.min(0.96, (0.38 + intensity * 0.58) * edgeFade)

          if (oneShot && routeMask < .002) continue
          ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${(alpha * routeMask).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      schedule()
    }

    const onLost = () => { if (oneShot) canvasLost = true }
    canvas.addEventListener('contextlost', onLost)
    resize()
    const observer = new ResizeObserver(() => {
      resize()
      if (reducedMotion) {
        drawFrame(performance.now())
      }
    })
    if (canvas.parentElement) {
      observer.observe(canvas.parentElement)
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    drawFrame(performance.now())
    if (!reducedMotion) {
      stopScheduler = getSharedRafScheduler().register(
        oneShot ? 'settle' : 'idle',
        ({ now }) => drawFrame(now),
        { continuous: true, respectReducedMotion: true },
      )
    }

    return () => {
      observer.disconnect()
      canvas.removeEventListener('contextlost', onLost)
      window.removeEventListener('pointermove', onPointerMove)
      stopScheduler?.()
      stopScheduler = null
    }
  }, [active,background,oneShotMs])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-wave-active={active?"true":"false"}
      data-wave-pulse-key={pulseKey}
      data-wave-field={oneShotMs ? 'route-once' : 'ambient'}
      className="pointer-events-none absolute inset-0 size-full"
    />
  )
}
