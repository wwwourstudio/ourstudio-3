import type {Dispatch,SetStateAction,RefObject} from 'react'
import type {Site,Message,SelectedElement,LogLevel} from './builderData'
import {getFollowUpsForLogoChoice,getFollowUpsForLogoTest,getFollowUpsForLogoUpload} from './followUps'
import type {LogoPairRequest,CustomLogoSpec} from './logoStudio'
import type {AiImageOption} from './ImageABCard'
import type {VisualPreset} from './VisualABCard'
import {requestAiImages} from './aiClient'
import {auth} from './firebase'
import type {User} from 'firebase/auth'
import {pinLogoUploadScope,currentLogoUploadScope,type LogoUploadScope} from './logoUploadScope'

type Set<T>=Dispatch<SetStateAction<T>>
type MediaTurn={projectId:string;owner:string|null;revision:number}
type Scope={
 setLogoStudioOpen:Set<boolean>;setSelectedItems:Set<SelectedElement[]>;setWavePulse:Set<number>;setMessages:Set<Message[]>;setMobilePanel:Set<'chat'|'preview'>;setNotice:Set<string>
 addLog:(level:LogLevel,source:string,message:string,depNodeId?:string)=>void
 siteRef:RefObject<Site>;commitSite:(next:Site,label:string,source?:string,message?:string)=>void;triggerAbSpotlight:(label:string,before:Site,after:Site)=>void
 messages:Message[];current:number;imageUrls:string[]
 authUser:User|null;selectedItemsRef:RefObject<SelectedElement[]>;brandKitReviewSerial:RefObject<number>
 activeRunMetaRef:RefObject<unknown>;localBuildLock:RefObject<boolean>;mediaTurnRef:RefObject<MediaTurn|null>;setMediaTurn:Set<MediaTurn|null>;activeProjectIdRef:RefObject<string>;currentRef:RefObject<number>
}

