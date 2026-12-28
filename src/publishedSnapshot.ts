function stableSnapshot(value: unknown): string {
  if (Array.isArray(value)) return '[' + value.map(stableSnapshot).join(',') + ']'
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>
    return '{' + Object.keys(obj).sort().map(key => JSON.stringify(key) + ':' + stableSnapshot(obj[key])).join(',') + '}'
  }
  return JSON.stringify(value) ?? 'null'
}

/** Only an exact server readback of the owner, route, version and snapshot qualifies. */
export function matchesPublishedSnapshot(
  actual: Record<string, unknown> | undefined,
  expected: { ownerId: string; slug: string; title: string; versionLabel: string; siteState: unknown },
): boolean {
  return Boolean(actual && actual.ownerId === expected.ownerId && actual.slug === expected.slug &&
    actual.title === expected.title && actual.versionLabel === expected.versionLabel &&
    stableSnapshot(actual.siteState) === stableSnapshot(expected.siteState))
}
