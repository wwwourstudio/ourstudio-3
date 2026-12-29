/** Optional versioned footer capability. Only explicitly requested networks
 * have required URL leaves. We never infer ownership or fetch the profile. */
export const SOCIAL_PLATFORMS=[
 {id:'instagram',label:'Instagram',hosts:['instagram.com','www.instagram.com']},
 {id:'facebook',label:'Facebook',hosts:['facebook.com','www.facebook.com','m.facebook.com']},
 {id:'linkedin',label:'LinkedIn',hosts:['linkedin.com','www.linkedin.com']},
 {id:'youtube',label:'YouTube',hosts:['youtube.com','www.youtube.com','m.youtube.com']},
 {id:'github',label:'GitHub',hosts:['github.com','www.github.com']},
 {id:'twitch',label:'Twitch',hosts:['twitch.tv','www.twitch.tv']},
] as const
export type SocialPlatform=typeof SOCIAL_PLATFORMS[number]['id']
export type FooterSocialLink={platform:SocialPlatform;url:string}
export type FooterSocialRequest={projectId:string;versionIndex:number;status:'pending'|'complete'|'cancelled';links:FooterSocialLink[]}
export const socialPlatform=(id:string)=>SOCIAL_PLATFORMS.find(p=>p.id===id)
export const socialLeafId=(id:SocialPlatform)=>'leaf-footer-social-'+id
export function normalizeFooterSocialLinks(value:unknown):FooterSocialLink[]{
 if(!Array.isArray(value))return []
 const out:FooterSocialLink[]=[]
 for(const row of value){if(row&&typeof row==='object'&&socialPlatform(row.platform)&&!out.some(x=>x.platform===row.platform))out.push({platform:row.platform,url:typeof row.url==='string'?row.url.slice(0,512):''})}
 return out
}
export function validSocialUrl(platform:SocialPlatform,raw:string):string|null{
 const value=raw.trim(),p=socialPlatform(platform)
 if(!p||!value||value.length>512||/[\u0000-\u0020\u007f]/.test(value))return null
 try{const u=new URL(value)
 if(u.protocol!=='https:'||u.username||u.password||u.port||!(p.hosts as readonly string[]).includes(u.hostname.toLowerCase())||!u.pathname.replaceAll('/','').trim())return null
 return u.href}catch{return null}
}
export function detectFooterSocialRequest(raw:string,selected:boolean):SocialPlatform[]|null{
 if(selected)return null
 const text=raw.trim().toLowerCase()
 if(!/^(?:please\s+)?(?:add|edit|update|manage|remove|change|set up)\b/.test(text))return null
 const names=SOCIAL_PLATFORMS.filter(p=>new RegExp('\\b'+p.label.toLowerCase()+'\\b').test(text)).map(p=>p.id)
 if(!/\bsocial(?: media)?(?: links?| profiles?| icons?)?\b/.test(text)&&!(names.length&&/\b(?:profiles?|footer|icons?)\b/.test(text)))return null
 return /^\s*(?:please\s+)?remove\b/.test(text)?[]:names
}
import {SOCIAL_GLYPHS,SOCIAL_GLYPH_LICENSE} from './footerSocialGlyphs'
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))
export function socialContrast(background?:string):{surface:string;ink:string;ratio:number}{
 const raw=background?.trim().toLowerCase()??'#111512',m=raw.match(/^#([\da-f]{3}|[\da-f]{6})$/)
 const hex=m?(m[1].length===3?m[1].split('').map(x=>x+x).join(''):m[1]):'111512'
 const c=[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 const lum=c[0]*.2126+c[1]*.7152+c[2]*.0722,black=(lum+.05)/.05,white=1.05/(lum+.05)
 return {surface:'#'+hex,ink:black>=white?'#000000':'#ffffff',ratio:Math.max(black,white)}
}
export function renderFooterSocialLinks(raw:unknown,background?:string):string{
 const color=socialContrast(background)
 const links=normalizeFooterSocialLinks(raw).flatMap(({platform,url})=>{
  const href=validSocialUrl(platform,url);if(!href)return []
  const label=socialPlatform(platform)!.label
  return ['<a class="footer-social-link" data-el="footer-social-'+platform+'" href="'+esc(href)+'" aria-label="'+label+'" title="'+label+'" target="_blank" rel="noopener noreferrer" style="background:'+color.surface+';color:'+color.ink+'"><svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+SOCIAL_GLYPHS[platform]+'</svg></a>']
 })
 return links.length?'<!-- '+SOCIAL_GLYPH_LICENSE+' --><nav class="footer-socials" aria-label="Social links">'+links.join('')+'</nav>':''
}
