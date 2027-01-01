import {branch as b,leaf as l,flow as f,rows} from './live-dojo-acceptance-v3-types'
const target=f([
 ['plan-target','Autonomous semantic target discovery','Dojo resolves real target from ordinary goal and project source.',['WorkingIntent','Exact current source inventory'],['UniqueSemanticTarget or blocker'],['No human supplies hidden source path/range']],
 ['plan-target-inventory','Pin accessible source inventory','Read owner-scoped source graph and current revision/tree.',['SourceGraphRevision','Approved read authority'],['SourceInventoryPin'],['No unauthorized private source']],
 ['plan-target-semantic','Find matching semantic element or operation','Search current graph through typed selector/role/action evidence.',['WorkingIntent','SourceInventory'],['CandidateTargetSet'],['No arbitrary string substitution']],
 ['plan-target-uniqueness','Verify exact target uniqueness','Resolve actual source AST/range or explicit ambiguity.',['CandidateTargetSet','Native source evidence'],['UniqueTargetProof'],['Multiple targets require clarification']],
 ['plan-target-atoms','Atomic target admission','Verify exact owner/source/selector/leaf before planning.',['SemanticTargetProof'],['TypedTargetReceipt'],['No inferred arbitrary leaf']],
],[
 l('plan-source-pin','Pin current revision and tree','Read exact current canonical source revision/tree.',['RepoScope','SourceSnapshot'],['SourceTreePin'],['No stale source'],['matrix-v5-candidate-verification-v2-scope-tree']),
 l('plan-inventory-page','Read exact inventory page','Verify bounded source inventory page receipt.',['InventoryIndexDigest','PageId'],['InventoryPageReceipt'],['Current revision/tree and page bounds'],['matrix-v5-lazy-source-inventory-v2-01-01-01-01-01-01-03']),
 l('plan-source-blob','Recompute original source blob','Hash exact approved tracked source bytes.',['PinnedSourceFile'],['NativeSourceBlobReceipt'],['Exact Git SHA and strong digest'],['matrix-v5-semantic-target-v2-01-01-01-01-01-01-01']),
 l('plan-target-match','Resolve semantic target','Match ordinary request to exact audited source leaf or reusable capability.',['WorkingIntent','SourceGraph'],['SemanticTargetMatch'],['Evidence-based target; no operator placement']),
 l('plan-target-ambiguity','Check target uniqueness','Evaluate number of independently matching targets.',['SemanticTargetMatches'],['UniqueTargetVerdict'],['Zero/multiple explicit blocker or user clarification']),
])
const typed=f([
 ['plan-typed','Ordinary intent to typed operation','Convert requested goal into actual registered input contract without supplied code.',['WorkingIntent','UniqueTargetProof'],['TypedOperationIntent or exact missing capability'],['No external model or manual source code handoff']],
 ['plan-typed-capability','Resolve qualified reusable operation','Match required capability version and current authorization.',['Goal and exact target','Capability registry'],['OperationDescriptorPin'],['Unknown capability remains planned']],
 ['plan-typed-decomposition','Decompose required work','Expand actual required closure into atomic operations.',['Typed operation request','Current Matrix snapshot'],['RequiredOperationGraph'],['No generic stub or fake executable node']],
 ['plan-typed-contract','Validate typed input/output constraints','Build bounded typed values from user goal and actual evidence.',['RequiredOperationGraph','Operation schemas'],['AdmittedOperationInputs'],['No arbitrary eval, supplied replacement masquerading synthesis']],
 ['plan-typed-atoms','Atomic graph plan admission','Verify owner, exact leaf, typed inputs and prerequisites.',['TypedOperationInputs','Graph pin'],['Ready leaf plan'],['Unavailable or unauthorized blocks']],
],[
 l('plan-select-capability','Resolve qualified capability version','Read exact operation binding version from registry.',['Goal capability','GraphLeafId'],['OperationBindingPin'],['Unique qualified operation only']),
 l('plan-type-request','Hash typed request contract','Canonicalize bounded AST/model/leaf operation parameters.',['TypedInput'],['TypedIntentDigest'],['No arbitrary free-form code'],['matrix-v5-typed-ast-v2-01-01-01-01-01-01-01']),
 l('plan-expand-required','Expand actual required dependency edges','Traverse only selected current required closure.',['GraphPin','SelectedLeafId'],['RequiredEdgeSet'],['No unrelated branch dispatch'],['matrix-v5-dependency-ordering-v2-closure-edges']),
 l('plan-unbound-block','Reject missing executable binding','Check each required terminal has registered qualified operation.',['RequiredLeaf','Registry'],['BindingVerdict'],['Unqualified planned leaf blocks'],['matrix-v5-dependency-ordering-v2-closure-bindings']),
 l('plan-cycle-witness','Detect dependency cycle','Check required graph for directed cycle witness.',['RequiredEdgeSet'],['AcyclicVerdict'],['Cycle blocks'],['matrix-v5-dependency-ordering-v2-topology-cycle']),
 l('plan-input-schema','Verify exact typed candidate schema','Validate admitted typed operation request.',['OperationDescriptor','TypedInput'],['InputSchemaVerdict'],['No hidden manual code'],['matrix-v5-candidate-verification-v2-scope-typed']),
])
const autonomy=f([
 ['plan-provenance','Autonomy lineage and negative policy','Prove actual Dojo selected plan, not Dot or external coding model.',['Original instruction pin','Planner decision trace'],['PlannerProvenance'],['No manual hidden source path or outside model']],
 ['plan-provenance-run','Observe planner execution identity','Record actual Dojo planning runtime and version.',['Dojo execution event'],['PlannerRunPin'],['Not a generated status label']],
 ['plan-provenance-input','Verify planner input provenance','Match raw ordinary request, authorized source and graph context.',['PlannerRunPin','InstructionDigest','SourcePin'],['PlannerInputProof'],['No injected target answer']],
 ['plan-provenance-output','Verify derived typed plan output','Compare observed typed plan to exact original required behavior.',['Planner output','Independent acceptance criteria'],['PlannerOutputVerdict'],['Partial/ambiguous explicit blocker']],
 ['plan-provenance-atoms','Atomic autonomy checks','Measure manual intervention and qualified plan trace.',['Observed planner events'],['AutonomyEvidence'],['No false claim of general intelligence']],
],[
 l('plan-dojo-run-observed','Observe actual Dojo planner run','Record actual runtime event, version and request digest.',['DojoRunEvent'],['PlannerRunReceipt'],['Actual observed invocation']),
 l('plan-no-manual-target','Check manual target injection','Compare operation input lineage to ordinary request and source discovery.',['Planner Input Trace','User prompt'],['ManualInterventionVerdict'],['No hidden source path/range/typed answer supplied']),
 l('plan-no-external-model','Check permitted planner runtime','Verify declared actual runtime uses Axiom-only admitted capabilities.',['Runtime invocation provenance','AllowedRuntimePolicy'],['RuntimeProvenanceVerdict'],['Outside model or unknown provenance fails']),
 l('plan-oracle-match','Compare plan against frozen expected behavior','Evaluate selected typed goal against independent acceptance criteria.',['PlannerPlan','OracleDigest'],['PlanBehaviorVerdict'],['No post hoc acceptance change']),
])
export const liveDojoPlanning=rows(b('planning','Autonomous planning and exact typed target','Derive real goal, semantic source leaf, required closure and typed input from ordinary request.',['OriginalRequestPin','Current source graph','Qualified Axiom primitives'],['Admitted exact plan or blocker'],['No external coding model, hidden manual code or fake capability'],[target,typed,autonomy]))
