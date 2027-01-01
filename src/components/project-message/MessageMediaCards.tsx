import type {CardProps} from './types'
import {LogoABCard} from '../../LogoABCard'
import {ImageABCard} from '../../ImageABCard'
import {VisualABCard} from '../../VisualABCard'
import {ChangeABCard} from '../../ChangeABCard'
import {computeVariantDiff} from '../../abDiff'
import {extractVariantVisualPreview} from '../../abScope'
import {verifySavedPreviewPair} from '../../initialPreviewVerifier'
export function MessageMediaCards({message,i,scope}:CardProps){
  const {site,handleChooseLogo,handleNextLogoPair,setNotice,addLog,handleChooseAiImage,startAiImageTurn,handleSwitchToCuratedVisual,applyMediaFile,imageUrls,handleChooseVisualPreset,setMessages,current,graphPairFocus,activeProjectId,cancelGraphPair,previewGraphPair,activeProjectIdRef,currentRef,setHoverPreviewSite,setMobilePanel,handleChooseAB,rollbackToVersion}=scope
  return <>
                {message.logoTest && (
                  <LogoABCard
                    request={message.logoTest.request}
                    batch={message.logoTest.batch}
                    selected={message.logoTest.selected}
                    headerBg={site.styles.header?.backgroundColor || '#111512'}
                    onChoose={(choice, spec) => handleChooseLogo(i, choice, spec)}
                    onNextPair={() => handleNextLogoPair(i)}
                    onExportStatus={msg => {
                      setNotice(msg)
                      addLog('info', 'Logo', msg)
                    }}
                  />
                )}
                {message.imageTest && (
                  <ImageABCard
                    state={message.imageTest}
                    onChoose={(choice, opt) => handleChooseAiImage(i, choice, opt)}
                    onShowMore={() => {
                      if (!message.imageTest) return
                      startAiImageTurn(
                        message.imageTest.prompt,
                        message.imageTest.targetId,
                        message.imageTest.targetLabel,
                        message.imageTest.batch + 1,
                        i,
                      )
                    }}
                    onRetry={() => {
                      if (!message.imageTest) return
                      startAiImageTurn(
                        message.imageTest.prompt,
                        message.imageTest.targetId,
                        message.imageTest.targetLabel,
                        message.imageTest.batch,
                        i,
                      )
                    }}
                    onFallbackCurated={() => handleSwitchToCuratedVisual(i)}
                    onUploadFile={file => {
                      if (message.imageTest) applyMediaFile(message.imageTest.targetId, file)
                    }}
                  />
                )}
                {message.visualTest && (
                  <VisualABCard
                    targetLabel={message.visualTest.targetLabel}
                    batch={message.visualTest.batch}
                    selected={message.visualTest.selected}
                    imageUrls={imageUrls}
                    onChoose={(choice, preset) => handleChooseVisualPreset(i, choice, preset)}
                    onShowMore={() =>
                      setMessages(prev =>
                        prev.map((m, idx) =>
                          idx === i && m.visualTest
                            ? { ...m, visualTest: { ...m.visualTest, batch: m.visualTest.batch + 1, selected: undefined } }
                            : m,
                        ),
                      )
                    }
                    onUploadFile={file => {
                      if (message.visualTest) applyMediaFile(message.visualTest.targetId, file)
                    }}
                  />
                )}
                {message.abChoices && (
                  <ChangeABCard
                    selected={message.abChoices.selected}
                    mode={message.abChoices.kind === 'local-edit' ? 'local-edit' : message.abChoices.kind === 'local-preview' ? 'local-preview' : message.abChoices.kind === 'homepage' ? 'homepage' : 'edit'}
                    locked={Boolean(message.abChoices.locked||message.abChoices.kind==='local-edit'&&message.versionIndex!==current)}
                    cancelled={Boolean(message.abChoices.cancelled||message.abChoices.kind==='local-edit'&&!message.abChoices.locked&&message.versionIndex!==current)}
                    previewChoice={message.abChoices.kind==='local-edit'&&graphPairFocus?.project===activeProjectId&&graphPairFocus.version===current&&graphPairFocus.index===i?graphPairFocus.choice:undefined}
                    onCancel={message.abChoices.kind==='local-edit'?()=>cancelGraphPair(i):undefined}
                    scopeLabel={
                      message.abChoices.scope?.sectionLabel ||
                      (message.abChoices.kind === 'homepage' ? 'App Core · Home' : undefined)
                    }
                    a={{
                      ...message.abChoices.a,
                      diff: computeVariantDiff(message.abChoices.a.site, message.abChoices.b.site),
                      visual: extractVariantVisualPreview(message.abChoices.a.site, message.abChoices.scope),
                    }}
                    b={{
                      ...message.abChoices.b,
                      diff: computeVariantDiff(message.abChoices.b.site, message.abChoices.a.site),
                      visual: extractVariantVisualPreview(message.abChoices.b.site, message.abChoices.scope),
                    }}
                    onPreview={message.abChoices.kind==='local-edit'?choice=>previewGraphPair(i,choice):message.abChoices.kind==='local-preview'&&!message.abChoices.locked&&message.versionIndex===current?choice=>{
                      if(message.localPreviewExecution?.projectId===activeProjectIdRef.current&&message.versionIndex===currentRef.current&&message.abChoices&&verifySavedPreviewPair(message.prompt,message.abChoices.a.site,message.abChoices.b.site)){
                        setHoverPreviewSite(choice?(choice==='A'?message.abChoices.a.site:message.abChoices.b.site):null)
                        if(choice)setMobilePanel('preview')
                      }
                    }:undefined}
                    onSelect={choice => handleChooseAB(i, choice)}
                  />
                )}
                {message.deletedModule && (
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] ring-1 ring-white/[0.09]">
                    <span className="text-muted tabular-nums">
                      Removed <strong className="text-white">{message.deletedModule.name}</strong> ({message.deletedModule.dependencyCount} deps)
                    </span>
                    <button
                      type="button"
                      onClick={() => rollbackToVersion(message.deletedModule!.undoVersionIndex)}
                      className="rounded-md bg-white px-2.5 py-1 text-[10px] font-semibold text-black hover:bg-white/90"
                    >
                      Undo
                    </button>
                  </div>
                )}
  </>
}
