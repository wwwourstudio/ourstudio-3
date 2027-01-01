import type {MatrixSeedRow} from './matrix-seed-types'
import {homeInterfacePart1} from './home-interface-v1-part-1'
import {homeInterfacePart2} from './home-interface-v1-part-2'
import {homeInterfacePart3} from './home-interface-v1-part-3'
import {homeInterfacePart4} from './home-interface-v1-part-4'
import {homeInterfacePart5} from './home-interface-v1-part-5'
import {homeInterfacePart6} from './home-interface-v1-part-6'
import {homeInterfacePart7} from './home-interface-v1-part-7'
import {homeInterfacePart8} from './home-interface-v1-part-8'
import {homeInterfacePart9} from './home-interface-v1-part-9'
import {homeInterfacePart10} from './home-interface-v1-part-10'
import {homeInterfacePart11} from './home-interface-v1-part-11'
import {homeInterfacePart12} from './home-interface-v1-part-12'
import {homeInterfacePart13} from './home-interface-v1-part-13'
import {homeInterfacePart14} from './home-interface-v1-part-14'
export const HOME_INTERFACE_ROOT='matrix-v5-home-v1'
const contracts=[...homeInterfacePart1,...homeInterfacePart2,...homeInterfacePart3,...homeInterfacePart4,...homeInterfacePart5,...homeInterfacePart6,...homeInterfacePart7,...homeInterfacePart8,...homeInterfacePart9,...homeInterfacePart10,...homeInterfacePart11,...homeInterfacePart12,...homeInterfacePart13,...homeInterfacePart14] as const
export const homeInterfaceRows:readonly MatrixSeedRow[]=contracts.map(r=>[r[0],r[1],r[2],r[3],r[4],r[5]])
const byId=new Map(contracts.map(r=>[r[0],r] as const))
export function homeInterfaceContract(id:string){const r=byId.get(id);return r?{purpose:r[6],inputs:[...r[7]],outputs:[...r[8]],checks:[...r[9]]}:undefined}
