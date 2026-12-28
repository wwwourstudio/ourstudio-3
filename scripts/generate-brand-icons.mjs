// Render the actual shared OurStudio mark, never an externally sourced graphic.
// Requires the same local Chromium/Playwright fixture used by browser tests.
import {readFile,writeFile} from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const source=await readFile(new URL('../public/favicon.svg',import.meta.url),'utf8')
const shared=await readFile(new URL('../src/components/BrandLogo.tsx',import.meta.url),'utf8')
const path=source.match(/<path d="([^"]+)"/)?.[1]
if(!path||!shared.includes('d="'+path+'"'))throw new Error('Icon path no longer matches the shared BrandLogo mark')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']})
try{
 const page=await browser.newPage()
 await page.route('**/*',r=>r.abort())
 const render=async(size,opaque=false)=>Buffer.from(await page.evaluate(async({source,size,opaque})=>{
  const img=new Image()
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(source)
  await img.decode()
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  if(opaque){ctx.fillStyle='#1b1b1b';ctx.fillRect(0,0,size,size)}
  ctx.drawImage(img,0,0,size,size)
  return canvas.toDataURL('image/png').split(',')[1]
 },{source,size,opaque}),'base64')
 const save=async(name,bytes)=>writeFile(new URL('../public/'+name,import.meta.url),bytes)
 for(const [name,size,opaque] of [['favicon.png',96,false],['apple-touch-icon.png',180,true],['app-icon-192.png',192,false],['app-icon-512.png',512,false]])await save(name,await render(size,opaque))
 const sizes={ic07:128,ic08:256,ic09:512,ic10:1024,ic11:32,ic12:64,ic13:256,ic14:512}
 const chunks=[]
 for(const [type,size] of Object.entries(sizes)){
  const png=await render(size),header=Buffer.alloc(8)
  header.write(type,0,4,'ascii');header.writeUInt32BE(8+png.length,4);chunks.push(Buffer.concat([header,png]))
 }
 const toc=Buffer.alloc(8+8*chunks.length);toc.write('TOC ');toc.writeUInt32BE(toc.length,4)
 chunks.forEach((chunk,index)=>chunk.copy(toc,8+index*8,0,8))
 const head=Buffer.alloc(8);head.write('icns');head.writeUInt32BE(8+toc.length+chunks.reduce((sum,c)=>sum+c.length,0),4)
 await save('OurStudio.icns',Buffer.concat([head,toc,...chunks]))
}finally{await browser.close()}
