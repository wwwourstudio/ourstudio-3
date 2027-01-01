import type {InspectorPanelContext} from './useInspectorModel'
import {SCROLL_OPTIONS,HOVER_OPTIONS,SHADER_OPTIONS,chipClass} from './presets'
import type {ShaderSpeed,ShaderTrigger} from '../../builderData'
import {ReviewedMotionPanel} from '../ReviewedMotionPanel'

type Props=Pick<InspectorPanelContext,'animState'|'draftShaderIntensity'|'motionScope'|'onPreviewAnimation'|'selected'|'setDraftShaderIntensity'|'site'|'tab'|'updateAnim'>

export function MotionPanel({animState,draftShaderIntensity,motionScope,onPreviewAnimation,selected,setDraftShaderIntensity,site,tab,updateAnim}:Props){
  return <>
        {tab === 'motion' && (
          <div className="space-y-3">
            {/* Scroll animations */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted/80">Scroll animation</span>
                {animState.scroll && animState.scroll !== 'none' && animState.scroll !== 'parallax' && animState.scroll !== 'genie-scroll' && animState.scroll !== 'scroll-video' && (
                  <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5">
                    {(['in-out', 'once'] as const).map(mode => (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={(animState.scrollMode || 'in-out') === mode}
                        onClick={() => updateAnim({ scrollMode: mode }, true)}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors duration-150 ${
                          (animState.scrollMode || 'in-out') === mode ? 'bg-white text-black' : 'text-muted/75 hover:text-white'
                        }`}
                      >
                        {mode === 'in-out' ? 'In / Out' : 'Once'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {SCROLL_OPTIONS.filter(opt=>opt.value==='genie-scroll'?((selected.kind==='media'&&selected.mediaKind!=='video')||(selected.id==='section-hero'&&site.mediaOverrides['hero-img']?.kind!=='video')):opt.value==='scroll-video'?((selected.kind==='media'&&selected.mediaKind==='video')||(selected.id==='section-hero'&&site.mediaOverrides['hero-img']?.kind==='video')):true).map(opt => {
                  const active = (animState.scroll || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateAnim({ scroll: opt.value, scrollMode: (opt.value==='genie-scroll'||opt.value==='scroll-video')?'in-out':animState.scrollMode || 'in-out' }, opt.value !== 'none'&&opt.value!=='genie-scroll'&&opt.value!=='scroll-video')}
                      className={chipClass(active)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Hover effects */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-muted/80">Hover effect</div>
              <div className="flex flex-wrap gap-1">
                {HOVER_OPTIONS.map(opt => {
                  const active = (animState.hover || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateAnim({ hover: opt.value })}
                      className={chipClass(active)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* WGSL Shader animations */}
            <div className="space-y-2 border-t border-white/[0.06] pt-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted/80">WGSL shader</span>
                {animState.shader && animState.shader !== 'none' && (
                  <div className="inline-flex items-center gap-0.5 rounded-md bg-white/[0.04] p-0.5">
                    {(['always', 'hover'] as ShaderTrigger[]).map(trigger => (
                      <button
                        key={trigger}
                        type="button"
                        aria-pressed={(animState.shaderTrigger || 'always') === trigger}
                        onClick={() => updateAnim({ shaderTrigger: trigger })}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize transition-colors duration-150 ${
                          (animState.shaderTrigger || 'always') === trigger ? 'bg-white text-black' : 'text-muted/75 hover:text-white'
                        }`}
                      >
                        {trigger}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {SHADER_OPTIONS.map(opt => {
                  const active = (animState.shader || 'none') === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        updateAnim({
                          shader: opt.value,
                          shaderTrigger: animState.shaderTrigger || (opt.value === 'ripple' || opt.value === 'water' ? 'hover' : 'always'),
                          shaderIntensity: animState.shaderIntensity ?? 0.65,
                          shaderSpeed: animState.shaderSpeed || 'medium',
                        })
                      }
                      className={chipClass(active)}
                    >
                      {opt.label}
                    </button>
                  )
                })}
              </div>
              {animState.shader && animState.shader !== 'none' && (
                <>
                  <label className="flex items-center gap-3">
                    <span className="w-12 shrink-0 text-[11px] text-muted/80">Strength</span>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={draftShaderIntensity}
                      onInput={e => {
                        const val = Number((e.target as HTMLInputElement).value)
                        setDraftShaderIntensity(val)
                        onPreviewAnimation(selected.id, { ...animState, shaderIntensity: val / 100 })
                      }}
                      onMouseUp={() => updateAnim({ shaderIntensity: draftShaderIntensity / 100 })}
                      onTouchEnd={() => updateAnim({ shaderIntensity: draftShaderIntensity / 100 })}
                      onKeyUp={() => updateAnim({ shaderIntensity: draftShaderIntensity / 100 })}
                      className="h-1 flex-1 cursor-pointer accent-white"
                    />
                    <span className="w-9 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">{draftShaderIntensity}%</span>
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-muted/80">Speed</span>
                    <div className="inline-flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
                      {(['slow', 'medium', 'fast'] as ShaderSpeed[]).map(speed => (
                        <button
                          key={speed}
                          type="button"
                          aria-pressed={(animState.shaderSpeed || 'medium') === speed}
                          onClick={() => updateAnim({ shaderSpeed: speed })}
                          className={`capitalize ${chipClass((animState.shaderSpeed || 'medium') === speed)}`}
                        >
                          {speed}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
            {motionScope && (
              <ReviewedMotionPanel
                ownerScope={motionScope.ownerScope}
                projectId={motionScope.projectId}
                revision={motionScope.revision}
                accent={site.accent}
                title={site.title}
              />
            )}
          </div>
        )}
  </>
}
