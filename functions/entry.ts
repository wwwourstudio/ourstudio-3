import {onRequest} from 'firebase-functions/v2/https'
import {privateAdminHttp} from '../src/server/privateAdminHttp.ts'
let app:ReturnType<typeof privateAdminHttp>|null=null
/** Firebase Hosting forwards the original same-origin path. Public invocation
 * is transport only; every request is authorized inside the private router. */
export const ourstudioPrivateAdmin=onRequest({region:'us-central1',invoker:'public',cors:false,timeoutSeconds:30,memory:'512MiB',minInstances:0,maxInstances:2},(req,res)=>{try{app??=privateAdminHttp();return app(req,res)}catch{res.set('Cache-Control','no-store');res.status(503).json({error:'Private administration unavailable.'})}})
