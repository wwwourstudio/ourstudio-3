/** Canonical graph row format; stable IDs and references are data, not implementation proof. */
export type MatrixSeedRow = readonly [id:string,label:string,scope:string,children:readonly string[],reference:string|null,requires:readonly string[]]
