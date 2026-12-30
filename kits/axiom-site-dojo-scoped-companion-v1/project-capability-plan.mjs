// A closed typed graph selection policy. No natural-language decoder, provider or source code.
import {CAPABILITIES,capability} from './capability-catalog.mjs';
const unsupported=['spatial-webgpu','organic-ink','kinetic-type','liquid-image','general-motion','video-generation'];
const known=id=>!!capability(id)||unsupported.includes(id);
const list=(x)=>Array.isArray(x)&&x.length<=8&&new Set(x).size===x.length&&x.every(v=>typeof v==='string'&&known(v));
export function selectProjectPlan(graph,brief){
 if(!graph||!brief||Object.keys(brief).sort().join(',')!=='blocked,excluded,requested,uncertain'||!Object.values(brief).every(list))return {status:'blocked',reason:'invalid_typed_constraints',nodes:[]};
 const {requested,excluded,uncertain,blocked}=brief;
 if(requested.some(x=>excluded.includes(x)||uncertain.includes(x)||blocked.includes(x)||!capability(x))||blocked.some(x=>!!capability(x)))return {status:'blocked',reason:'contradictory_or_unqualified_constraints',nodes:[]};
 if(uncertain.length||blocked.length)return {status:'needs-owner-input',reason:'unresolved_or_unqualified_capability',nodes:[]};
 const selected=CAPABILITIES.filter(c=>requested.includes(c.id));
 if(!selected.length)return {status:'blocked',reason:'no_explicit_qualified_recipe',nodes:[]};
 const nodes=selected.map(c=>({id:c.node,capability:c.id,deps:['project:revision']}));
 if(nodes.some(n=>!graph.nodes.some(g=>g.id===n.id&&g.state==='qualified-original-local-recipe'&&JSON.stringify(g.deps)===JSON.stringify(n.deps))))return {status:'blocked',reason:'missing_exact_graph_node',nodes:[]};
 return {status:'ready',reason:'bounded_typed_composition',nodes};
}
