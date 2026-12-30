import { documentFor, normalizeSite, type Site } from './builderData'

export const RESPONSIVE_LEAF_ID = 'leaf-responsive-layout'
export const RESPONSIVE_WIDTHS = [320, 390, 768, 1024, 1440] as const
export type LayoutIssue = { kind: 'overflow' | 'overlap' | 'clipping'; element: string }
export type LayoutScreen = { width: number; page: string; issues: LayoutIssue[] }
export type ResponsiveEvidence = { key: string; screens: LayoutScreen[]; state: 'verified' | 'failed' | 'unknown' }

/** Snapshot key is exact layout input, not a user-visible value or persisted customer record. */
export function responsiveKey(site: Site): string {
  const { activePageId: _active, sections: _activeSections, ...layout } = normalizeSite(site)
  return JSON.stringify(layout)
}

/** This function runs inside the generated document, using browser geometry rather than CSS inspection. */
export function measureResponsiveLayout(doc: Document): LayoutIssue[] {
  const win = doc.defaultView!
  const width = doc.documentElement.clientWidth
  const issues: LayoutIssue[] = []
  const seen = new Set<string>()
  const tolerance = 3
  const label = (el: Element) => (el.getAttribute('data-el') || el.id || (typeof el.className === 'string' ? el.className.split(' ')[0] : '') || el.tagName.toLowerCase()).slice(0,120)
  const add = (kind: LayoutIssue['kind'], el: Element) => {
    const element = label(el), key = kind+':'+element
    if (!seen.has(key) && issues.length < 60) { seen.add(key); issues.push({kind,element}) }
  }
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect()
    return r.width > 0 && r.height > 0 && win.getComputedStyle(el).visibility !== 'hidden'
  }
  // Intentional visual overlaps are explicitly excluded: full-bleed hero media, badges, inactive modal overlays and motion shader decorations.
  const decoration = (el: Element) => el.matches('.os-mod-drawer') || Boolean(el.closest('.hero-media,.os-store-badge,[data-anim-shader-layer],svg,script,style,canvas'))
  if (doc.documentElement.scrollWidth > width + tolerance || doc.body.scrollWidth > width + tolerance) add('overflow',doc.body)
  for (const el of Array.from(doc.body.querySelectorAll<HTMLElement>('*'))) {
    if (!visible(el) || decoration(el)) continue
    const rect = el.getBoundingClientRect(), css = win.getComputedStyle(el)
    // A keyboard-focusable, explicitly labeled gallery is a genuine horizontal
    // scroll region. Preserve global overflow checks on the region itself and
    // local overflow/clipping checks on its cards; offscreen cards are intended.
    const candidate=el.closest<HTMLElement>('[data-preview-grid-mode="horizontal"][tabindex="0"][aria-label]')
    const region=candidate&&/^(auto|scroll)$/.test(win.getComputedStyle(candidate).overflowX)?candidate:null
    const insideRegion=region!==null&&region!==el
    if (!insideRegion&&(rect.left < -tolerance || rect.right > width + tolerance)) add('overflow',el)
    if (region!==el && css.display !== 'inline' && el.clientWidth > 0 && el.scrollWidth > el.clientWidth + tolerance) add('overflow',el)
    // Grid/flex children with actual overlapping interior rectangles (not background layers or inline text).
    if (css.display.includes('grid') || css.display.includes('flex')) {
      const children = Array.from(el.children).filter(c => visible(c) && !decoration(c))
      for (let i=0;i<children.length;i++) for (let j=i+1;j<children.length;j++) {
        const a=children[i].getBoundingClientRect(),b=children[j].getBoundingClientRect()
        if (Math.min(a.right,b.right)-Math.max(a.left,b.left)>tolerance && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>tolerance) add('overlap',el)
      }
    }
    // Inspect actual text fragment rectangles, including text split by wrapping. Detect clipping by own/ancestor containers.
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType !== 3 || !node.textContent?.trim()) continue
      const range = doc.createRange(); range.selectNodeContents(node)
      for (const fragment of Array.from(range.getClientRects())) {
        if (!insideRegion&&(fragment.left < -tolerance || fragment.right > width + tolerance)) add('clipping',el)
        for (let ancestor: HTMLElement|null=el;ancestor && ancestor!==doc.body;ancestor=ancestor.parentElement) {
          if(ancestor===region)continue
          const style = win.getComputedStyle(ancestor), box=ancestor.getBoundingClientRect()
          if (/(hidden|clip|auto|scroll)/.test(style.overflowX) && (fragment.left<box.left-tolerance || fragment.right>box.right+tolerance)) add('clipping',el)
          if (/(hidden|clip)/.test(style.overflowY) && (fragment.top<box.top-4 || fragment.bottom>box.bottom+4)) add('clipping',el)
        }
      }
      range.detach()
    }
    if (el.parentElement && css.position !== 'absolute' && css.position !== 'fixed') {
      const parent = el.parentElement
      const pc = win.getComputedStyle(parent), p = parent.getBoundingClientRect()
      if (parent!==region&&(pc.display.includes('grid') || pc.display.includes('flex')) && (rect.right > p.right+tolerance || rect.left < p.left-tolerance)) add('overflow',el)
    }
  }
  return issues
}

export function validResponsiveEvidence(site: Site, evidence?: ResponsiveEvidence | null): boolean {
  if (!evidence || evidence.key !== responsiveKey(site) || evidence.state !== 'verified') return false
  const pages = normalizeSite(site).pages ?? []
  if (!pages.length || evidence.screens.length !== pages.length * RESPONSIVE_WIDTHS.length) return false
  return pages.every(page => RESPONSIVE_WIDTHS.every(width => evidence.screens.filter(s => s.page===page.id && s.width===width && s.issues.length===0).length===1))
}

