// Public site-only catalog contracts: normalized from the generic site-instantiation catalog. No protected IDs or instance data.
import type {SiteBlueprintSpec} from './blueprint-types'
export const siteBlueprintCatalog6:readonly SiteBlueprintSpec[] = [
 {
  "name": "Permanent site owner dashboard (Site blueprint)",
  "purpose": "Permanent site owner dashboard within the current site scope.",
  "inputs": [
   "Current site identity and authenticated owner session"
  ],
  "outputs": [
   "Site-local owner dashboard"
  ],
  "checks": [
   "No Super Admin Matrix exposure"
  ],
  "children": [
   {
    "name": "Dashboard route admission",
    "purpose": "Dashboard route admission within the current site scope.",
    "inputs": [
     "Verified owner and own site role"
    ],
    "outputs": [
     "Authorized dashboard context"
    ],
    "checks": [
     "Deny foreign-site and ordinary visitor access"
    ],
    "children": [
     {
      "name": "Resolve base dashboard modules",
      "purpose": "Resolve base dashboard modules within the current site scope.",
      "inputs": [
       "Qualified site contract references"
      ],
      "outputs": [
       "Account, settings, content, connection and health controls"
      ],
      "checks": [
       "Do not install store/blog/booking by default"
      ],
      "children": [
       {
        "name": "Bind site-specific operational data",
        "purpose": "Bind site-specific operational data within the current site scope.",
        "inputs": [
         "Current site data adapter and approved role"
        ],
        "outputs": [
         "Scoped settings/health/release view"
        ],
        "checks": [
         "No platform owner or another site records"
        ],
        "children": [
         {
          "name": "Dashboard verification",
          "purpose": "Dashboard verification within the current site scope.",
          "inputs": [
           "Actual site-local module bindings and route checks"
          ],
          "outputs": [
           "Owner dashboard evidence"
          ],
          "checks": [
           "Unconfigured tools remain visibly disconnected"
          ],
          "children": [
           {
            "name": "Verify essential controls present",
            "purpose": "Verify essential controls present within the current site scope.",
            "inputs": [
             "Base module manifest and current owner role"
            ],
            "outputs": [
             "Required dashboard control list"
            ],
            "checks": [
             "One editor/dashboard per site"
            ]
           },
           {
            "name": "Verify visitor denied",
            "purpose": "Verify visitor denied within the current site scope.",
            "inputs": [
             "Unauthenticated and wrong-site owner fixtures"
            ],
            "outputs": [
             "Denial evidence"
            ],
            "checks": [
             "No administration output"
            ]
           }
          ]
         }
        ]
       }
      ]
     }
    ]
   }
  ]
 }
]
