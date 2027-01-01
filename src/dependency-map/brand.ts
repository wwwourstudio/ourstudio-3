import {deriveBrandKit} from '../brandKit'
import {getReadableTextColor} from '../builderData'
import {isValidHex,contrastRatio,checkStyleIssues,checkTextLeaf} from './diagnostics'
import {finalizeNode} from './tree'
import type {DepIssue,DepNode} from './types'
import type {DependencyContext} from './context'

export function buildSiteDna(ctx:DependencyContext):DepNode {
  const {site,localPreview,txt}=ctx
  // Brand & Theme node
  const themeIssues: DepIssue[] = []
  if (!isValidHex(site.accent)) {
    themeIssues.push({
      id: 'theme-accent-invalid',
      severity: 'error',
      code: 'INVALID_ACCENT',
      message: `Accent "${site.accent}" is not a valid hex color.`,
      fixLabel: 'Reset accent to #e6f66a',
    })
  } else {
    const ctaText = getReadableTextColor(site.accent)
    const ratio = contrastRatio(ctaText, site.accent)
    if (ratio !== null && ratio < 4.5) {
      themeIssues.push({
        id: 'theme-accent-contrast',
        severity: 'warning',
        code: 'ACCENT_CONTRAST',
        message: `Accent contrast is ${ratio.toFixed(1)}:1 with auto text.`,
        fixLabel: 'Tune accent brightness',
      })
    }
  }

  const brandKit=deriveBrandKit(site)
  const brandGroupNode: DepNode = {
    id: 'group-theme',
    label: 'Brand & Theme',
    sublabel: `Accent ${site.accent}`,
    kind: 'group',
    status: 'ok',
    ownStatus: 'ok',
    issues: [],
    issueCount: 0,
    errorCount: 0,
    warningCount: 0,
    children: [
      {
        id: 'leaf-brand-kit',
        label: 'Brand Kit',
        sublabel: brandKit.state==='needs-input'?'Owner input required':'Declared shared tokens · browser checks separate',
        kind: 'theme',
        status: 'ok', ownStatus: 'ok', issueCount: 0, errorCount: 0, warningCount: 0, children: [],
        issues: brandKit.issues.map((issue,i)=>({id:'brand-kit-'+i,severity:issue.required?'error':'warning',code:'BRAND_KIT_INPUT',message:issue.message,fixLabel:'Review Brand Kit'})),
      },
      {
        id: 'leaf-accent',
        label: 'Accent Palette',
        sublabel: site.accent,
        kind: 'theme',
        elementId: 'body',
        status: 'ok',
        ownStatus: 'ok',
        issues: themeIssues,
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-body-style',
        label: 'Global Body',
        sublabel: 'Canvas & typography',
        kind: 'leaf',
        elementId: 'body',
        status: 'ok',
        ownStatus: 'ok',
        issues: checkStyleIssues('body', site.styles.body, '#f3f3eb'),
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
      {
        id: 'leaf-brand-logo',
        label: 'Brand Mark',
        sublabel: site.logo ? (site.logo.kind === 'upload' ? 'Uploaded logo' : 'Custom wordmark') : localPreview ? 'Owner wordmark pending review' : site.sourceKind === 'axiom.local-text-site.v1' ? 'Approved wordmark' : 'Default Northline',
        kind: 'leaf',
        elementId: 'brand',
        status: 'ok',
        ownStatus: 'ok',
        issues: [
          ...checkTextLeaf('brand', 'Brand name', txt('brand', 'NORTHLINE'), !site.logo),
          ...checkStyleIssues('brand', site.styles.brand, '#151a16'),
        ],
        issueCount: 0,
        errorCount: 0,
        warningCount: 0,
        children: [],
      },
    ],
  }
  // Site DNA is a required graph branch, not a second editable copy of Site.
  // Brand evidence is owned by its existing nodes (no duplicate errors).
  // Evolution is optional and does not claim an analytics/experiment runtime.
  const evolutionNode = finalizeNode({
    id: 'leaf-evolution',
    label: 'Evolution',
    sublabel: 'Manual comparison · Auto-Evolve not connected',
    kind: 'leaf',
    issues: [],
    children: [],
  })
  const siteDnaNode = finalizeNode({
    id: 'group-site-dna',
    label: 'Site DNA',
    sublabel: 'Shared design rules · verified capabilities and pages are checked separately',
    kind: 'group',
    issues: [],
    children: [brandGroupNode, evolutionNode],
  })
  return siteDnaNode
}
