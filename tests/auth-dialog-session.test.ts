import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createDialogSession } from '../src/components/dialogSession'

function fixture() {
  let nextId = 0
  const timers = new Map<number, () => void>()
  const canceled: number[] = []
  const session = createDialogSession(
    callback => { const id = ++nextId; timers.set(id, callback); return id },
    id => { canceled.push(id); timers.delete(id) },
  )
  return { session, timers, canceled }
}

test('success animation and completion timers execute only within the current session', () => {
  const {session, timers} = fixture()
  const seen: string[] = []
  session.begin()
  session.later(session.token(), () => seen.push('exit'), 900)
  session.later(session.token(), () => seen.push('complete'), 1260)
  for (const run of timers.values()) run()
  assert.deepEqual(seen, ['exit', 'complete'])
})

test('closing cancels all pending timers and blocks late asynchronous UI updates', () => {
  const {session, timers, canceled} = fixture()
  session.begin()
  const oldToken = session.token()
  let callbackCount = 0
  session.later(oldToken, () => callbackCount++, 900)
  session.later(oldToken, () => callbackCount++, 1260)
  const stale = [...timers.values()]
  session.end()
  assert.equal(timers.size, 0)
  assert.deepEqual(canceled, [1, 2])
  for (const run of stale) run()
  assert.equal(callbackCount, 0)
  assert.equal(session.isCurrent(oldToken), false)
  session.begin()
  session.later(oldToken, () => callbackCount++, 100)
  assert.equal(timers.size, 0)
  assert.equal(session.isCurrent(session.token()), true)
})

test('reopen cannot inherit previous session callbacks', () => {
  const {session, timers} = fixture()
  session.begin()
  const oldToken = session.token()
  const seen: string[] = []
  session.later(oldToken, () => seen.push('old'), 100)
  const alreadyQueued = [...timers.values()][0]
  session.begin()
  const newToken = session.token()
  session.later(newToken, () => seen.push('new'), 100)
  alreadyQueued()
  for (const run of timers.values()) run()
  assert.deepEqual(seen, ['new'])
})
