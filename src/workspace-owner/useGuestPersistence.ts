import {useEffect,useRef,useState,type Dispatch,type SetStateAction,type RefObject} from 'react'
import type {User} from 'firebase/auth'
import {auth,firebaseTarget} from '../firebase'
import {type Site,type Version,type Message,type LogLevel,type SelectedElement} from '../builderData'
import {type ProjectRecord,isEmptyPlanningProject,saveProjectsState} from '../projectStorage'
import type {SavedElementStyle} from '../EditInspector'
type Setter<T>=Dispatch<SetStateAction<T>>
type Scope={guest:boolean;guestInventoryUnavailable:boolean;activeProjectId:string;versions:Version[];current:number;messages:Message[];setProjects:Setter<ProjectRecord[]>;setNotice:Setter<string>;formatTime:()=>string}
export function useGuestPersistence({guest,guestInventoryUnavailable,activeProjectId,versions,current,messages,setProjects,setNotice,formatTime}:Scope){
  function persistGuestProjects(next: ProjectRecord[], id: string) {
    if (!guest || auth.currentUser || guestInventoryUnavailable) return
    if (!saveProjectsState(next, id)) setNotice('Local storage is full. Export a private project backup before closing.')
  }
  function persistGuestStyles(styles: SavedElementStyle[]) {
    if (guest && !auth.currentUser) window.localStorage.setItem('ourstudio.guest.savedElementStyles.v2', JSON.stringify(styles))
  }

  // Sync active project state into the private workspace; persist locally only for guests
  useEffect(() => {
    setProjects(prev => {
      const next = prev.map(p =>
        p.id === activeProjectId
          ? { ...p, versions, current, messages, updatedAt: formatTime() }
          : p,
      )
      persistGuestProjects(next, activeProjectId)
      return next
    })
  }, [versions, current, messages, activeProjectId])

  return {persistGuestProjects,persistGuestStyles}
}
