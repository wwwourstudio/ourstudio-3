// Explicit named seed colors become provisional role palettes, not a learned color-language model.
import {paletteFromAccent} from './brandPalette'
import {contrastRatio} from './branding'
import type {Site} from './builderData'
export type PreviewVisual = {requested:string[];status:'provisional'|'owner-input';roles?:{primarySeed:string;secondarySeed:string}}
export function declaredPreviewVisual(scope:string,dark:boolean):PreviewVisual|null{
 const matches=scope.match(/\b(?:blue|green|red|yellow|orange|purple|pink|brown|white|black|gray|grey|teal|navy|gold|silver|beige|cyan|magenta)\b/gi)??[]
 const requested=[...new Set(matches.map(x=>x.toLowerCase()))]
 if(dark&&requested.length===1&&requested[0]==='black')return null
 if(!requested.length)return null
 const seeds:Record<string,string>={blue:'#2563eb',green:'#16a34a',red:'#dc2626',yellow:'#eab308',orange:'#ea580c',purple:'#9333ea',pink:'#db2777',brown:'#795548',white:'#f8fafc',black:'#111111',gray:'#64748b',grey:'#64748b',teal:'#0d9488',navy:'#172554',gold:'#ca8a04',silver:'#94a3b8',beige:'#d6c7a8',cyan:'#0891b2',magenta:'#c026d3'}
 const color='('+Object.keys(seeds).join('|')+')'
 const match=scope.match(new RegExp('\\b'+color+'(?:\\s+and\\s+'+color+')?\\s+(?:website|web site|site|theme|design)\\b','i'))
 const first=match?.[1]?.toLowerCase(),second=match?.[2]?.toLowerCase()
 if(!dark&&first&&requested.length===(second?2:1)&&(!second||seeds[first]!==seeds[second])){
  return {requested,status:'provisional',roles:{primarySeed:seeds[first],secondarySeed:seeds[second??first]}}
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
