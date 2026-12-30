import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveNewerBuiltVersion, planningStarterSuggestions } from '../src/revisionCoherence'
import { composeInitialPreviewPair } from '../src/initialPreviewGraph'
import { normalizeSite, type Version, type Message } from '../src/builderData'

test('resolveNewerBuiltVersion detects V2 draft behind V1 planning seed', () => {
  const pair = composeInitialPreviewPair('Build a photography website')
  assert.ok(pair)
  const built = normalizeSite(pair.a.site)
  const planning = normalizeSite({ ...built, buildPhase: 'awaiting-clarification' })
  const versions: Version[] = [
    { site: planning, label: 'Initial planning seed', time: '12:00' },
    { site: built, label: 'Initial local preview A', time: '12:01' },
  ]
  const messages: Message[] = [{ prompt: 'Build a photography website', reply: 'Compare A/B', versionIndex: 1 }]
  const found = resolveNewerBuiltVersion(versions, 0, messages)
  assert.ok(found)
  assert.equal(found.index, 1)
  assert.equal(found.versionNumber, 2)
  assert.equal(resolveNewerBuiltVersion(versions, 1, messages), null)
})

test('planningStarterSuggestions provides non-empty draft prompts', () => {
  const pills = planningStarterSuggestions()
  assert.ok(pills.length >= 3)
  assert.ok(pills.every(p => p.key && p.label && p.prompt))
})