/** Scoped workflow actions; the editor retains its existing state and hook lifecycle. */
export function workspaceMediaActions({setLogoStudioOpen,setSelectedItems,setWavePulse,setMessages,setMobilePanel,setNotice,addLog,siteRef,commitSite,triggerAbSpotlight,messages,current,imageUrls,authUser,selectedItemsRef,brandKitReviewSerial,activeRunMetaRef,localBuildLock,mediaTurnRef,setMediaTurn,activeProjectIdRef,currentRef}:Scope){
  function handleGenerateLogoPair(request: LogoPairRequest) {
    setLogoStudioOpen(false)
    setSelectedItems([])
    setWavePulse(p => p + 1)
    setMessages(prev => [
      ...prev,
      {
        prompt: `Create 2 A/B logos for “${request.text}”`,
        reply: 'Here are 2 logo options to test — click Use A or Use B to apply one to your header and footer, or hit Next 2 for another pair.',
        logoTest: { request, batch: 0 },
        followUps: getFollowUpsForLogoTest(),
      },
    ])
    setMobilePanel('chat')
    addLog('info', 'Logo', `Generated A/B logo concepts for ${request.text}.`)
  }

  function handleChooseLogo(msgIndex: number, choice: 'A' | 'B', spec: CustomLogoSpec) {
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.logoTest
          ? { ...m, logoTest: { ...m.logoTest, selected: choice } }
          : m,
      ),
    )
    const currentSite = siteRef.current
    const nextLogoSite: Site = {
      ...currentSite,
      logo: spec,
      textOverrides: { ...currentSite.textOverrides, brand: spec.text, 'footer-brand': spec.text },
    }
    commitSite(
      nextLogoSite,
      `Applied logo ${choice}: ${spec.name}`,
      'Logo',
      `Applied option ${choice} (${spec.name}) for ${spec.text}.`,
    )
    triggerAbSpotlight(`Logo ${choice}: ${spec.name}`, currentSite, nextLogoSite)
    setMessages(prev => [
      ...prev,
      {
        prompt: `Use logo ${choice} (${spec.name})`,
        reply: `Applied ${spec.name} to your header and footer. You can still switch options above or roll back anytime in History.`,
        followUps: getFollowUpsForLogoChoice(spec.accent),
      },
    ])
  }

  function handleNextLogoPair(msgIndex: number) {
    setWavePulse(p => p + 1)
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.logoTest
          ? { ...m, logoTest: { ...m.logoTest, batch: m.logoTest.batch + 1, selected: undefined } }
          : m,
      ),
    )
  }

  function handleUploadCustomLogo(file:File,signal:AbortSignal) {
    // A stale React callback must not adopt the newly signed-in account.
    if(signal.aborted||auth.currentUser!==authUser||selectedItemsRef.current.length!==0)return
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the current request to finish.');return}
    if (!file.type.startsWith('image/') && !/\.svg$/i.test(file.name)) {
      setNotice('Upload a PNG, JPG, WebP, or SVG logo file.')
      addLog('warning', 'Logo', `Unsupported logo file: ${file.name}.`)
      return
    }
    const live=():LogoUploadScope=>({owner:auth.currentUser,projectId:activeProjectIdRef.current,revision:currentRef.current,site:siteRef.current,selectionCount:selectedItemsRef.current.length,navigationEpoch:brandKitReviewSerial.current})
    const pinned=pinLogoUploadScope(live())
    if(!pinned)return
    const turn={projectId:pinned.projectId,owner:authUser?.uid??null,revision:pinned.revision}
    const reader=new FileReader()
    mediaTurnRef.current=turn;setMediaTurn(turn)
    const current=()=>mediaTurnRef.current===turn&&!activeRunMetaRef.current&&!localBuildLock.current&&currentLogoUploadScope(pinned,live(),signal)
    const finish=()=>{
      signal.removeEventListener('abort',cancel)
      if(mediaTurnRef.current===turn){mediaTurnRef.current=null;setMediaTurn(null)}
    }
    const cancel=()=>{if(reader.readyState===FileReader.LOADING)reader.abort();finish()}
    reader.onload=()=>{
      try{
        if(!current())return
        const src=String(reader.result),currentSite=pinned.site
        commitSite(
          {...currentSite,logo:{kind:'upload',src,fileName:file.name,text:currentSite.textOverrides.brand||'NORTHLINE'}},
          `Uploaded logo (${file.name})`,'Logo',`Replaced brand logo with ${file.name}.`,
        )
        setLogoStudioOpen(false)
        setMessages(prev=>[...prev,{
          prompt:`Upload custom logo: ${file.name}`,
          reply:`Placed ${file.name} in both the header and footer.`,
          followUps:getFollowUpsForLogoUpload(),
        }])
      }finally{finish()}
    }
    const failed=()=>{if(current())addLog('error','Logo',`Could not read ${file.name}.`);finish()}
    reader.onerror=failed
    reader.onabort=finish
    signal.addEventListener('abort',cancel,{once:true})
    try{reader.readAsDataURL(file)}catch{failed()}
  }

  function handleResetLogo() {
    const currentSite = siteRef.current
    commitSite({ ...currentSite, logo: null }, 'Reset brand logo', 'Logo', 'Restored default Northline mark.')
    setNotice('Restored default brand logo.')
  }

  function startAiImageTurn(imagePrompt: string, targetId: string, targetLabel: string, batch = 0, existingIndex?: number) {
    if(activeRunMetaRef.current||localBuildLock.current||mediaTurnRef.current){setNotice('Wait for the current request to finish.');return}
    const turn={projectId:activeProjectIdRef.current,owner:auth.currentUser?.uid??null,revision:currentRef.current}
    mediaTurnRef.current=turn;setMediaTurn(turn)
    const currentTurn=()=>mediaTurnRef.current===turn&&activeProjectIdRef.current===turn.projectId&&currentRef.current===turn.revision&&(auth.currentUser?.uid??null)===turn.owner
    const aspectRatio: '16:9' | '4:3' | '1:1' = targetId === 'hero-img' ? '16:9' : '4:3'
    const baseSnapshot = siteRef.current
    const baseVersionIdx = current

    let targetIndex = existingIndex
    if (targetIndex === undefined) {
      targetIndex = messages.length
      setMessages(prev => [
        ...prev,
        {
          prompt: imagePrompt,
          reply: `Checking whether image generation is available for ${targetLabel}. No image has been generated yet.`,
          target: targetLabel,
          siteSnapshot: baseSnapshot,
          versionIndex: baseVersionIdx,
          imageTest: {
            targetId,
            targetLabel,
            prompt: imagePrompt,
            aspectRatio,
            batch,
            loading: true,
          },
        },
      ])
    } else {
      setMessages(prev =>
        prev.map((m, idx) =>
          idx === targetIndex && m.imageTest
            ? {
                ...m,
                imageTest: { ...m.imageTest, batch, loading: true, error: undefined, selected: undefined },
              }
            : m,
        ),
      )
    }

    const msgIdx = targetIndex
    void requestAiImages({ prompt: imagePrompt, aspectRatio, batch })
      .then(result => {
        if(!currentTurn())return
        setMessages(prev =>
          prev.map((m, idx) =>
            idx === msgIdx && m.imageTest
              ? {
                  ...m,
                  imageTest: {
                    ...m.imageTest,
                    loading: false,
                    error: undefined,
                    a: result.a,
                    b: result.b,
                  },
                }
              : m,
          ),
        )
        addLog('info', 'AI Images', `Generated A/B images for ${targetLabel} (batch ${batch + 1}).`)
      })
      .catch(err => {
        if(!currentTurn())return
        const message = err instanceof Error ? err.message : 'Unable to generate AI images.'
        setMessages(prev =>
          prev.map((m, idx) =>
            idx === msgIdx && m.imageTest
              ? { ...m, imageTest: { ...m.imageTest, loading: false, error: message } }
              : m,
          ),
        )
        addLog('warning', 'AI Images', message)
      }).finally(()=>{if(mediaTurnRef.current===turn){mediaTurnRef.current=null;setMediaTurn(null)}})
  }

  function handleChooseAiImage(msgIndex: number, choice: 'A' | 'B', option: AiImageOption) {
    const msg = messages[msgIndex]
    if (!msg?.imageTest) return
    const { targetId, targetLabel } = msg.imageTest
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.imageTest ? { ...m, imageTest: { ...m.imageTest, selected: choice } } : m,
      ),
    )
    const currentSite = siteRef.current
    const nextImgSite: Site = {
      ...currentSite,
      mediaOverrides: {
        ...currentSite.mediaOverrides,
        [targetId]: { src: option.src, kind: 'image' },
      },
    }
    commitSite(nextImgSite, `Applied AI image ${choice} on ${targetLabel}`, 'AI Images')
    triggerAbSpotlight(`Image ${choice} on ${targetLabel}`, currentSite, nextImgSite)
  }

  function handleSwitchToCuratedVisual(msgIndex: number) {
    const msg = messages[msgIndex]
    if (!msg?.imageTest) return
    const { targetId, targetLabel } = msg.imageTest
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex
          ? {
              ...m,
              reply: `Switched to curated studio visuals for ${targetLabel}. Click an option to apply it or hit Show more.`,
              imageTest: undefined,
              visualTest: { targetId, targetLabel, batch: 0 },
            }
          : m,
      ),
    )
  }

  function handleChooseVisualPreset(msgIndex: number, choice: 'A' | 'B', preset: VisualPreset) {
    const msg = messages[msgIndex]
    if (!msg?.visualTest) return
    const { targetId } = msg.visualTest
    const src = imageUrls[preset.assetIndex] ?? imageUrls[0]
    setMessages(prev =>
      prev.map((m, idx) =>
        idx === msgIndex && m.visualTest ? { ...m, visualTest: { ...m.visualTest, selected: choice } } : m,
      ),
    )
    const currentSite = siteRef.current
    const nextVisualSite: Site = {
      ...currentSite,
      mediaOverrides: {
        ...currentSite.mediaOverrides,
        [targetId]: { src, kind: 'image' },
      },
      styles: {
        ...currentSite.styles,
        [targetId]: {
          ...(currentSite.styles[targetId] ?? {}),
          filter: preset.filter,
          objectFit: preset.objectFit,
        },
      },
    }
    commitSite(nextVisualSite, `Applied visual ${choice}: ${preset.title}`, 'Visuals')
    triggerAbSpotlight(`Visual ${choice}: ${preset.title}`, currentSite, nextVisualSite)
  }

  return {handleGenerateLogoPair,handleChooseLogo,handleNextLogoPair,handleUploadCustomLogo,handleResetLogo,startAiImageTurn,handleChooseAiImage,handleSwitchToCuratedVisual,handleChooseVisualPreset}
}
