// The Suspense/auth shell and initial workspace entrance share one mark draw.
// Route changes after initial entry start a fresh, exact brand animation.
let firstMarkStart:number|null=null
export const ROUTE_MARK_MS=1760
export function startInitialMark(now=performance.now()):number {
 firstMarkStart??=now
 return Math.max(0,Math.min(ROUTE_MARK_MS,now-firstMarkStart))
}
export function readInitialMark(now=performance.now()):number {
 return firstMarkStart===null?0:Math.max(0,Math.min(ROUTE_MARK_MS,now-firstMarkStart))
}
export function resetInitialMark(){firstMarkStart=null}
