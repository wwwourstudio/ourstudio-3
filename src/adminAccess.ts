import {adminFetch} from './adminLocalBridge'
/** Narrow session check. The ordinary account menu does not load owner editor UI. */
export async function checkAdminAccess(getToken:()=>Promise<string>,signal?:AbortSignal){try{const value=await getToken();const res=await adminFetch('/api/admin/session',{method:'GET',headers:{Authorization:'Bearer '+value},cache:'no-store',signal});return res.ok&&(await res.json()).authorized===true}catch{return false}}
