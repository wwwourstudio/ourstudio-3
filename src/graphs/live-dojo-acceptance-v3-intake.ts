import {branch as b,leaf as l,flow as f,rows} from './live-dojo-acceptance-v3-types'
const request=f([
 ['request-origin','Actual ordinary instruction intake','Capture the real user request, not a canned prompt.',['Original user message event'],['OriginalInstructionPin'],['Dojo receives actual ordinary language']],
 ['request-origin-auth','Authenticated request context','Bind selected project and requester.',['User message origin','Current session'],['RequestScope'],['No other project or owner']],
 ['request-origin-integrity','Preserve original instruction','Separate immutable raw instruction from working normalized interpretation.',['Raw message','MessageId'],['InstructionSnapshot'],['No assistant rewriting original evidence']],
 ['request-origin-routing','Classify request without hidden substitutions','Determine ordinary conversation, source change, clarification or unsupported.',['InstructionSnapshot','Allowed intent schema'],['RequestIntentClass'],['No keyword fixture as proof of autonomy']],
 ['request-origin-checks','Atomic intake evidence checks','Bind request, actual UI and owner scope.',['Observed chat event'],['RequestAdmissionReceipt'],['No fabricated sender or hidden operator']],
],[
 l('request-capture-raw','Capture raw ordinary request','Record original user text in owner-scoped encrypted history and digest.',['UserMessageEvent'],['RawRequestDigest'],['Exact raw text; no substitution'],['matrix-v5-dojo-autonomous-v2-01-01-01-01-01-01-01']),
 l('request-origin-kind','Verify message origin','Distinguish actual owner/user instruction from agent output or test injection.',['Message Sender/Origin'],['OriginVerdict'],['No external instruction masquerade'],['matrix-v5-dojo-autonomous-v2-01-01-01-01-01-01-02']),
 l('request-project-owner','Verify current project owner','Match authorized owner and chosen project.',['Verified session','Project ID'],['OwnerScopeReceipt'],['Exact scope; cross-owner blocked'],['matrix-v5-dojo-autonomous-v2-01-02-01-01-01-01-01']),
 l('request-normalized','Normalize working intent','Derive separate normalized representation retaining raw digest.',['RawRequestDigest','Raw text'],['WorkingIntent'],['Original not mutated'],['matrix-v5-dojo-autonomous-v2-01-01-01-01-01-01-03']),
 l('request-conversation-class','Classify conversation vs work','Check whether actual request needs source work or conversation only.',['WorkingIntent'],['IntentKindVerdict'],['Greetings/questions do not create tasks automatically']),
])
const benchmark=f([
 ['unseen-protocol','Known versus unseen benchmark separation','Qualify genuine unseen ordinary requests, not memorized golden fixtures.',['Registered benchmark corpus','Candidate operation catalog'],['AcceptanceProtocolPin'],['Known tests and withheld tests separate']],
 ['unseen-protocol-corpus','Freeze benchmark corpus','Preserve known and unseen partitions with access controls.',['Versioned corpus manifests'],['BenchmarkPartitionPin'],['No training/review leakage']],
 ['unseen-protocol-selection','Select withheld ordinary request','Draw independent case not exposed to planner or human author.',['Independent withheld case pool'],['SelectedCasePin'],['No case-specific hard-coded routing']],
 ['unseen-protocol-preconditions','Freeze expected outcome and budget','Define independent expected functionality, negative outcomes and permitted actions.',['SelectedCase','Independent evaluator'],['AcceptanceOraclePin'],['No answer provided to Dojo']],
 ['unseen-protocol-atoms','Atomic benchmark integrity','Verify request provenance and evaluate separation.',['BenchmarkMetadata'],['BenchmarkIntegrityReceipt'],['One observed run, not generalized reliability']],
],[
 l('unseen-corpus-hash','Hash frozen test partitions','Hash known and withheld manifest identity.',['KnownManifest','WithheldManifest'],['PartitionDigest'],['No overlap by actual case ID']),
 l('unseen-case-choose','Select withheld case independently','Choose one withheld ordinary request with audit seed.',['WithheldManifest','SelectionSeed'],['SelectedCaseDigest'],['Case unavailable to planner author']),
 l('unseen-case-dedup','Check known-case overlap','Compare selected request/semantic target to known fixtures.',['SelectedCase','KnownFixtureIndex'],['NoveltyVerdict'],['No exact or near duplicate mislabeled unseen']),
 l('unseen-oracle-pin','Pin independent expected outcome','Hash evaluator criteria before running planner.',['AcceptanceCriteria'],['OracleDigest'],['No post hoc threshold adjustment']),
 l('unseen-separation','Record evaluation class','Record whether observed execution is known, unseen or manual-assisted.',['RunProvenance','CasePartition'],['BenchmarkClassReceipt'],['Manual/known not counted unseen']),
])
export const liveDojoIntake=rows(b('intake','Ordinary request and unseen evaluation','Bind actual original instructions, owner scope and independently withheld acceptance cases.',['User request','Current authorized project','Frozen benchmark policy'],['Request and evaluation pins'],['No hidden prompt injection, fixture masquerade or manual code'],[request,benchmark]))
