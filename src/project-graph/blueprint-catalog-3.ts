// Public site-only catalog contracts: normalized from the generic site-instantiation catalog. No protected IDs or instance data.
import type {SiteBlueprintSpec} from './blueprint-types'
export const siteBlueprintCatalog3:readonly SiteBlueprintSpec[] = [
 {
  "name": "Essential tool reference resolution (Site blueprint)",
  "purpose": "Essential tool reference resolution within the current site scope.",
  "inputs": [
   "Current site identity and required base tools"
  ],
  "outputs": [
   "Authorized qualified reference set"
  ],
  "checks": [
   "Do not copy protected code or optional features"
  ],
  "children": [
   {
    "name": "Request shared contract",
    "purpose": "Request shared contract within the current site scope.",
    "inputs": [
     "Site actor and requested dashboard/login/domain tool ID"
    ],
    "outputs": [
     "Scoped Matrix capability request"
    ],
    "checks": [
     "Owner and capability scope verified"
    ],
    "children": [
     {
      "name": "Resolve approved version",
      "purpose": "Resolve approved version within the current site scope.",
      "inputs": [
       "Authorized contract catalog response"
      ],
      "outputs": [
       "Pinned qualified version reference"
      ],
      "checks": [
       "No fallback to unknown or unqualified version"
      ],
      "children": [
       {
        "name": "Bind site permissions and parameters",
        "purpose": "Bind site permissions and parameters within the current site scope.",
        "inputs": [
         "Qualified version and site role/schema"
        ],
        "outputs": [
         "Site-local tool instance contract"
        ],
        "checks": [
         "No private Matrix record access"
        ],
        "children": [
         {
          "name": "Verify tool availability",
          "purpose": "Verify tool availability within the current site scope.",
          "inputs": [
           "Site binding and actual runtime evidence"
          ],
          "outputs": [
           "Availability status and workflow receipt"
          ],
          "checks": [
           "Planned reference not executable by default"
          ],
          "children": [
           {
            "name": "Expose only eligible tool",
            "purpose": "Expose only eligible tool within the current site scope.",
            "inputs": [
             "Qualified binding and user role"
            ],
            "outputs": [
             "Visible shared control or disabled reason"
            ],
            "checks": [
             "No automatic provider action"
            ]
           },
           {
            "name": "Validate reference provenance",
            "purpose": "Validate reference provenance within the current site scope.",
            "inputs": [
             "Version reference and authorization receipt"
            ],
            "outputs": [
             "Reference verification result"
            ],
            "checks": [
             "No copied or floating shared definition"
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
  "name": "Minimum site data contract (Site blueprint)",
  "purpose": "Minimum site data contract within the current site scope.",
  "inputs": [
   "Site identity and core entity requirements"
  ],
  "outputs": [
   "Site-local schema candidate"
  ],
  "checks": [
   "No optional business table preinstalled"
  ],
  "children": [
   {
    "name": "Entity classification",
    "purpose": "Entity classification within the current site scope.",
    "inputs": [
     "Content, assets, account and owner-private types"
    ],
    "outputs": [
     "Typed entity definitions"
    ],
    "checks": [
     "Separate public projection and private records"
    ],
    "children": [
     {
      "name": "Field and identifier constraints",
      "purpose": "Field and identifier constraints within the current site scope.",
      "inputs": [
       "Entity type and required fields"
      ],
      "outputs": [
       "Schema and identity constraints"
      ],
      "checks": [
       "No unbounded or secret fields"
      ],
      "children": [
       {
        "name": "Access policy binding",
        "purpose": "Access policy binding within the current site scope.",
        "inputs": [
         "Entity schema and site roles"
        ],
        "outputs": [
         "Per-resource read/write contract"
        ],
        "checks": [
         "No cross-tenant reads or writes"
        ],
        "children": [
         {
          "name": "Isolated data qualification",
          "purpose": "Isolated data qualification within the current site scope.",
          "inputs": [
           "Schema and authorized fixture records"
          ],
          "outputs": [
           "Data validation evidence"
          ],
          "checks": [
           "No live database changes"
          ],
          "children": [
           {
            "name": "Verify schema acceptance",
            "purpose": "Verify schema acceptance within the current site scope.",
            "inputs": [
             "Required and invalid field fixture cases"
            ],
            "outputs": [
             "Typed validation results"
            ],
            "checks": [
             "Reject missing or invalid fields"
            ]
           },
           {
            "name": "Verify owner isolation",
            "purpose": "Verify owner isolation within the current site scope.",
            "inputs": [
             "Same and foreign owner records in fixture"
            ],
            "outputs": [
             "Authorization evidence"
            ],
            "checks": [
             "No foreign record read or mutation"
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
