/** Deterministic, non-destructive image presentation; not generative image editing. */
export const IMAGE_APPEARANCE_PRESETS=[
 {label:'Warm tone',prompt:'Warm image tone',filter:'sepia(0.24) saturate(1.15)'},
 {label:'Cool tone',prompt:'Cool image tone',filter:'saturate(0.78) hue-rotate(12deg)'},
 {label:'Brighter',prompt:'Brighten image',filter:'brightness(1.15)'},
 {label:'Black and white',prompt:'Make image black and white',filter:'grayscale(1)'},
 {label:'Reset',prompt:'Reset image appearance',filter:'none'},
] as const
const aliases:Record<string,string>={'warm image tone':IMAGE_APPEARANCE_PRESETS[0].filter,'make image warmer':IMAGE_APPEARANCE_PRESETS[0].filter,'make it warmer':IMAGE_APPEARANCE_PRESETS[0].filter,'cool image tone':IMAGE_APPEARANCE_PRESETS[1].filter,'make image cooler':IMAGE_APPEARANCE_PRESETS[1].filter,'make it cooler':IMAGE_APPEARANCE_PRESETS[1].filter,'brighten image':IMAGE_APPEARANCE_PRESETS[2].filter,'brighten the image':IMAGE_APPEARANCE_PRESETS[2].filter,'make image brighter':IMAGE_APPEARANCE_PRESETS[2].filter,'make it brighter':IMAGE_APPEARANCE_PRESETS[2].filter,'darken image':'brightness(0.85)','darken the image':'brightness(0.85)','increase contrast':'contrast(1.15)','reduce contrast':'contrast(0.85)','increase saturation':'saturate(1.2)','reduce saturation':'saturate(0.8)','make image black and white':'grayscale(1)','make the image black and white':'grayscale(1)','make it black and white':'grayscale(1)','black and white':'grayscale(1)','reset image appearance':'none','remove image filter':'none'}
const fixed=new Set(Object.values(aliases))
export function checkedImageAppearance(value:string):string|null{
 if(fixed.has(value))return value
 const m=/^(brightness|contrast|saturate)\((0(?:\.\d{1,2})?|1(?:\.\d{1,2})?|2(?:\.0{1,2})?)\)$/.exec(value)
 return m&&Number(m[2])>=0.25&&Number(m[2])<=2?value:null
}
export function imageAppearanceFilter(prompt:string):string|null{
 const p=prompt.trim().toLowerCase().replace(/^please\s+/,'').replace(/[.!]$/,'').trim()
 if(Object.hasOwn(aliases,p))return aliases[p]
 const m=/^set (?:image )?(brightness|contrast|saturation) to (\d{1,3})%$/.exec(p)
 if(!m)return null
 const value=Number(m[2])/100,key=m[1]==='saturation'?'saturate':m[1]
 return checkedImageAppearance(key+'('+String(value)+')')
}
export const imageAppearanceHelp='I can adjust brightness, contrast, saturation, warm or cool tone, and black and white. I can’t change objects or generate new image content yet. The original image is unchanged.'
