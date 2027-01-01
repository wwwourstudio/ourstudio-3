type Props={failed:boolean;onRetry:()=>void;onClose:()=>void}
/** Render the existing closed owner gate; only the original scope can retry. */
export function WorkspaceSystemUnavailable({failed,onRetry,onClose}:Props){
 return <main className="grid min-h-dvh place-items-center bg-shell p-4 text-sm text-ink"><div className="max-w-sm space-y-3 text-center">{failed?<><p role="alert">Private graph unavailable</p><button type="button" className="rounded-lg bg-white px-3 py-2 text-black" onClick={onRetry}>Retry</button><button type="button" className="ml-2 rounded-lg border px-3 py-2" onClick={onClose}>Return to websites</button></>:<span className="sr-only" role="status">Checking Site Admin access</span>}</div></main>
}
