/**
 * Offline owner-local receipt journal. No server routes, accounts, credentials,
 * raw prompt/site/output persistence or production admission. The trusted local
 * host must supply exact scope and actual independently qualified output checks.
 */
import { createHash, randomBytes } from 'node:crypto'
import { closeSync, lstatSync, openSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, normalize } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const OWNER_LEDGER_VERSION = 'ourstudio.owner-local-dojo-ledger.v1' as const
export const OWNER_LEDGER_AXIOM_PIN = 'c2cbb6109e4cbb66a634839ea9ac7df28638344c' as const
const allowed = ['/drilldown', '/counterfactual', '/enhance-prompt', '/plan', '/expand-graph', '/edit', '/next-steps', '/fix-leaf', '/images', '/media/image', '/media/edit', '/logo-svg', '/chat', '/video'] as const
type Operation = typeof allowed[number]
export type OwnerSitePair = { ownerDigest: string; siteDigest: string; dojoDigest: string; neoDigest: string }
export type OwnerLedgerScope = OwnerSitePair & {
  manifestDigest: string; revisionDigest: string; sourcePin: string;
  axiomPin: typeof OWNER_LEDGER_AXIOM_PIN; workerDigest: string; verifierDigest: string
}
export type OwnerLedgerRequest = {
  scope: OwnerLedgerScope; requestId: string; operation: Operation;
  inputDigest: string; forkDigest: string | null
}
export type OwnerLedgerReceipt = {
  version: typeof OWNER_LEDGER_VERSION;
  requestDigest: string; instanceDigest: string; outputDigest: string;
  verifierEvidenceDigest: string; productionAuthorized: false; receiptDigest: string
}
export type OwnerLedgerClaim =
  | { state: 'claimed'; lease: string; instanceDigest: string; productionAuthorized: false }
  | { state: 'receipt-only'; receipt: OwnerLedgerReceipt; productionAuthorized: false }
  | { state: 'blocked'; reason: 'scope' | 'collision' | 'held' | 'unavailable'; productionAuthorized: false }
export type OwnerLedgerConfig = {
  statePath: string; pair: OwnerSitePair; explicitLocalQualification: true;
  /** Must be from the owner's local host, not a serialized request or worker. */
  readCurrentScope: () => OwnerLedgerScope | null;
  /** Independently check exact bytes for this request and return its evidence digest. */
  verifyOutput: (request: OwnerLedgerRequest, output: Uint8Array) => string | null
}
const h64 = (x: unknown): x is string => typeof x === 'string' && /^[a-f0-9]{64}$/.test(x)
const h40 = (x: unknown): x is string => typeof x === 'string' && /^[a-f0-9]{40}$/.test(x)
const exact = (x: unknown, ks: string[]): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).length === ks.length && ks.every(k => Object.hasOwn(x, k))
const pairKeys = ['ownerDigest', 'siteDigest', 'dojoDigest', 'neoDigest']
const scopeKeys = [...pairKeys, 'manifestDigest', 'revisionDigest', 'sourcePin', 'axiomPin', 'workerDigest', 'verifierDigest']
const requestKeys = ['scope', 'requestId', 'operation', 'inputDigest', 'forkDigest']
const json = (x: unknown): string => JSON.stringify(x, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v)
const hash = (bytes: string | Uint8Array): string => createHash('sha256').update(bytes).digest('hex')
const digest = (x: unknown): string => hash(json(x))
const pairOf = (s: OwnerLedgerScope): OwnerSitePair => ({
  ownerDigest: s.ownerDigest, siteDigest: s.siteDigest, dojoDigest: s.dojoDigest, neoDigest: s.neoDigest,
})
const validPair = (x: unknown): x is OwnerSitePair =>
  exact(x, pairKeys) && pairKeys.every(k => h64(x[k]))
const validScope = (x: unknown): x is OwnerLedgerScope =>
  exact(x, scopeKeys) && pairKeys.every(k => h64(x[k])) &&
  h64(x.manifestDigest) && h64(x.revisionDigest) && h40(x.sourcePin) &&
  x.axiomPin === OWNER_LEDGER_AXIOM_PIN && h64(x.workerDigest) && h64(x.verifierDigest)
const validRequest = (x: unknown): x is OwnerLedgerRequest =>
  exact(x, requestKeys) && validScope(x.scope) && h64(x.requestId) &&
  typeof x.operation === 'string' && allowed.some(op => op === x.operation) &&
  h64(x.inputDigest) && (x.forkDigest === null || h64(x.forkDigest))
const blocked = (reason: Extract<OwnerLedgerClaim, {state:'blocked'}>['reason']): OwnerLedgerClaim =>
  ({state:'blocked', reason, productionAuthorized:false})

