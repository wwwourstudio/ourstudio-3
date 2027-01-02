/** Root index and each metadata page are separate raw lazy Vite chunks.
 * No remote code, shader text or external media loaded by browsing. */
import {createGlslStudyIndex} from './glslStudyIndex'
const root=import.meta.glob<string>('./glslStudyData/index.json',{query:'?raw',import:'default'})
const pages=import.meta.glob<string>('./glslStudyData/*-page-*.json',{query:'?raw',import:'default'})
export async function readBundledGlslStudyPage(path:string){
 if(!/^(original|showcase)-[a-z0-9_]+-page-[1-9][0-9]*\.json$/.test(path))throw Error('Unknown indexed GLSL page.')
 const loader=pages['./glslStudyData/'+path]
 if(!loader)throw Error('GLSL metadata page unavailable.')
 return loader()
}
export async function loadBundledGlslStudyIndex(){
 const loader=root['./glslStudyData/index.json'];if(!loader)throw Error('GLSL root metadata unavailable.')
 return createGlslStudyIndex(await loader(),readBundledGlslStudyPage)
}
