import {useEffect,useMemo,useRef,useState} from 'react'
import {readReviewedShaderPreviewFrame,type ReviewedShaderQualificationPorts} from '../../localTutorialClient'
import type {ReviewedShaderInput} from '../../localTutorialReceipt'
import {InkPreview} from './InkPreview'
import {KineticPreview} from './KineticPreview'
import {revalidateMotionDraft,type LocalApproval,type MotionScope} from './registry'
/** Local visual draft leaf, designed for embedding in a site-edit preview. Never runs arbitrary code. */
export function VerifiedMotionPreview({draft,scope,approval}:{draft:unknown;scope:MotionScope;approval:LocalApproval}){
 const valid=useMemo(()=>revalidateMotionDraft(draft,scope,approval),[draft,scope,approval])
 if(!valid)return <div data-motion-view="rejected" role="status">Motion preview unavailable: invalid recipe or project scope.</div>
 return <div data-motion-recipe={valid.id} data-source-digest={valid.sourceDigest} data-canonical-execution="false" style={{containerType:'inline-size',width:'100%'}}>{valid.parameters.kind==='ink'?<InkPreview parameters={valid.parameters.values} approvedDeviceCompute={valid.approvedDeviceCompute}/>:<KineticPreview parameters={valid.parameters.values}/>}</div>
}

/** Owner-local editor component. Renders only finite independently verified witness frames. */
export function ReviewedShaderPreview({input,receipt,ports,approvedDeviceCompute}:{input:ReviewedShaderInput;receipt:unknown;ports:ReviewedShaderQualificationPorts;approvedDeviceCompute:boolean}){
 const canvas=useRef<HTMLCanvasElement>(null),[frame,setFrame]=useState<0|1>(0),[status,setStatus]=useState('blocked'),[digest,setDigest]=useState('');const [request,setRequest]=useState<{input:ReviewedShaderInput;receipt:unknown;ports:ReviewedShaderQualificationPorts}|null>(null),requested=!!request&&request.input===input&&request.receipt===receipt&&request.ports===ports
 useEffect(()=>{if(!approvedDeviceCompute||!ports.current())setRequest(null)},[approvedDeviceCompute,ports])
 useEffect(()=>{const el=canvas.current;el?.getContext('2d')?.clearRect(0,0,el.width,el.height);setDigest('');setStatus('blocked');if(!requested||!approvedDeviceCompute||!ports.current()||!el)return;const controller=new AbortController();let alive=true;setStatus('checking');void readReviewedShaderPreviewFrame(input,receipt,frame,ports,controller.signal).then(({pixels,witness})=>{if(!alive||!ports.current()||controller.signal.aborted)return;el.width=witness.width;el.height=witness.height;const context=el.getContext('2d');if(!context)throw Error('Canvas unavailable.');const row=witness.width*4,rgba=new Uint8ClampedArray(pixels.length);for(let y=0;y<witness.height;y++)rgba.set(pixels.subarray(y*row,(y+1)*row),(witness.height-1-y)*row);context.putImageData(new ImageData(rgba,witness.width,witness.height),0,0);setDigest(witness.pixelDigest);setStatus('verified-still')}).catch(()=>{if(alive)setStatus('blocked')});return()=>{alive=false;controller.abort();el.getContext('2d')?.clearRect(0,0,el.width,el.height)}},[input,receipt,ports,approvedDeviceCompute,requested,frame])
 const visible=requested&&approvedDeviceCompute&&ports.current()&&status==='verified-still'&&!!digest
 return <section data-reviewed-shader-preview="owner-local" data-render-status={visible?'verified-still':status} data-pixel-digest={visible?digest:undefined} className="space-y-2 rounded-lg bg-neutral-950 p-3"><div style={{position:'relative',minHeight:120,aspectRatio:'3/2'}}><canvas ref={canvas} aria-label="Independently verified reviewed shader still" style={{width:'100%',height:'100%',objectFit:'contain',position:'absolute',inset:0,visibility:visible?'visible':'hidden'}}/></div><div className="flex items-center gap-2"><button type="button" disabled={!approvedDeviceCompute} onClick={()=>setRequest({input,receipt,ports})}>Preview reviewed shader</button><button type="button" disabled={!visible} onClick={()=>setFrame(f=>f===0?1:0)}>Next verified still</button></div><p role="status">{visible?'Verified local shader still':!approvedDeviceCompute?'Enable local graphics compute':status==='checking'?'Checking exact reviewed shader…':'Local preview unavailable or not requested'}</p></section>
}
