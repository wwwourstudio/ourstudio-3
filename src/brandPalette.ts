// OKLab conversion matrices from Björn Ottosson's reference implementation.
// Keep the seed's hue, reducing chroma until the requested tone fits sRGB.
export function paletteFromAccent(seed:string) {
  if(!/^#[0-9a-f]{6}$/i.test(seed)) throw Error('Choose a six-digit accent color.')
  const [r,g,b]=[1,3,5].map(i=>{
    const v=parseInt(seed.slice(i,i+2),16)/255
    return v<=.04045?v/12.92:((v+.055)/1.055)**2.4
  })
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b)
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b)
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b)
  const a=1.9779984951*l-2.428592205*m+.4505937099*s
  const y=.0259040371*l+.7827717662*m-.808675766*s
  function tone(light:number, maxChroma:number) {
    let k=Math.min(1,maxChroma/Math.max(1e-7,Math.hypot(a,y)))
    for (;;) {
      const L=(light+k*(.3963377774*a+.2158037573*y))**3
      const M=(light-k*(.1055613458*a+.0638541728*y))**3
      const S=(light-k*(.0894841775*a+1.291485548*y))**3
      const rgb=[4.0767416621*L-3.3077115913*M+.2309699292*S,
        -1.2684380046*L+2.6097574011*M-.3413193965*S,
        -.0041960863*L-.7034186147*M+1.707614701*S]
      if(rgb.every(c=>c>=0&&c<=1)) return '#'+rgb.map(c=>
        Math.round(255*(c<=.0031308?12.92*c:1.055*c**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('')
      k*=.85
    }
  }
  return {accent:tone(.48,.2),bodyBg:tone(.98,.012),bodyText:tone(.22,.04),
    headerBg:tone(.28,.09),headerText:tone(.98,.01),heroBg:tone(.92,.06),heroText:tone(.24,.065)}
}
