// Public site-only catalog contracts: normalized from the generic site-instantiation catalog. No protected IDs or instance data.
import type {SiteBlueprintSpec} from './blueprint-types'
export const siteBlueprintCatalog1:readonly SiteBlueprintSpec[] = [
 {
  "name": "New site initialization (Site blueprint)",
  "purpose": "New site initialization within the current site scope.",
  "inputs": [
   "Owner-approved creation intent and project kind"
  ],
  "outputs": [
   "Isolated site draft identity"
  ],
  "checks": [
   "Never clone another owner’s data or protected system source"
  ],
  "children": [
   {
    "name": "Identity allocation",
    "purpose": "Identity allocation within the current site scope.",
    "inputs": [
     "Approved project kind and owner scope"
    ],
    "outputs": [
     "Fresh stable site ID"
    ],
    "checks": [
     "Check owner UID and uniqueness"
    ],
    "children": [
     {
      "name": "Registry reservation",
      "purpose": "Registry reservation within the current site scope.",
      "inputs": [
       "Site ID and normalized display name"
      ],
      "outputs": [
       "Versioned registry entry candidate"
      ],
      "checks": [
       "Reject collision or protected system identity"
      ],
      "children": [
       {
        "name": "Contract baseline selection",
        "purpose": "Contract baseline selection within the current site scope.",
        "inputs": [
         "Project kind and qualified baseline profile"
        ],
        "outputs": [
         "Nine entry contract references"
        ],
        "checks": [
         "No optional commerce or media module installed by default"
        ],
        "children": [
         {
          "name": "Scoped draft bootstrap",
          "purpose": "Scoped draft bootstrap within the current site scope.",
          "inputs": [
           "Registry candidate and contract references"
          ],
          "outputs": [
           "Initial empty project graph and manifest"
          ],
          "checks": [
           "Every graph instance belongs to current site"
          ],
          "children": [
           {
            "name": "Commit isolated draft identity",
            "purpose": "Commit isolated draft identity within the current site scope.",
            "inputs": [
             "Expected registry revision and new site ID"
            ],
            "outputs": [
             "Owner-local registry receipt"
            ],
            "checks": [
             "No prior site mutation"
            ]
           },
           {
            "name": "Verify initial graph completeness",
            "purpose": "Verify initial graph completeness within the current site scope.",
            "inputs": [
             "Initial manifest and nine entry IDs"
            ],
            "outputs": [
             "Verified baseline or blockers"
            ],
            "checks": [
             "Planned capabilities do not become verified"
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
  "name": "Initial DNA configuration (Site blueprint)",
  "purpose": "Initial DNA configuration within the current site scope.",
  "inputs": [
   "Owner draft brief and site identity"
  ],
  "outputs": [
   "Versioned design guideline"
  ],
  "checks": [
   "No arbitrary asset or identity assumptions"
  ],
  "children": [
   {
    "name": "Brand evidence intake",
    "purpose": "Brand evidence intake within the current site scope.",
    "inputs": [
     "Provided existing logo, colors, fonts and tone"
    ],
    "outputs": [
     "Attributed inputs"
    ],
    "checks": [
     "Retain source provenance"
    ],
    "children": [
     {
      "name": "Design token proposal",
      "purpose": "Design token proposal within the current site scope.",
      "inputs": [
       "Brand evidence and experience constraints"
      ],
      "outputs": [
       "Candidate design token set"
      ],
      "checks": [
       "Use accessible semantic roles"
      ],
      "children": [
       {
        "name": "Visual token qualification",
        "purpose": "Visual token qualification within the current site scope.",
        "inputs": [
         "Palette and typography candidates"
        ],
        "outputs": [
         "Validated token profile"
        ],
        "checks": [
         "Confirm contrast, font availability and approved assets"
        ],
        "children": [
         {
          "name": "Application contract",
          "purpose": "Application contract within the current site scope.",
          "inputs": [
           "Qualified token profile and component slots"
          ],
          "outputs": [
           "Version-pinned defaults"
          ],
          "checks": [
           "No overwrite of individual site overrides"
          ],
          "children": [
           {
            "name": "Apply token default revision",
            "purpose": "Apply token default revision within the current site scope.",
            "inputs": [
             "Expected DNA revision and approved candidate"
            ],
            "outputs": [
             "New draft DNA revision"
            ],
            "checks": [
             "No live source mutation"
            ]
           },
           {
            "name": "Verify responsive sample",
            "purpose": "Verify responsive sample within the current site scope.",
            "inputs": [
             "Representative supported component and token profile"
            ],
            "outputs": [
             "Observed contrast and layout evidence"
            ],
            "checks": [
             "No assumed pass without render"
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
