import type {Site} from '../builderData'
import {RESPONSIVE_LEAF_ID,responsiveKey,validResponsiveEvidence,type ResponsiveEvidence} from '../responsiveVerification'
import {GENIE_SCROLL_RECIPE} from '../genieScrollEffect'
import {SCROLL_VIDEO_RECIPE} from '../scrollVideoEffect'
import {finalizeNode} from './tree'
import type {DepIssue} from './types'
import type {DependencyContext} from './context'

export function buildLayoutEvidence(ctx:DependencyContext,responsiveEvidence?:ResponsiveEvidence|null){
  const {site,pages}=ctx
  const validLayout = validResponsiveEvidence(site, responsiveEvidence)
  const matchingEvidence = responsiveEvidence?.key === responsiveKey(site) ? responsiveEvidence : null
  const failedScreens = matchingEvidence?.screens.filter(screen => screen.issues.length) ?? []
  const layoutIssues: DepIssue[] = validLayout ? [] : failedScreens.length
    ? failedScreens.slice(0, 12).map(screen => ({
        id: `responsive-${screen.page}-${screen.width}`,
        severity: 'error', code: 'RESPONSIVE_GEOMETRY_FAIL',
        message: `${screen.width}px · ${screen.page}: ${screen.issues.slice(0,5).map(issue => issue.kind + ' at ' + issue.element).join('; ')}.`,
        fixLabel: 'Repair the affected layout and recheck',
      }))
    : [{ id: 'responsive-unverified', severity: 'error', code: 'RESPONSIVE_UNVERIFIED',
        message: 'Rendered browser checks are required for all pages at 320, 390, 768, 1024 and 1440px. No exact current layout receipt is available.',
        fixLabel: 'Run responsive browser check' }]
  const layoutNode = finalizeNode({
    id: RESPONSIVE_LEAF_ID, label: 'Responsive layout', sublabel: validLayout ? `${matchingEvidence?.screens.length} local browser checks passed` : 'Browser geometry must be verified',
    kind: 'leaf', issues: layoutIssues, children: [],
  })
  // Versioned optional visual recipe: static source availability is separate
  // from renderer/runtime measurement; no invented image or browser proof.
  const motionLeaves = Object.entries(site.styles).filter(([,style])=>style.animation?.scroll==='genie-scroll').map(([id])=>{
    const mediaId=id==='section-hero'?'hero-img':id
    const override=site.mediaOverrides[mediaId]
    const knownHero=mediaId==='hero-img'&&pages.some(p=>p.sections.includes('hero'))
    const knownCard=(site.journeys??[]).some(j=>mediaId==='card-'+j.id+'-img')&&pages.some(p=>p.sections.includes('journeys'))
    const known=(knownHero||knownCard)&&override?.kind!=='video'&&(site.sourceKind!=='axiom.local-text-site.v1'||Boolean(override?.src))
    return finalizeNode({id:'leaf-genie-'+id,label:'Genie scroll · '+id,sublabel:GENIE_SCROLL_RECIPE+' · native scroll · static fallback; runtime not measured',kind:'leaf',elementId:id,issues:known?[]:[{id:'genie-source-'+id,severity:'warning',code:'GENIE_SOURCE_UNAVAILABLE',message:'Select an existing rendered image for this optional effect. No media is invented.',fixLabel:'Review selected image'}],children:[]})
  })
  const motionNode=motionLeaves.length?finalizeNode({id:'group-genie-motion',label:'Scroll effects',sublabel:'Optional reusable image effect recipes',kind:'group',issues:[],children:motionLeaves}):null
  const videoLeaves=Object.entries(site.styles).filter(([,style])=>style.animation?.scroll==='scroll-video').map(([id])=>{
    const mediaId=id==='section-hero'?'hero-img':id,asset=site.mediaOverrides[mediaId]
    const targetExists=mediaId==='hero-img'?pages.some(p=>p.sections.includes('hero')):(site.journeys??[]).some(j=>mediaId==='card-'+j.id+'-img')&&pages.some(p=>p.sections.includes('journeys'))
    return finalizeNode({id:'leaf-scroll-video-'+id,label:'Scroll video · '+id,sublabel:SCROLL_VIDEO_RECIPE+' · muted native playhead · runtime/seam not measured',kind:'leaf',elementId:id,issues:targetExists&&asset?.kind==='video'&&asset.src?[]:[{id:'scroll-video-source-'+id,severity:'warning',code:'SCROLL_VIDEO_SOURCE_UNAVAILABLE',message:'Choose an existing approved video source. No video or poster is invented.',fixLabel:'Review selected video'}],children:[]})
  })
  const videoNode=videoLeaves.length?finalizeNode({id:'group-scroll-video',label:'Scroll video',sublabel:'Optional reusable video playhead recipes',kind:'group',issues:[],children:videoLeaves}):null
  return {validLayout,matchingEvidence,layoutNode,motionNode,videoNode}
}
