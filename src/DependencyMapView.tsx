import type {DependencyMapViewProps} from './dependency-map-view/types'
import {useDependencyMapController} from './dependency-map-view/controller'
import {MapToolbar} from './dependency-map-view/toolbar'
import {MapNavigation} from './dependency-map-view/navigation'
import {MapBody} from './dependency-map-view/body'

export function DependencyMapView(props:DependencyMapViewProps){
 const controller=useDependencyMapController(props)
 return (
    <div data-dependency-map="true" className="os-fade-in relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-shell shadow-[0_12px_45px_#0007] [container-type:inline-size]">
      <MapToolbar props={props} controller={controller}/>
      <MapNavigation props={props} controller={controller}/>
      <MapBody props={props} controller={controller}/>
    </div>
  )
}
