/** Compile-time separate foreground build; never treated as cloud account authority. */
export const OWNER_LOCAL_ONLY=import.meta.env?.MODE==='owner-local'
