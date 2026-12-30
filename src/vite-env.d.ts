/// <reference types="vite/client" />

declare module '*plan.mjs?browser' {
  export function plan(request: unknown): {
    status: string
    execution: string
    frontier?: { proposals: Array<{action:'clarify';missing:string[]} | {action:'assign'|'verify'|'reuse'|'escalate'|'decompose'}> }
  }
}
