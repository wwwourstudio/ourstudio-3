// Public site-only catalog contracts: normalized from the generic site-instantiation catalog. No protected IDs or instance data.
import type {SiteBlueprintSpec} from './blueprint-types'
export const siteBlueprintCatalog2:readonly SiteBlueprintSpec[] = [
 {
  "name": "Public route lifecycle (Site blueprint)",
  "purpose": "Public route lifecycle within the current site scope.",
  "inputs": [
   "Owner-approved page intent and draft route manifest"
  ],
  "outputs": [
   "Validated public page plan"
  ],
  "checks": [
   "Only explicitly public content"
  ],
  "children": [
   {
    "name": "Route contract",
    "purpose": "Route contract within the current site scope.",
    "inputs": [
     "Slug, route type and intended access policy"
    ],
    "outputs": [
     "Canonical route candidate"
    ],
    "checks": [
     "No reserved/ambiguous paths"
    ],
    "children": [
     {
      "name": "Navigation registration",
      "purpose": "Navigation registration within the current site scope.",
      "inputs": [
       "Approved canonical route and label"
      ],
      "outputs": [
       "Navigation entry and page relation"
      ],
      "checks": [
       "Stable page ID and unique slug"
      ],
      "children": [
       {
        "name": "Component composition",
        "purpose": "Component composition within the current site scope.",
        "inputs": [
         "Page purpose and qualified component references"
        ],
        "outputs": [
         "Page instance graph"
        ],
        "checks": [
         "No optional feature installed automatically"
        ],
        "children": [
         {
          "name": "Public rendering qualification",
          "purpose": "Public rendering qualification within the current site scope.",
          "inputs": [
           "Approved page draft and permitted content projection"
          ],
          "outputs": [
           "Preview artifact and validation scope"
          ],
          "checks": [
           "No access to private records"
          ],
          "children": [
           {
            "name": "Resolve page in preview",
            "purpose": "Resolve page in preview within the current site scope.",
            "inputs": [
             "Pinned draft revision and route"
            ],
            "outputs": [
             "Observed route render evidence"
            ],
            "checks": [
             "Correct page, expected 404 and no unauthorized content"
            ]
           },
           {
            "name": "Validate navigation and SEO",
            "purpose": "Validate navigation and SEO within the current site scope.",
            "inputs": [
             "Public route table and metadata"
            ],
            "outputs": [
             "Link and metadata receipt"
            ],
            "checks": [
             "No private route in navigation/sitemap"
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
 },
 {
  "name": "Private route admission (Site blueprint)",
  "purpose": "Private route admission within the current site scope.",
  "inputs": [
   "Authenticated route request and site role policy"
  ],
  "outputs": [
   "Role-scoped private page plan"
  ],
  "checks": [
   "Public visitor cannot read private route"
  ],
  "children": [
   {
    "name": "Route classification",
    "purpose": "Route classification within the current site scope.",
    "inputs": [
     "Requested route type and role contract"
    ],
    "outputs": [
     "Private route declaration"
    ],
    "checks": [
     "Default deny; owner and user permissions distinct"
    ],
    "children": [
     {
      "name": "Session enforcement",
      "purpose": "Session enforcement within the current site scope.",
      "inputs": [
       "Authenticated claims and current site role"
      ],
      "outputs": [
       "Verified route access decision"
      ],
      "checks": [
       "Reject stale or revoked session"
      ],
      "children": [
       {
        "name": "Protected view composition",
        "purpose": "Protected view composition within the current site scope.",
        "inputs": [
         "Permitted dashboard/account route and local capabilities"
        ],
        "outputs": [
         "Role-gated view graph"
        ],
        "checks": [
         "No protected system Matrix or unrelated tenant data"
        ],
        "children": [
         {
          "name": "Private response projection",
          "purpose": "Private response projection within the current site scope.",
          "inputs": [
           "Authorized record query and field allowlist"
          ],
          "outputs": [
           "Scoped view data"
          ],
          "checks": [
           "No unauthorized business record exposure"
          ],
          "children": [
           {
            "name": "Test owner dashboard access",
            "purpose": "Test owner dashboard access within the current site scope.",
            "inputs": [
             "Verified owner fixture and private route"
            ],
            "outputs": [
             "Authorized dashboard evidence"
            ],
            "checks": [
             "Only current site owner modules"
            ]
           },
           {
            "name": "Test unauthorized route denial",
            "purpose": "Test unauthorized route denial within the current site scope.",
            "inputs": [
             "Unauthenticated/wrong-role fixture"
            ],
            "outputs": [
             "Denial receipt"
            ],
            "checks": [
             "No page/data rendered for unauthorized user"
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
