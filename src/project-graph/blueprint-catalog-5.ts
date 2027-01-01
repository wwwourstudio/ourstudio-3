// Public site-only catalog contracts: normalized from the generic site-instantiation catalog. No protected IDs or instance data.
import type {SiteBlueprintSpec} from './blueprint-types'
export const siteBlueprintCatalog5:readonly SiteBlueprintSpec[] = [
 {
  "name": "Owner publication admission (Site blueprint)",
  "purpose": "Owner publication admission within the current site scope.",
  "inputs": [
   "Exact draft candidate and explicit publish approval"
  ],
  "outputs": [
   "Scoped release plan"
  ],
  "checks": [
   "Draft stays private until gates pass"
  ],
  "children": [
   {
    "name": "Freeze version evidence",
    "purpose": "Freeze version evidence within the current site scope.",
    "inputs": [
     "Source/graph/draft digests and candidate"
    ],
    "outputs": [
     "Immutable release manifest"
    ],
    "checks": [
     "Reject revision mismatch"
    ],
    "children": [
     {
      "name": "Compile and benchmark dependency gate",
      "purpose": "Compile and benchmark dependency gate within the current site scope.",
      "inputs": [
       "Pinned manifest and required verification contracts"
      ],
      "outputs": [
       "Verified candidate or failure path"
      ],
      "checks": [
       "No bypass or fake pass"
      ],
      "children": [
       {
        "name": "Authorize destination and exact main",
        "purpose": "Authorize destination and exact main within the current site scope.",
        "inputs": [
         "Owner repository/host grant and current head"
        ],
        "outputs": [
         "Scoped release authorization"
        ],
        "checks": [
         "No force push or unapproved target"
        ],
        "children": [
         {
          "name": "Execute and verify release",
          "purpose": "Execute and verify release within the current site scope.",
          "inputs": [
           "Authorized exact candidate and actual deployment result"
          ],
          "outputs": [
           "Live verification receipt"
          ],
          "checks": [
           "No published status without evidence"
          ],
          "children": [
           {
            "name": "Check exact commit and CI",
            "purpose": "Check exact commit and CI within the current site scope.",
            "inputs": [
             "Expected main and actual commit/check result"
            ],
            "outputs": [
             "Qualified main evidence"
            ],
            "checks": [
             "Mismatch blocks progress"
            ]
           },
           {
            "name": "Read approved live artifact",
            "purpose": "Read approved live artifact within the current site scope.",
            "inputs": [
             "Expected manifest and authorized HTTPS route"
            ],
            "outputs": [
             "Live readback evidence"
            ],
            "checks": [
             "Verify exact artifact and route behavior"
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
  "name": "Site-local login workflow (Site blueprint)",
  "purpose": "Site-local login workflow within the current site scope.",
  "inputs": [
   "Current site identity and selected allowed login method"
  ],
  "outputs": [
   "Site-scoped authenticated session"
  ],
  "checks": [
   "No platform-owner account or token fallback"
  ],
  "children": [
   {
    "name": "Provider configuration resolution",
    "purpose": "Provider configuration resolution within the current site scope.",
    "inputs": [
     "Owner-approved site authentication binding"
    ],
    "outputs": [
     "Site-specific login provider contract"
    ],
    "checks": [
     "Unconfigured provider shown explicitly, no silent provisioning"
    ],
    "children": [
     {
      "name": "Authenticate request",
      "purpose": "Authenticate request within the current site scope.",
      "inputs": [
       "User-triggered provider login and callback state"
      ],
      "outputs": [
       "Verified user identity"
      ],
      "checks": [
       "Validate state, nonce and provider audience"
      ],
      "children": [
       {
        "name": "Apply site role policy",
        "purpose": "Apply site role policy within the current site scope.",
        "inputs": [
         "Verified user and site membership/role"
        ],
        "outputs": [
         "Scoped session access decision"
        ],
        "checks": [
         "No role inherited from platform owner"
        ],
        "children": [
         {
          "name": "Session lifecycle verification",
          "purpose": "Session lifecycle verification within the current site scope.",
          "inputs": [
           "Session issuer, expiration and current site grant"
          ],
          "outputs": [
           "Authenticated or denied route state"
          ],
          "checks": [
           "Revoke expired and wrong-site session"
          ],
          "children": [
           {
            "name": "Verify allowed sign-in fixture",
            "purpose": "Verify allowed sign-in fixture within the current site scope.",
            "inputs": [
             "Site auth configuration and authorized isolated user"
            ],
            "outputs": [
             "Login behavior receipt"
            ],
            "checks": [
             "No production credential or new account creation"
            ]
           },
           {
            "name": "Verify denied login fixture",
            "purpose": "Verify denied login fixture within the current site scope.",
            "inputs": [
             "Wrong-project or invalid session fixture"
            ],
            "outputs": [
             "Denied session evidence"
            ],
            "checks": [
             "No private site data exposed"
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
