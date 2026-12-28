import { useEffect, useRef } from 'react'

type WaveguideBackgroundProps = {
  pulseKey: number
}

export function WaveguideBackground({ pulseKey }: WaveguideBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pulseStartRef = useRef<number | null>(pulseKey > 0 ? performance.now() : null)
  const prevPulseKeyRef = useRef(pulseKey)

  useEffect(() => {
    if (pulseKey !== prevPulseKeyRef.current) {
      prevPulseKeyRef.current = pulseKey
      pulseStartRef.current = performance.now()
    }
  }, [pulseKey])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const spacing = 22
    const baseRadius = 1.05
    let width = 0
    let height = 0
    let rafId = 0

    const resize = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const rect = parent.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const drawFrame = (now: number) => {
      ctx.fillStyle = '#141414'
      ctx.fillRect(0, 0, width, height)

      const cx = width * 0.5
      const cy = height * 0.5
      const maxDist = Math.hypot(cx, cy) + spacing

      // Compute transient generation burst (0..1)
      let burst = 0
      let burstElapsed = 0
      if (pulseStartRef.current !== null && !reducedMotion) {
        burstElapsed = (now - pulseStartRef.current) / 1000
        if (burstElapsed < 2.6) {
          // Fast attack, smooth exponential decay
          const attack = Math.min(1, burstElapsed / 0.18)
          const decay = Math.exp(-burstElapsed * 1.15)
          burst = attack * decay
        } else {
          pulseStartRef.current = null
        }
      }

      const t = now * 0.001
      const offsetX = (width % spacing) * 0.5
      const offsetY = (height % spacing) * 0.5

      for (let y = offsetY; y <= height; y += spacing) {
        const dy = y - cy
        for (let x = offsetX; x <= width; x += spacing) {
          const dx = x - cx
          const dist = Math.hypot(dx, dy)

          let intensity = 0
          let shift = 0

          if (!reducedMotion) {
            // Subtle continuous ambient waveguide ripple radiating outward
            const ambientWave = Math.sin(dist * 0.042 - t * 1.65)
            const ambientCrest = Math.pow(Math.max(0, ambientWave), 4)
            intensity = ambientCrest * 0.28

            // Energetic concentric waveguide pulses while generating layout
            if (burst > 0.001) {
              const speed = Math.max(360, maxDist * 0.72)
              const ring1 = burstElapsed * speed
              const ring2 = (burstElapsed - 0.34) * speed
              const sigma = 46 + burstElapsed * 24

              const e1 = Math.exp(-((dist - ring1) ** 2) / (2 * sigma * sigma))
              const e2 =
                burstElapsed > 0.34
                  ? Math.exp(-((dist - ring2) ** 2) / (2 * (sigma * 0.85) ** 2)) * 0.72
                  : 0
              const harmonic = Math.max(0, Math.sin(dist * 0.065 - burstElapsed * 9.5)) * 0.35
              const burstWave = Math.min(1, e1 + e2 + harmonic * Math.max(e1, e2))

              intensity = Math.min(1, intensity + burstWave * (0.55 + burst * 0.45))
              shift = burstWave * burst * 2.2
            }
          }

          const invDist = dist > 0.001 ? 1 / dist : 0
          const px = x + dx * invDist * shift
          const py = y + dy * invDist * shift

          // Subtle edge vignette so the particle field recedes softly
          const edgeFade = Math.max(0.55, 1 - (dist / maxDist) * 0.32)
          const r = baseRadius + intensity * (1.2 + burst * 0.4)
          const shade = Math.min(255, Math.round((98 + intensity * (142 + burst * 32)) * edgeFade))
          const alpha = Math.min(0.95, (0.5 + intensity * 0.45) * edgeFade)

          ctx.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha.toFixed(3)})`
          ctx.beginPath()
          ctx.arc(px, py, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame)
      }
    }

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

    drawFrame(performance.now())

    return () => {
      observer.disconnect()
      if (rafId) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    />
  )
}
