import {MOTION,PEEL} from '../kits/axiom-site-dojo-scoped-companion-v1/capability-catalog.mjs'
import {signedIntentClauses} from './generalDojoIntent'
export const UNSUPPORTED_MOTION_IDS=['spatial-webgpu','organic-ink','kinetic-type','liquid-image','general-motion','video-generation'] as const
export type LocalCapabilityBrief={requested:string[];excluded:string[];uncertain:string[];blocked:string[]}
const grammar:Record<string,RegExp>={
 [MOTION]:/\b(?:scroll(?:ing)?[- ](?:reveal|animation|motion|effect)|scroll-linked|hero motion)\b/i,
 [PEEL]:/\b(?:peel[- ]?off|paper peel|peel effect|peeling layer|hero peel)\b/i,
 'spatial-webgpu':/\b(?:webgpu|3d|three-dimensional|2\.5d)\b/i,
 'organic-ink':/\b(?:organic ink|ink reveal)\b/i,
 'kinetic-type':/\b(?:kinetic (?:type|typography)|animated typography)\b/i,
 'liquid-image':/\b(?:liquid image|liquid displacement)\b/i,
 'video-generation':/\b(?:video generat(?:ion|or)|generate video)\b/i,
}
export function planLocalCapabilityBrief(prompt:string):LocalCapabilityBrief{
 const out:LocalCapabilityBrief={requested:[],excluded:[],uncertain:[],blocked:[]}
 if(typeof prompt!=='string'||prompt.length>600||/[<>\x00-\x1f]/.test(prompt))return out
 const c=signedIntentClauses(prompt)
 for(const [id,re] of Object.entries(grammar)){
  const include=re.test(c.positive),exclude=re.test(c.excluded),ask=re.test(c.uncertain)
  if(ask||include&&exclude)out.uncertain.push(id)
  else if(exclude)out.excluded.push(id)
  else if(include){if(id===MOTION||id===PEEL)out.requested.push(id);else out.blocked.push(id)}
 }
 if(/\b(?:animate|animation|animated|motion)\b/i.test(c.positive)&&!Object.values(grammar).some(re=>re.test(c.positive)))out.blocked.push('general-motion')
 return out
}
