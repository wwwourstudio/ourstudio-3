// Bounded private Firebase history. Keep count limits aligned across preparation,
// transport validation, restoration and backup import. Byte limits remain unchanged.
export const PRIVATE_MAX_VERSIONS=100
export const PRIVATE_MAX_MESSAGES=100
export const PRIVATE_MAX_SNAPSHOTS=PRIVATE_MAX_VERSIONS+PRIVATE_MAX_MESSAGES
// Existing byte limits, shared between preparation and threshold policy.
export const PRIVATE_MAX_SNAPSHOT_BYTES=800_000
export const PRIVATE_MAX_MANIFEST_BYTES=120_000
export const PRIVATE_MAX_HISTORY_BYTES=8_000_000