type Row = {
  request_json: string; request_digest: string; lease_digest: string; instance_digest: string;
  state: 'running' | 'completed' | 'failed'; output_digest: string | null;
  verifier_evidence_digest: string | null; receipt_digest: string | null
}
const instanceFor = (requestDigest: string, leaseDigest: string) =>
  digest([OWNER_LEDGER_VERSION, 'instance', requestDigest, leaseDigest])
function receiptFor(row: Row): OwnerLedgerReceipt | null {
  if (row.state !== 'completed' || !h64(row.output_digest) || !h64(row.verifier_evidence_digest) || !h64(row.receipt_digest)) return null
  const basis = {
    version: OWNER_LEDGER_VERSION, requestDigest: row.request_digest, instanceDigest: row.instance_digest,
    outputDigest: row.output_digest, verifierEvidenceDigest: row.verifier_evidence_digest,
    productionAuthorized: false as const,
  }
  const receipt = {...basis, receiptDigest:digest(basis)}
  return receipt.receiptDigest === row.receipt_digest ? receipt : null
}
/** Owner-local private-directory requirement; not protection against a hostile process with this OS identity. */
function privateFile(path: string) {
  if (!isAbsolute(path) || normalize(path) !== path || realpathSync(dirname(path)) !== dirname(path)) throw new Error('Canonical trusted state path required')
  const parent = lstatSync(dirname(path))
  if (!parent.isDirectory() || parent.isSymbolicLink() || (parent.mode & 0o077) !== 0 ||
      (typeof process.getuid === 'function' && parent.uid !== process.getuid())) throw new Error('Private owner directory required')
  try { const fd = openSync(path, 'wx', 0o600); closeSync(fd) } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
  }
  const st = lstatSync(path)
  if (!st.isFile() || st.isSymbolicLink() || st.nlink !== 1 || (st.mode & 0o077) !== 0 ||
      (typeof process.getuid === 'function' && st.uid !== process.getuid())) throw new Error('Private owner state file required')
}

