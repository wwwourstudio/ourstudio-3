import type {ReactNode,ComponentProps} from 'react'
import {WorkspacePreviewToolbar} from './WorkspacePreviewToolbar'
import {WaveguideBackground} from '../WaveguideBackground'
import type {useWorkspaceRouteEntrance} from '../useWorkspaceRouteEntrance'

type ToolbarProps=ComponentProps<typeof WorkspacePreviewToolbar>
type Props={
 privateAdminActive:boolean;hasDraft:boolean;drawerView:'logs'|'map';toolbarProps:ToolbarProps
 staticGutter:boolean;routeScene:ReturnType<typeof useWorkspaceRouteEntrance>['routeScene'];wavePulse:number;routeParticleKey:number
 content:ReactNode;map:ReactNode;diagnostics:ReactNode
}
/** Shared visual editor surface and map transition. No project identity or
 * source operations are inferred here; all slots and controls are supplied by
 * the workspace's existing authorized scope. */
export function WorkspacePreviewRegion({privateAdminActive,hasDraft,drawerView,toolbarProps,staticGutter,routeScene,wavePulse,routeParticleKey,content,map,diagnostics}:Props){
 return <>
  <div className="relative min-h-0 flex-1 overflow-clip">
    <div
      aria-hidden={!privateAdminActive&&drawerView === 'map'}
      inert={!privateAdminActive&&drawerView === 'map'}
      className={`absolute inset-0 flex min-h-0 flex-col transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        !privateAdminActive&&drawerView === 'map'
          ? 'pointer-events-none scale-[0.985] opacity-0'
          : 'pointer-events-auto scale-100 opacity-100'
      }`}
    >
      {(privateAdminActive||hasDraft) && <WorkspacePreviewToolbar {...toolbarProps}/>}
      <div className="relative flex min-h-0 flex-1 justify-center overflow-clip bg-panel p-2 sm:p-4 xl:p-5">
        {/* Protected homepage already renders the same moving field. Preserve its static surrounding gutter. */}
        {staticGutter?<div aria-hidden="true" data-system-static-gutter className="pointer-events-none absolute inset-0 bg-[#101012]" style={{backgroundImage:'radial-gradient(circle at center,rgba(110,110,110,.35) 0 1px,transparent 1.3px)',backgroundSize:'22px 22px'}}/>:<WaveguideBackground pulseKey={wavePulse+routeParticleKey} active={routeScene!=='loading'} interactive={routeScene==='settled'} background="#101012" />}
        {content}
      </div>
    </div>
    {!privateAdminActive&&map}
  </div>
  {diagnostics}
 </>
}
