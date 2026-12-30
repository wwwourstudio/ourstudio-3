/** Source inventory. Installed support is not proof of successful execution. The
 * server API boundary remains deny-only except the separately qualified advisory plan. */
export const DOJO_CAPABILITY_GRAPH_VERSION='ourstudio.dojo.capability-graph.v1' as const
type Leaf={missing:string;local:string;mode:'deterministic-graph'|'canonical-specialists'|'manual-only'|'none'}
export const DOJO_ENDPOINT_LEAVES={
 '/plan':{missing:'axiom.website_plan',local:'Minimal pinned advisory plan and local draft compiler; no learned site planner.',mode:'deterministic-graph'},
 '/expand-graph':{missing:'axiom.website_graph_expansion',local:'Explicit supported capability recipes and verified local compilation.',mode:'deterministic-graph'},
 '/edit':{missing:'axiom.website_edit',local:'Exact local name, copy, style and qualified graph edits.',mode:'deterministic-graph'},
 '/next-steps':{missing:'axiom.website_next_steps',local:'Local dependency checklist with existing graph states.',mode:'deterministic-graph'},
 '/fix-leaf':{missing:'axiom.website_leaf_repair',local:'Graph-specific repair with independent verification.',mode:'deterministic-graph'},
 '/images':{missing:'axiom.text_to_image',local:'No learned image pair generator admitted.',mode:'none'},
 '/media/image':{missing:'axiom.text_to_image',local:'8×8 vision reconstruction does not generate photos.',mode:'none'},
 '/media/edit':{missing:'axiom.instruction_image_edit',local:'Manual raster adjustments are separate; no learned semantic image editor.',mode:'manual-only'},
 '/logo-svg':{missing:'axiom.text_to_vector_logo',local:'Deterministic logo primitives and owner assets; no learned SVG logo head.',mode:'manual-only'},
 '/chat':{missing:'axiom.language_general',local:'Pinned local JEPA curriculum, math and Rust proposals, and 8×8 reconstruction; public research and supported graph commands are separate.',mode:'canonical-specialists'},
 '/video':{missing:'axiom.text_to_video',local:'Explicit local motion and scroll-video mechanics are not learned video generation.',mode:'none'}
} as const satisfies Record<string,Leaf>
export const MODEL_LEAVES=[
 {id:'axiom.teacher_plan',state:'installed-specialist',kind:'canonical-model'},
 {id:'axiom.math_proposal',state:'installed-specialist',kind:'canonical-model'},
 {id:'axiom.rust_proposal',state:'installed-specialist',kind:'canonical-model'},
 {id:'axiom.vision_reconstruct',state:'installed-specialist',kind:'canonical-model'}
] as const
export function endpointCapabilityGraph(){
 return {schema:DOJO_CAPABILITY_GRAPH_VERSION,interface:'Dojo',executor:'Neo',alternateModel:false,
  specialistHeads:MODEL_LEAVES.map(x=>({...x})),
  operations:Object.entries(DOJO_ENDPOINT_LEAVES).map(([endpoint,row])=>({endpoint,dependencies:[{id:row.missing,state:'unavailable-learned-head'}],local:row.local,mode:row.mode,remoteProductionAuthorized:false}))}
}