export class OwnerLocalDojoLedger {
  #db: DatabaseSync
  #pair: OwnerSitePair
  #readCurrentScope: OwnerLedgerConfig['readCurrentScope']
  #verifyOutput: OwnerLedgerConfig['verifyOutput']
  constructor(config: OwnerLedgerConfig) {
    if (!config || config.explicitLocalQualification !== true || process.env.NODE_ENV === 'production' || !validPair(config.pair) ||
        typeof config.readCurrentScope !== 'function' || typeof config.verifyOutput !== 'function') throw new Error('Offline qualification only')
    privateFile(config.statePath)
    this.#pair = Object.freeze({...config.pair})
    this.#readCurrentScope = config.readCurrentScope
    this.#verifyOutput = config.verifyOutput
    this.#db = new DatabaseSync(config.statePath)
    try {
      this.#db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF; PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL')
      this.#tx(() => {
        const v = this.#db.prepare('PRAGMA user_version').get()?.user_version
        if (v === 0) {
          if (this.#db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name NOT LIKE 'sqlite_%'").get()?.n !== 0) throw new Error('Unknown state schema')
          this.#db.exec(`CREATE TABLE ledger_meta (id INTEGER PRIMARY KEY CHECK (id=1), version TEXT NOT NULL, pair_json TEXT NOT NULL) STRICT;
            CREATE TABLE ledger_requests (
              request_id TEXT PRIMARY KEY, request_json TEXT NOT NULL, request_digest TEXT NOT NULL,
              lease_digest TEXT NOT NULL, instance_digest TEXT UNIQUE NOT NULL,
              state TEXT NOT NULL CHECK(state IN ('running','completed','failed')),
              output_digest TEXT, verifier_evidence_digest TEXT, receipt_digest TEXT,
              CHECK ((state='completed' AND output_digest IS NOT NULL AND verifier_evidence_digest IS NOT NULL AND receipt_digest IS NOT NULL)
                     OR (state IN ('running','failed') AND output_digest IS NULL AND verifier_evidence_digest IS NULL AND receipt_digest IS NULL))
            ) STRICT;
            PRAGMA user_version=1;`)
          this.#db.prepare('INSERT INTO ledger_meta VALUES (1,?,?)').run(OWNER_LEDGER_VERSION, json(this.#pair))
        } else if (v !== 1) throw new Error('Unknown state version')
        const meta = this.#db.prepare('SELECT version,pair_json FROM ledger_meta WHERE id=1').get()
        if (!meta || meta.version !== OWNER_LEDGER_VERSION || meta.pair_json !== json(this.#pair)) throw new Error('Owner/site/Dojo/Neo binding changed')
      })
    } catch (e) { this.#db.close(); throw e }
  }
  close() { this.#db.close() }
  #tx<T>(fn: () => T): T {
    this.#db.exec('BEGIN IMMEDIATE')
    try { const value = fn(); this.#db.exec('COMMIT'); return value }
    catch (e) { this.#db.exec('ROLLBACK'); throw e }
  }
  #current(req: unknown): req is OwnerLedgerRequest {
    if (!validRequest(req) || json(pairOf(req.scope)) !== json(this.#pair)) return false
    const current = this.#readCurrentScope()
    return validScope(current) && json(current) === json(req.scope)
  }
  #row(requestId: string) {
    return this.#db.prepare('SELECT * FROM ledger_requests WHERE request_id=?').get(requestId) as Row | undefined
  }
  #matches(row: Row, req: OwnerLedgerRequest) {
    return row.request_json === json(req) && row.request_digest === digest([OWNER_LEDGER_VERSION, req]) &&
      h64(row.lease_digest) && row.instance_digest === instanceFor(row.request_digest, row.lease_digest)
  }
  /** Reserve before any worker execution. No timeout/eviction/re-execution of an ambiguous operation. */
  claim(req: OwnerLedgerRequest): OwnerLedgerClaim {
    try { return this.#tx(() => {
      if (!this.#current(req)) return blocked('scope')
      const old = this.#row(req.requestId)
      if (old) {
        if (!this.#matches(old, req)) return blocked('collision')
        const receipt = receiptFor(old)
        return receipt ? {state:'receipt-only',receipt,productionAuthorized:false} : blocked('held')
      }
      const requestDigest = digest([OWNER_LEDGER_VERSION, req])
      const lease = randomBytes(32).toString('hex'), leaseDigest = hash(lease)
      const instanceDigest = instanceFor(requestDigest, leaseDigest)
      this.#db.prepare("INSERT INTO ledger_requests VALUES (?,?,?,?,?,'running',NULL,NULL,NULL)")
        .run(req.requestId,json(req),requestDigest,leaseDigest,instanceDigest)
      return {state:'claimed',lease,instanceDigest,productionAuthorized:false}
    }) } catch { return blocked('unavailable') }
  }
  #evaluate(req: OwnerLedgerRequest, bytes: Uint8Array): {outputDigest:string; evidenceDigest:string} | null {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0 || bytes.byteLength > 262144) return null
    // Defensive copy: caller and verifier cannot silently change the committed byte identity.
    const original = Uint8Array.from(bytes), outputDigest = hash(original)
    const evidenceDigest = this.#verifyOutput(JSON.parse(json(req)), original)
    return h64(evidenceDigest) && hash(original) === outputDigest ? {outputDigest,evidenceDigest} : null
  }
  /** Store only exact digests; the caller must maintain an independent owner-local copy of result bytes. */
  complete(req: OwnerLedgerRequest, lease: string, bytes: Uint8Array): OwnerLedgerReceipt | null {
    try { return this.#tx(() => {
      if (!this.#current(req) || !h64(lease)) return null
      const old = this.#row(req.requestId)
      if (!old || !this.#matches(old, req) || old.state !== 'running' || hash(lease) !== old.lease_digest) return null
      const verified = this.#evaluate(req, bytes)
      if (!verified || !this.#current(req)) return null
      const basis = {
        version: OWNER_LEDGER_VERSION, requestDigest: old.request_digest, instanceDigest: old.instance_digest,
        outputDigest: verified.outputDigest, verifierEvidenceDigest: verified.evidenceDigest, productionAuthorized:false as const
      }
      const receipt = {...basis, receiptDigest:digest(basis)}
      const changed = this.#db.prepare("UPDATE ledger_requests SET state='completed',output_digest=?,verifier_evidence_digest=?,receipt_digest=? WHERE request_id=? AND state='running'")
        .run(receipt.outputDigest,receipt.verifierEvidenceDigest,receipt.receiptDigest,req.requestId)
      if (changed.changes !== 1) throw new Error('Claim changed')
      return receipt
    }) } catch { return null }
  }
  /** A saved receipt is not a saved result. Verify the exact independently retained bytes again. */
  verifyReplay(req: OwnerLedgerRequest, receipt: OwnerLedgerReceipt, bytes: Uint8Array): boolean {
    try { return this.#tx(() => {
      if (!this.#current(req)) return false
      const old = this.#row(req.requestId)
      if (!old || !this.#matches(old, req)) return false
      const stored = receiptFor(old)
      if (!stored || json(receipt) !== json(stored)) return false
      const verified = this.#evaluate(req, bytes)
      return !!verified && this.#current(req) && verified.outputDigest === stored.outputDigest &&
        verified.evidenceDigest === stored.verifierEvidenceDigest
    }) } catch { return false }
  }
  /** An error remains held; caller may inspect but may not implicitly reclaim it. */
  markFailed(req: OwnerLedgerRequest, lease: string): boolean {
    try { return this.#tx(() => {
      if (!this.#current(req) || !h64(lease)) return false
      const old = this.#row(req.requestId)
      if (!old || !this.#matches(old, req) || old.state !== 'running' || old.lease_digest !== hash(lease)) return false
      return this.#db.prepare("UPDATE ledger_requests SET state='failed' WHERE request_id=? AND state='running'").run(req.requestId).changes === 1
    }) } catch { return false }
  }
}
