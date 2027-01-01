import type {InspectorPanelContext} from './useInspectorModel'
import type {ElementAnimation} from '../../builderData'
import {MediaStudioPanel} from '../../MediaStudioPanel'

type Props=Pick<InspectorPanelContext,'imageUrls'|'isMedia'|'mediaTargetId'|'onCommitStyle'|'onMediaFile'|'onMediaUrl'|'onPreviewAnimation'|'onRequestImageEdit'|'onRequestImagePair'|'requestedMediaTab'|'requestedTab'|'requestedTabToken'|'selected'|'site'|'sourceEdit'|'tab'>

export function MediaContentPanel({imageUrls,isMedia,mediaTargetId,onCommitStyle,onMediaFile,onMediaUrl,onPreviewAnimation,onRequestImageEdit,onRequestImagePair,requestedMediaTab,requestedTab,requestedTabToken,selected,site,sourceEdit,tab}:Props){
  return <>
        {!sourceEdit&&tab === 'content' && (isMedia || selected.id === 'section-hero') && (
          <MediaStudioPanel
            mediaTargetId={mediaTargetId}
            currentSrc={site.mediaOverrides[mediaTargetId]?.src || selected.src || imageUrls[0] || ''}
            currentKind={site.mediaOverrides[mediaTargetId]?.kind || selected.mediaKind || 'image'}
            imageUrls={imageUrls}
            requestedTab={requestedMediaTab}
            requestedTabToken={requestedTabToken}
            onMediaFile={onMediaFile}
            onMediaUrl={onMediaUrl}
            onRequestImageEdit={onRequestImageEdit?(prompt)=>onRequestImageEdit(mediaTargetId,prompt):undefined}
            onRequestImagePair={
              onRequestImagePair
                ? (prompt, aspectRatio) => onRequestImagePair(mediaTargetId, prompt, aspectRatio)
                : undefined
            }
            onApplyMotionLoop={(id, animPatch) => {
              const prevAnim = site.styles[id]?.animation ?? {}
              const nextAnim: ElementAnimation = { ...prevAnim, ...animPatch }
              onPreviewAnimation(id, nextAnim)
              onCommitStyle(id, { animation: nextAnim }, selected.label)
            }}
          />
        )}
  </>
}
