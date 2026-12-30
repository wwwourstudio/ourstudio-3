import type {User} from 'firebase/auth'
import {auth,db,firebaseTarget} from './firebase'
import {createDirectOwnerAdminGraphClient} from './directOwnerAdminGraphClient'
const client=createDirectOwnerAdminGraphClient(db,(user:User)=>auth.currentUser===user&&firebaseTarget.mode==='staging')
export const {checkOwnerAdminGraphAccess,readOwnerAdminGraph,addOwnerAdminTask}=client