/** Isolated, short-lived iframe checks all current exported pages with the shared renderer and network disabled. */
export async function verifyResponsiveSite(site: Site, images: string[], signal: AbortSignal): Promise<ResponsiveEvidence> {
  const key = responsiveKey(site), screens: LayoutScreen[] = []
  const pages = normalizeSite(site).pages ?? []
  if (!pages.length || pages.length>30 || signal.aborted) return {key,screens,state:'unknown'}
  if (!globalThis.crypto?.randomUUID) return {key,screens,state:'unknown'}
  const token = crypto.randomUUID()
  const frame=document.createElement('iframe')
  // This is not an editor/viewer and can neither receive focus nor read the host session.
  frame.title='Responsive geometry verification';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1
  frame.sandbox.add('allow-scripts')
  frame.style.cssText='position:fixed;left:-20000px;top:0;height:900px;pointer-events:none;visibility:hidden;border:0;'
  frame.style.width=RESPONSIVE_WIDTHS[0]+'px'
  // Measurement deliberately manipulates page visibility, nav and drawers itself.
  // Do not emit interactive runtime scripts here: the sandbox grants only the
  // one fresh nonce below, while preview/export keep their normal scripts.
  const source = documentFor(site, images, {exportMultiPage:true,scriptlessGeometry:true})
  const csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'nonce-'+token+'\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:; base-uri \'none\'; form-action \'none\'">'
  const check = '<style>*{animation:none!important;transition:none!important;scroll-behavior:auto!important;content-visibility:visible!important}</style>'
  const js = `<script nonce="${token}">(function(){const __name=f=>f;const check=${measureResponsiveLayout.toString()};const token=${JSON.stringify(token)};addEventListener('message',e=>{if(e.source!==parent||e.data?.type!=='os-layout-check'||e.data.token!==token)return;const pages=Array.from(document.querySelectorAll('[data-export-page]'));const results=[];for(const p of pages){for(const q of pages)q.style.display=p===q?'block':'none';for(const link of document.querySelectorAll('#os-site-nav a[data-page-link]')){const active=link.dataset.pageLink===p.dataset.exportPage;link.classList.toggle('active-nav',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');}for(const d of p.querySelectorAll('details'))d.open=true;const rect=p.getBoundingClientRect();if(rect.width<=0||rect.height<=0){results.push({width:innerWidth,page:p.dataset.exportPage,issues:[{kind:'clipping',element:'page-not-rendered'}]});continue;}const issues=check(document);const nav=document.getElementById('os-site-nav');if(nav&&innerWidth<=920){nav.dataset.mobileOpen='true';issues.push(...check(document));nav.dataset.mobileOpen='false';}for(const drawer of p.querySelectorAll('.os-mod-drawer[hidden]')){drawer.hidden=false;issues.push(...check(document));drawer.hidden=true;}const unique=Array.from(new Map(issues.map(i=>[i.kind+':'+i.element,i])).values());results.push({width:innerWidth,page:p.dataset.exportPage,issues:unique});}parent.postMessage({type:'os-layout-result',token,results},'*');});})();</script>`
  // Block any third-party asset/font request in the verification frame. This qualifies local geometry only;
  // remote media/font availability and deployed page checks are separate release evidence.
  frame.srcdoc=source.replace('<head>','<head>'+csp).replace('</head>',check+'</head>').replace('</body>',js+'</body>')
  try {
    await new Promise<void>((resolve,reject)=>{
      const timeout=window.setTimeout(()=>reject(new Error('Responsive frame timeout')),4500)
      frame.onload=()=>{window.clearTimeout(timeout);resolve()}
      document.body.append(frame)
      signal.addEventListener('abort',()=>{window.clearTimeout(timeout);reject(new Error('Aborted'))},{once:true})
    })
    for(const width of RESPONSIVE_WIDTHS){
      if(signal.aborted) throw new Error('Aborted')
      frame.style.width=width+'px'
      // Ensure iframe viewport update before asking its own document to measure.
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())))
      const measured=await new Promise<LayoutScreen[]>((resolve,reject)=>{
        const stop=()=>{window.clearTimeout(timer);window.removeEventListener('message',receive);signal.removeEventListener('abort',abort)}
        const abort=()=>{stop();reject(new Error('Aborted'))}
        const timer=window.setTimeout(()=>{stop();reject(new Error('Responsive measurement timeout'))},1800)
        const receive=(e:MessageEvent)=>{
          if(e.source!==frame.contentWindow||e.data?.type!=='os-layout-result'||e.data.token!==token)return
          stop()
          const results=e.data.results as LayoutScreen[]
          if(!Array.isArray(results)||results.length!==pages.length||!pages.every(p=>results.filter(r=>r?.page===p.id&&r.width===width&&Array.isArray(r.issues)&&r.issues.every(i=>['overflow','overlap','clipping'].includes(i.kind)&&typeof i.element==='string')).length===1)){reject(new Error('Responsive measurement mismatch'));return}
          resolve(results)
        }
        signal.addEventListener('abort',abort,{once:true});window.addEventListener('message',receive)
        frame.contentWindow?.postMessage({type:'os-layout-check',token},'*')
      })
      screens.push(...measured)
    }
    return {key,screens,state:screens.some(s=>s.issues.length)?'failed':'verified'}
  } catch { return {key,screens,state:'unknown'} }
  finally { frame.remove() }
}
