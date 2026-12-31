import type {User} from 'firebase/auth'
import {auth} from './firebase'
/** Ordinary sessions never load the protected graph runtime. The loaded graph
 * client still independently verifies the current owner claim and manifest. */
export async function checkOwnerAdminGraphAccess(user:User):Promise<boolean>{
 if(!user.emailVerified||auth.currentUser!==user)return false
 try{if((await user.getIdTokenResult()).claims.platformAdmin!==true||auth.currentUser!==user)return false;return await import('./firebaseOwnerAdminGraph').then(m=>m.checkOwnerAdminGraphAccess(user))}catch{return false}
}
