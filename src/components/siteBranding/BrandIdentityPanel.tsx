import type {BrandingContext} from './useSiteBrandingModel'

type Props=Pick<BrandingContext,'actualBrand'|'actualTitle'|'declaredInstalled'|'dna'|'featureLabel'|'modules'|'onPreviewSite'|'pages'|'planned'|'setTab'|'tab'>

export function BrandIdentityPanel({actualBrand,actualTitle,declaredInstalled,dna,featureLabel,modules,onPreviewSite,pages,planned,setTab,tab}:Props){
  return <>
        {tab === 'identity' && <div className="os-dna-identity">
          <h3>Site identity</h3><dl><div><dt>Name</dt><dd>{actualBrand||'Not confirmed'}</dd></div><div><dt>Headline</dt><dd>{actualTitle||'Not set'}</dd></div><div><dt>Logo</dt><dd>{dna.logo.kind==='unknown'||dna.logo.kind==='legacy-demo'?'Needs confirmation':dna.logo.kind==='upload'?'Uploaded mark':dna.logo.kind==='custom'?'Custom mark':'Wordmark'}</dd></div></dl>
          <button type="button" className="os-dna-secondary" onClick={()=>{onPreviewSite(null);setTab('logo')}}>Edit logo & name</button>
          <h3>Pages <span>{pages.length}</span></h3><ul>{pages.map(p=><li key={p.id}><span>{p.name}</span><small>/{p.slug==='home'?'':p.slug}</small></li>)}</ul>
          <h3>Capabilities <span>{modules.length+declaredInstalled.length+planned.length}</span></h3>{modules.length||declaredInstalled.length||planned.length?<ul>{modules.map(m=><li key={m.id}><span>{m.name}</span><small>In draft</small></li>)}{declaredInstalled.map(id=><li key={id}><span>{featureLabel(id)}</span><small>Declared</small></li>)}{planned.map(id=><li key={id}><span>{featureLabel(id)}</span><small>Requested</small></li>)}</ul>:<p>No additional capabilities declared.</p>}
        </div>}
  </>
}
