// A narrow, explicit two-seed role palette; not a general color-language model.
import {paletteFromAccent} from './brandPalette'
import {contrastRatio} from './branding'
import type {Site} from './builderData'
export type PreviewVisual = {requested:string[];status:'provisional'|'owner-input';roles?:{primarySeed:string;secondarySeed:string}}
export function declaredPreviewVisual(scope:string,dark:boolean):PreviewVisual|null{
 const matches=scope.match(/\b(?:blue|green|red|yellow|orange|purple|pink|brown|white|black|gray|grey|teal|navy|gold|silver|beige|cyan|magenta)\b/gi)??[]
 const requested=[...new Set(matches.map(x=>x.toLowerCase()))]
 if(dark&&requested.length===1&&requested[0]==='black')return null
 if(!requested.length)return null
 const pair=scope.match(/\b(blue|green)\s+and\s+(blue|green)\s+(?:website|web site|site|theme|design)\b/i)
 if(!dark&&requested.length===2&&pair&&pair[1].toLowerCase()!==pair[2].toLowerCase()){
  const seeds={blue:'#2563eb',green:'#16a34a'}
  return {requested,status:'provisional',roles:{primarySeed:seeds[pair[1].toLowerCase() as keyof typeof seeds],secondarySeed:seeds[pair[2].toLowerCase() as keyof typeof seeds]}}
 }
 return {requested,status:'owner-input'}
}
export function previewRoleStyles(dark:boolean,visual:PreviewVisual|null):{accent:string;styles:Site['styles']}{
 const primary=visual?.roles?paletteFromAccent(visual.roles.primarySeed):null
 const secondary=visual?.roles?paletteFromAccent(visual.roles.secondarySeed):null
 const fg=primary?.bodyText??(dark?'#f6f6f6':'#151515'),bg=primary?.bodyBg??(dark?'#151515':'#f6f6f6')
 const headerBg=primary?.headerBg??'#151515',headerFg=primary?.headerText??'#ffffff'
 const heroBg=secondary?.heroBg??(dark?'#222222':'#e6e6e6'),heroFg=secondary?.heroText??fg
 const accent=primary?.accent??'#ffffff',buttonBg=primary?.accent??fg,buttonFg=primary?'#ffffff':bg
 for(const [a,b] of [[fg,bg],[headerFg,headerBg],[heroFg,heroBg],[buttonFg,buttonBg]])if(contrastRatio(a,b)<4.5)throw Error('Preview color role contrast below 4.5:1.')
 return {accent,styles:{body:{backgroundColor:bg,color:fg,fontFamily:'Arial, sans-serif'},header:{backgroundColor:headerBg,color:headerFg},footer:{backgroundColor:headerBg,color:headerFg},'section-hero':{backgroundColor:heroBg,color:heroFg},'hero-kicker':{color:heroFg},'hero-subtitle':{color:heroFg},'hero-cta':{backgroundColor:buttonBg,color:buttonFg},'section-journeys':{backgroundColor:bg,color:fg},'section-about':{backgroundColor:bg,color:fg}}}
}
