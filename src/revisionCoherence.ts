import type { Message, Version } from './builderData'
import type { BuilderDraftSuggestion } from './builderNextActions'

export type BuiltVersionTarget = {
  index: number
  versionNumber: number
  label: string
  buildPhase: string
}

/** Finds the latest built (non-planning) revision newer than `current` so the
 * editor never strands users on an empty planning seed with no escape hatch. */
export function resolveNewerBuiltVersion(
  versions: readonly Version[],
  current: number,
  messages: readonly Message[],
): BuiltVersionTarget | null {
  const active = versions[Math.min(Math.max(0, current), Math.max(0, versions.length - 1))]
  if (!active || active.site.buildPhase !== 'awaiting-clarification') return null

  const candidates = new Set<number>()
  for (const msg of messages) {
    if (
      typeof msg.versionIndex === 'number' &&
      Number.isSafeInteger(msg.versionIndex) &&
      msg.versionIndex > current &&
      msg.versionIndex < versions.length
    ) {
      candidates.add(msg.versionIndex)
    }
  }
  for (let i = versions.length - 1; i > current; i -= 1) {
    candidates.add(i)
  }

  const ordered = [...candidates].sort((a, b) => b - a)
  for (const index of ordered) {
    const version = versions[index]
    const phase = version?.site.buildPhase ?? ''
    if (version && phase !== 'awaiting-clarification') {
      return {
        index,
        versionNumber: index + 1,
        label: version.label || `Draft V${index + 1}`,
        buildPhase: phase,
      }
    }
  }
  return null
}

/** Always-available draft-only starter prompt pills when the active revision
 * is still in planning phase (no website built yet). */
export function planningStarterSuggestions(): BuilderDraftSuggestion[] {
  return [
    {
      key: 'starter:photography',
      label: 'Photography website',
      prompt: 'Build a photography website',
    },
    {
      key: 'starter:portfolio',
      label: 'Design portfolio',
      prompt: 'Build a portfolio website',
    },
    {
      key: 'starter:rentals',
      label: 'Rental website',
      prompt: 'Build a rental website',
    },
    {
      key: 'starter:dark-architecture',
      label: 'Dark architecture site',
      prompt: 'Create a dark website for an architecture business',
    },
  ]
}
