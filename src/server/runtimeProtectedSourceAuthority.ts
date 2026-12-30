import type {Auth} from 'firebase-admin/auth'
import type {SourceDeviceAuthority} from './nativeSourceDevice.ts'
import type {SourcePromotionPort} from './sourcePromotion.ts'
import type {AdminAuthority} from './adminRoutes.ts'
import {createProtectedGitSource,type ProtectedSourcePort} from './protectedGitSource.ts'
/** Existing, operator-approved Firebase Auth plus an independently qualified device
 * verifier. This adapter neither initializes credentials nor grants claims/sessions. */
export function createRuntimeProtectedSourceAuthority(config:{
 firebaseProjectId:string;dedicatedAdminUid:string;auth:Pick<Auth,'verifyIdToken'>;
 verifyDeviceSession:NonNullable<AdminAuthority['protectedSource']>['verifyDeviceSession'];device?:SourceDeviceAuthority;
 readPlatformEvidence:AdminAuthority['readPlatformEvidence'];promotion?:(port:ProtectedSourcePort)=>SourcePromotionPort;automaticImportRepair?:true;checkout:string;revision:string;proposalDirectory:string;
}):Omit<AdminAuthority,'protectedSource'> & {protectedSource:{port:ProtectedSourcePort;device?:SourceDeviceAuthority;promotion?:SourcePromotionPort;automaticImportRepair?:true;verifyDeviceSession:NonNullable<AdminAuthority['protectedSource']>['verifyDeviceSession']}}{
 if(!/^[a-z0-9][a-z0-9-]{4,62}$/.test(config.firebaseProjectId)||!config.dedicatedAdminUid||config.dedicatedAdminUid.length>128||process.env.FIREBASE_AUTH_EMULATOR_HOST||process.env.FIREBASE_EMULATOR_HUB)throw Error('A dedicated real Firebase authority is required.')
 const port=createProtectedGitSource({checkout:config.checkout,revision:config.revision,proposalDirectory:config.proposalDirectory,mode:'runtime'})
 // Fail startup if pinned source is not valid; never degrade to a fixture.
 port.project()
 return {mode:'runtime',dedicatedAdminUid:config.dedicatedAdminUid,readPlatformEvidence:config.readPlatformEvidence,protectedSource:{port,device:config.device,promotion:config.promotion?.(port),...(config.automaticImportRepair===true&&config.promotion?{automaticImportRepair:true as const}:{}),verifyDeviceSession:config.verifyDeviceSession},async authenticate(token){
  try{const identity=await config.auth.verifyIdToken(token,true);if(identity.aud!==config.firebaseProjectId||identity.iss!=='https://securetoken.google.com/'+config.firebaseProjectId||identity.email_verified!==true||identity.uid!==config.dedicatedAdminUid||identity.platformAdmin!==true)return null;return {uid:identity.uid,verified:true,platformAdmin:true}}catch{return null}
 }}
}
