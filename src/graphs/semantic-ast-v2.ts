import type {MatrixSeedRow} from './matrix-seed-types'
import {semanticTargetV2Part1} from './semantic-target-v2-part-1'
import {semanticTargetV2Part2} from './semantic-target-v2-part-2'
import {typedAstV2Part1} from './typed-ast-v2-part-1'
import {typedAstV2Part2} from './typed-ast-v2-part-2'
export const SEMANTIC_TARGET_V2_ROOT='matrix-v5-semantic-target-v2'
export const TYPED_AST_V2_ROOT='matrix-v5-typed-ast-v2'
export const semanticTargetV2Contracts=[...semanticTargetV2Part1,...semanticTargetV2Part2] as const
export const typedAstV2Contracts=[...typedAstV2Part1,...typedAstV2Part2] as const
const contracts=[...semanticTargetV2Contracts,...typedAstV2Contracts] as const
export const semanticAstV2Rows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
export const semanticAstV2ParentAppend:Readonly<Record<string,readonly string[]>>={'matrix-v5-10000':[SEMANTIC_TARGET_V2_ROOT,TYPED_AST_V2_ROOT]}
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function semanticAstV2Contract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
