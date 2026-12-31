// Bounded private Firebase history. Keep count limits aligned across preparation,
// transport validation, restoration and backup import. Byte limits remain unchanged.
export const PRIVATE_MAX_VERSIONS=100
export const PRIVATE_MAX_MESSAGES=100
export const PRIVATE_MAX_SNAPSHOTS=PRIVATE_MAX_VERSIONS+PRIVATE_MAX_MESSAGES
