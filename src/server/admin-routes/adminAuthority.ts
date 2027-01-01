import type {OwnerCiPort} from '../githubOwnerCi.ts'
import type {createNativeNeoLeaf} from '../nativeNeoLeaf.ts'
import type {AdminWorkQueue,QueueView} from '../adminWorkQueue.ts'
import type {EngineeringReader} from '../engineeringInventory.ts'
import type {SourceDeviceAuthority} from '../nativeSourceDevice.ts'
import type {SourcePromotionPort} from '../sourcePromotion.ts'
import type {AnyProtectedSourcePort} from '../protectedGitSource.ts'
/** Installed only by a separately qualified identity verifier. Never infer super-admin from email or browser state. */
export type AdminAuthority={
 mode:'fixture'|'runtime'
 dedicatedAdminUid:string
 authenticate(token:string):Promise<{uid:string;verified:boolean;platformAdmin:boolean}|null>
 readPlatformEvidence():Promise<unknown>
 engineeringSnapshot?:EngineeringReader
 ownerCi?:OwnerCiPort
 /** Explicit operator-installed local native leaf; never configured in hosted authority. */
 nativeNeo?:{leaf:ReturnType<typeof createNativeNeoLeaf>;revision:string}
 /** A real provider validates an enrolled, unexpired device session bound to this exact user.
  * Never infer this from a browser flag, email, Firebase sign-in alone, or claimed device ID. */
 protectedSource?:{port:AnyProtectedSourcePort;device?:SourceDeviceAuthority;promotion?:SourcePromotionPort;automaticImportRepair?:true;verifyDeviceSession(token:string,uid:string):Promise<{uid:string;verified:true;enrolled:true;expiresAt:number}|null>}
 workQueue?:AdminWorkQueue|{read():Promise<QueueView>;add(task:string):Promise<QueueView>}
}
