// Public site-only catalog contracts: normalized from the generic site-instantiation catalog. No protected IDs or instance data.
import type {SiteBlueprintSpec} from './blueprint-types'
export const siteBlueprintCatalog4:readonly SiteBlueprintSpec[] = [
 {
  "name": "Site element edit transaction (Site blueprint)",
  "purpose": "Site element edit transaction within the current site scope.",
  "inputs": [
   "Actual rendered element identity and user edit intent"
  ],
  "outputs": [
   "Scoped draft change plan"
  ],
  "checks": [
   "One shared inspector and correct site adapter"
  ],
  "children": [
   {
    "name": "Selection and capability resolution",
    "purpose": "Selection and capability resolution within the current site scope.",
    "inputs": [
     "Selected element and current graphical parent"
    ],
    "outputs": [
     "Exact leaf and allowed fields"
    ],
    "checks": [
     "Reject stale/ambiguous selection"
    ],
    "children": [
     {
      "name": "Draft change recipe",
      "purpose": "Draft change recipe within the current site scope.",
      "inputs": [
       "Typed edit input and qualified local contract"
      ],
      "outputs": [
       "Preview-only candidate delta"
      ],
      "checks": [
       "No mutation outside selected instance"
      ],
      "children": [
       {
        "name": "Independent preview verification",
        "purpose": "Independent preview verification within the current site scope.",
        "inputs": [
         "Exact draft candidate and viewport"
        ],
        "outputs": [
         "Observed render evidence"
        ],
        "checks": [
         "No fake runtime success"
        ],
        "children": [
         {
          "name": "Version ledger admission",
          "purpose": "Version ledger admission within the current site scope.",
          "inputs": [
           "Verified delta and expected draft revision"
          ],
          "outputs": [
           "New draft change receipt"
          ],
          "checks": [
           "No publication on edit"
          ],
          "children": [
           {
            "name": "Commit eligible draft mutation",
            "purpose": "Commit eligible draft mutation within the current site scope.",
            "inputs": [
             "Verified patch and current revision"
            ],
            "outputs": [
             "Owner-local new draft revision"
            ],
            "checks": [
             "Reject conflicts"
            ]
           },
           {
            "name": "Preserve undo data",
            "purpose": "Preserve undo data within the current site scope.",
            "inputs": [
             "Prior and candidate scoped states"
            ],
            "outputs": [
             "Inverse/replay evidence"
            ],
            "checks": [
             "Never force rewrite shared or published history"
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
  "name": "Role-bound security gate (Site blueprint)",
  "purpose": "Role-bound security gate within the current site scope.",
  "inputs": [
   "Site graph revision and access policy"
  ],
  "outputs": [
   "Scoped security verification plan"
  ],
  "checks": [
   "No access to shared protected records"
  ],
  "children": [
   {
    "name": "Identity and resource binding",
    "purpose": "Identity and resource binding within the current site scope.",
    "inputs": [
     "Actor claims and canonical site/resource ID"
    ],
    "outputs": [
     "Authorization input"
    ],
    "checks": [
     "Reject unrelated actor/resource"
    ],
    "children": [
     {
      "name": "Capability and action check",
      "purpose": "Capability and action check within the current site scope.",
      "inputs": [
       "Role and requested operation"
      ],
      "outputs": [
       "Permit or default-deny decision"
      ],
      "checks": [
       "No client role assumption"
      ],
      "children": [
       {
        "name": "Negative fixture verification",
        "purpose": "Negative fixture verification within the current site scope.",
        "inputs": [
         "Isolated test fixture and policy revision"
        ],
        "outputs": [
         "Boundary evidence"
        ],
        "checks": [
         "No offensive testing against external hosts"
        ],
        "children": [
         {
          "name": "Security receipt rollup",
          "purpose": "Security receipt rollup within the current site scope.",
          "inputs": [
           "Required boundary checks and observed outcomes"
          ],
          "outputs": [
           "Site gate state"
          ],
          "checks": [
           "Unknown or failed remains blocked"
          ],
          "children": [
           {
            "name": "Verify authorized baseline access",
            "purpose": "Verify authorized baseline access within the current site scope.",
            "inputs": [
             "Same-owner test account and resource"
            ],
            "outputs": [
             "Allowed access evidence"
            ],
            "checks": [
             "Only minimum approved fields"
            ]
           },
           {
            "name": "Verify cross-tenant isolation",
            "purpose": "Verify cross-tenant isolation within the current site scope.",
            "inputs": [
             "Wrong-owner fixture and scoped action"
            ],
            "outputs": [
             "Denial evidence"
            ],
            "checks": [
             "No protected data returned"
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
