import {createHash} from 'node:crypto'
export function hashSeed(input: string): number {
  const h = createHash('sha256').update(input).digest()
  return h.readUInt32BE(0) >>> 0
}

export function makeRng(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-7, rng())
  const u2 = rng()
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2)
}

export const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v)

export type Rgb = [number, number, number]

export function hexToRgb(hex: string | undefined, fallback: Rgb): Rgb {
  if (!hex) return fallback
  const m = hex.trim().toLowerCase().match(/^#([\da-f]{3}|[\da-f]{6})$/)
  if (!m) return fallback
  const raw = m[1]
  const full = raw.length === 3 ? raw.split('').map(c => c + c).join('') : raw
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ]
}

export const toNorm = (c: number) => (c / 255) * 2 - 1
export const fromNorm = (v: number) => Math.round(clamp((v + 1) * 0.5, 0, 1) * 255)
