/** Shared one-module creation scope; no broadened file authority. */
export const newModulePath=(v:unknown):v is string=>typeof v==='string'&&/^src\/components\/[A-Z][A-Za-z0-9]{0,63}\.ts$/.test(v)&&!/(?:secret|credential|private|token|auth|security|password|key)/i.test(v.slice(15))
