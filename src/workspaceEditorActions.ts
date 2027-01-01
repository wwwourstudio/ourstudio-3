import {workspaceElementSelectionActions} from './workspaceElementSelectionActions'
import {workspaceElementMutationActions} from './workspaceElementMutationActions'

type SelectionScope=Parameters<typeof workspaceElementSelectionActions>[0]
type MutationScope=Parameters<typeof workspaceElementMutationActions>[0]

/** One shared ordinary editor action surface. Keep exact selection operations and
 * scoped mutation handlers separate internally; share the workspace commit port. */
export function workspaceEditorActions(scope:SelectionScope & Omit<MutationScope,'patchSelectedItem'>){
  const selection=workspaceElementSelectionActions(scope)
  const mutation=workspaceElementMutationActions({...scope,patchSelectedItem:selection.patchSelectedItem})
  return {...selection,...mutation}
}
