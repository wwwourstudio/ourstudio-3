import {useEffect,useState,type SetStateAction} from 'react'
/** Closing or switching workspace cannot carry an open drawer into another owner/site scope. */
export function useScopedHistory(scope:string){
 const [state,setState]=useState<{scope:string;open:boolean}|null>(null),open=state?.scope===scope&&state.open
 useEffect(()=>setState(previous=>previous?.scope!==scope?null:previous),[scope])
 const setOpen=(next:SetStateAction<boolean>)=>setState(previous=>({scope,open:typeof next==='function'?next(previous?.scope===scope&&previous.open):next}))
 return [open,setOpen] as const
}
