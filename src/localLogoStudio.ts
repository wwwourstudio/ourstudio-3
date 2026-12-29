import type {LogoSvgConcept,LogoSvgShape,LogoSvgStyle,LogoLayout} from './logoStudio'

// This is a deterministic, parameterized vector designer, not a learned image
// model. The owner explicitly selects the geometry and style; no prompt or
// project data is sent to a service. Shapes use the existing editable SVG model.
export const LOCAL_LOGO_MOTIFS = ['ring','diamond','hexagon','wave','aperture'] as const
export type LocalLogoMotif = typeof LOCAL_LOGO_MOTIFS[number]
const styles: readonly LogoSvgStyle[] = ['geometric','minimal','emblem','line']
const layouts: Record<LogoSvgStyle,LogoLayout> = {geometric:'inline',minimal:'minimal',emblem:'badge',line:'underline'}
const point = (theta:number,r:number) => [Math.round((14+Math.cos(theta)*r)*100)/100,Math.round((14+Math.sin(theta)*r)*100)/100]
const points = (sides:number,r:number,rotation:number) => Array.from({length:sides},(_,i)=>point(rotation+i*Math.PI*2/sides,r).join(',')).join(' ')

export function createLocalLogoConcepts(motif: LocalLogoMotif, style: LogoSvgStyle, variation = 0): [LogoSvgConcept,LogoSvgConcept] {
  if (!LOCAL_LOGO_MOTIFS.includes(motif) || !styles.includes(style) || !Number.isInteger(variation) || variation < 0 || variation > 3) throw new Error('Select a supported mark and style.')
  const stroke = style==='minimal'?1.4:style==='line'?1.7:2.1
  const outline = {fillRole:'none',strokeRole:'accent',strokeWidth:stroke,strokeLinecap:'round',strokeLinejoin:'round'} as const
  const solid = {fillRole:'none',strokeRole:'text',strokeWidth:stroke,strokeLinecap:'round',strokeLinejoin:'round'} as const
  const layout=layouts[style]
  const build=(alternate:boolean):LogoSvgConcept=>{
    const v=variation+(alternate?1:0)
    const radius=10.3-(v%4)*0.75
    const angle=-Math.PI/2+(alternate?Math.PI/12:0)+(variation%2)*Math.PI/8
    let shapes:LogoSvgShape[]=[]
    if(motif==='ring'){
      shapes=[{tag:'circle',cx:14,cy:14,r:radius,...outline}]
      if(alternate)shapes.push({tag:'circle',cx:14,cy:14,r:Math.max(2,radius/2),...solid})
      else {const [cx,cy]=point(angle,radius*.56);shapes.push({tag:'circle',cx,cy,r:2.4,fillRole:'text',strokeRole:'none'})}
    }else if(motif==='diamond'||motif==='hexagon'){
      const sides=motif==='diamond'?4:6
      shapes=[{tag:'polygon',points:points(sides,radius,angle),...outline}]
      if(alternate)shapes.push({tag:'polygon',points:points(sides,radius*.51,angle+Math.PI/sides),...solid})
      else shapes.push({tag:'circle',cx:14,cy:14,r:2.2,fillRole:'text',strokeRole:'none'})
    }else if(motif==='wave'){
      const height=2.5+variation*.7
      shapes=[{tag:'path',d:`M4 13 Q9 ${13-height*2} 14 13 T24 13`,...outline}]
      shapes.push({tag:'path',d:`M4 19 Q9 ${19+(alternate?height:-height)*2} 14 19 T24 19`,...solid})
    }else{
      const sides=6
      shapes=[{tag:'polygon',points:points(sides,radius,angle),...outline}]
      for(let i=0;i<sides;i++){
        const [x1,y1]=point(angle+i*Math.PI/3,radius*.94)
        const [x2,y2]=point(angle+(i+1)*Math.PI/3,radius*(alternate ? 0.33 : 0.52))
        shapes.push({tag:'line',x1,y1,x2,y2,...(i%2?solid:outline)})
      }
    }
    if(style==='emblem')shapes.unshift({tag:'circle',cx:14,cy:14,r:12.1,fillRole:'none',strokeRole:'text',strokeWidth:1.1})
    const title=motif[0].toUpperCase()+motif.slice(1)
    return {name:`${title} ${style[0].toUpperCase()+style.slice(1)} ${variation*2+(alternate?2:1)}`,subtitle:`${motif} · ${alternate?'paired':'centered'} construction`,layout,shapes}
  }
  return [build(false),build(true)]
}
