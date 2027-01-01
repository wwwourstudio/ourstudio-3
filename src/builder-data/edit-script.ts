import {editBootstrap} from './edit-bootstrap'
import {editSurfaceAndAncestry} from './edit-surface-and-ancestry'
import {editBreadcrumb} from './edit-breadcrumb'
import {editOverlay} from './edit-overlay'
import {editPointerGeometry} from './edit-pointer-geometry'
import {editSelectionEvents} from './edit-selection-events'
import {editTextReorderContext} from './edit-text-reorder-context'
import {editMessageBridge} from './edit-message-bridge'

export function editScript(selectedIdsInput: string[], initialEnabled = true) {
  const safeSelected = JSON.stringify(selectedIdsInput)
  return editBootstrap(safeSelected,initialEnabled) + editSurfaceAndAncestry + editBreadcrumb + editOverlay + editPointerGeometry + editSelectionEvents + editTextReorderContext + editMessageBridge
}
