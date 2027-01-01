import express from 'express'
import type {AdminAuthority} from './admin-routes/adminAuthority.ts'
import {registerAdminBoundary} from './admin-routes/adminBoundary.ts'
import {registerSourceCiRoutes} from './admin-routes/sourceCiRoutes.ts'
import {registerNativeTeacherRoutes} from './admin-routes/nativeTeacherRoutes.ts'
import {registerDeviceRoutes} from './admin-routes/deviceRoutes.ts'
import {registerProtectedSourceReadRoutes} from './admin-routes/protectedSourceReadRoutes.ts'
import {registerSourceRepairJobRoutes} from './admin-routes/sourceRepairJobRoutes.ts'
import {registerSourceLeafRoutes,registerSourceProposalRoute} from './admin-routes/sourceLeafRoutes.ts'
import {registerSourcePromotionRoutes} from './admin-routes/sourcePromotionRoutes.ts'
import {registerWorkQueueRoutes} from './admin-routes/workQueueRoutes.ts'
import {registerEvidenceRoutes} from './admin-routes/evidenceRoutes.ts'
export type {AdminAuthority} from './admin-routes/adminAuthority.ts'

/** Keep one authorization boundary and exact route registration order.
 * No route family is mounted independently of this deny-by-default router. */
export function createAdminRouter(authority?:AdminAuthority){
 const router=express.Router()
 registerAdminBoundary(router,authority)
 registerSourceCiRoutes(router,authority)
 registerNativeTeacherRoutes(router,authority)
 registerDeviceRoutes(router,authority)
 registerProtectedSourceReadRoutes(router,authority)
 registerSourceRepairJobRoutes(router,authority)
 registerSourceLeafRoutes(router,authority)
 registerSourcePromotionRoutes(router,authority)
 registerSourceProposalRoute(router,authority)
 registerWorkQueueRoutes(router,authority)
 registerEvidenceRoutes(router,authority)
 router.use((_req,res)=>res.status(404).json({error:'Not available.'}))
 return router
}
