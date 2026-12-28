type Schedule = (callback: () => void, delay: number) => number
type Cancel = (timerId: number) => void

/** Invalidates a closed dialog's asynchronous UI callbacks, even after a reopen. */
export function createDialogSession(schedule: Schedule, cancel: Cancel) {
  let generation = 0
  let active = false
  const timers = new Set<number>()

  function end() {
    active = false
    generation++
    timers.forEach(cancel)
    timers.clear()
  }

  function isCurrent(token: number) {
    return active && token === generation
  }

  return {
    begin() {
      end()
      active = true
    },
    end,
    token: () => generation,
    isCurrent,
    later(token: number, callback: () => void, delay: number) {
      if (!isCurrent(token)) return
      const id = schedule(() => {
        if (!isCurrent(token)) return
        timers.delete(id)
        callback()
      }, delay)
      timers.add(id)
    },
  }
}
