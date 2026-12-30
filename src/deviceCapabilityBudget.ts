// Typed browser hardware capability probe and conservative resource budget.
// Never reports a generic GPU badge or initiates hidden downloads/telemetry.

export type DeviceBudgetTier = 'constrained' | 'standard' | 'high'

export type RawDeviceSignals = {
  hardwareConcurrency: number | null
  deviceMemoryGb: number | null
  reducedMotion: boolean
  saveData: boolean
  effectiveConnectionType: string | null
  webGpuSupported: boolean
  webGpuAdapterConfirmed: boolean
  webGpuMaxBufferBytes: number | null
  softwareRendererLikely: boolean
}

export type DeviceResourceBudget = {
  tier: DeviceBudgetTier
  maxWorkers: number
  maxMotionInstances: number
  maxRasterPixels: number
  allowWebGpu: boolean
  allowHeavyEffects: boolean
  lowerPowerFallback: boolean
  reasons: string[]
}

const positiveFinite = (x: unknown): number | null =>
  typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : null

/** Synchronous, zero-prompt signal snapshot. Does not request a GPU adapter. */
export function probeSyncDeviceSignals(): RawDeviceSignals {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      hardwareConcurrency: null,
      deviceMemoryGb: null,
      reducedMotion: false,
      saveData: false,
      effectiveConnectionType: null,
      webGpuSupported: false,
      webGpuAdapterConfirmed: false,
      webGpuMaxBufferBytes: null,
      softwareRendererLikely: false,
    }
  }
  const nav = navigator as Navigator & {
    deviceMemory?: number
    connection?: { saveData?: boolean; effectiveType?: string }
    gpu?: { requestAdapter?: () => Promise<unknown> }
  }
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const effectiveConnectionType =
    typeof nav.connection?.effectiveType === 'string' ? nav.connection.effectiveType : null
  return {
    hardwareConcurrency: positiveFinite(nav.hardwareConcurrency),
    deviceMemoryGb: positiveFinite(nav.deviceMemory),
    reducedMotion: Boolean(reducedMotion),
    saveData: nav.connection?.saveData === true,
    effectiveConnectionType,
    webGpuSupported: typeof nav.gpu?.requestAdapter === 'function',
    webGpuAdapterConfirmed: false,
    webGpuMaxBufferBytes: null,
    softwareRendererLikely: false,
  }
}

/** Optional bounded WebGPU adapter probe. Fail-closed on error, timeout, or software fallback. */
export async function probeWebGpuAdapter(
  signals: RawDeviceSignals,
  timeoutMs = 1500,
): Promise<RawDeviceSignals> {
  if (!signals.webGpuSupported || typeof navigator === 'undefined') return signals
  const nav = navigator as Navigator & {
    gpu?: {
      requestAdapter?: (opts?: { powerPreference?: string }) => Promise<{
        limits?: { maxBufferSize?: number }
        info?: { description?: string; architecture?: string; isFallbackAdapter?: boolean }
        isFallbackAdapter?: boolean
      } | null>
    }
  }
  if (typeof nav.gpu?.requestAdapter !== 'function') return signals
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const adapter = await Promise.race([
      nav.gpu.requestAdapter(),
      new Promise<null>(resolve => {
        timer = setTimeout(() => resolve(null), Math.max(100, Math.min(timeoutMs, 5000)))
      }),
    ])
    if (!adapter) return signals
    const info = adapter.info as { description?: string; architecture?: string; isFallbackAdapter?: boolean } | undefined
    const desc = `${info?.description ?? ''} ${info?.architecture ?? ''}`.toLowerCase()
    const isFallback =
      (adapter as { isFallbackAdapter?: boolean }).isFallbackAdapter === true ||
      info?.isFallbackAdapter === true ||
      /\b(swiftshader|llvmpipe|software|basic render)\b/.test(desc)
    return {
      ...signals,
      webGpuAdapterConfirmed: !isFallback,
      webGpuMaxBufferBytes: positiveFinite(adapter.limits?.maxBufferSize),
      softwareRendererLikely: isFallback,
    }
  } catch {
    return signals
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/** Conservative resource budget from typed device signals. */
export function computeDeviceBudget(signals: RawDeviceSignals): DeviceResourceBudget {
  const reasons: string[] = []
  const slowNet =
    signals.effectiveConnectionType === 'slow-2g' || signals.effectiveConnectionType === '2g'
  const lowCores = signals.hardwareConcurrency !== null && signals.hardwareConcurrency <= 2
  const lowMem = signals.deviceMemoryGb !== null && signals.deviceMemoryGb <= 2

  if (signals.reducedMotion) reasons.push('reduced-motion')
  if (signals.saveData) reasons.push('save-data')
  if (slowNet) reasons.push('slow-network')
  if (lowCores) reasons.push('low-cpu-cores')
  if (lowMem) reasons.push('low-device-memory')
  if (signals.softwareRendererLikely) reasons.push('software-renderer')
  if (!signals.webGpuAdapterConfirmed) reasons.push('webgpu-unconfirmed')

  const constrained =
    signals.reducedMotion ||
    signals.saveData ||
    slowNet ||
    lowCores ||
    lowMem ||
    signals.softwareRendererLikely

  if (constrained) {
    return {
      tier: 'constrained',
      maxWorkers: 1,
      maxMotionInstances: signals.reducedMotion ? 0 : 2,
      maxRasterPixels: 640 * 360,
      allowWebGpu: false,
      allowHeavyEffects: false,
      lowerPowerFallback: true,
      reasons,
    }
  }

  const high =
    signals.webGpuAdapterConfirmed &&
    (signals.hardwareConcurrency ?? 0) >= 8 &&
    (signals.deviceMemoryGb ?? 0) >= 8

  return {
    tier: high ? 'high' : 'standard',
    maxWorkers: high ? 2 : 1,
    maxMotionInstances: high ? 6 : 4,
    maxRasterPixels: high ? 1920 * 1080 : 1280 * 720,
    allowWebGpu: signals.webGpuAdapterConfirmed,
    allowHeavyEffects: high,
    lowerPowerFallback: false,
    reasons,
  }
}
