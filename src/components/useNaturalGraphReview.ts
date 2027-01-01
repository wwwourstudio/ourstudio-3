import {useState} from 'react'
import type {NaturalGraphReviewCard} from '../naturalGraphPlanner'
/** Reviews are ephemeral; persisted transcript text never re-enables approval. */
export function useNaturalGraphReview(uid:string|undefined,revision:number|undefined){
 const [review,setReview]=useState<{owner:string;digest:string;revision:number}|null>(null)
 return {close:()=>setReview(null),open:(plan:NaturalGraphReviewCard)=>{if(uid)setReview({owner:uid,digest:plan.digest,revision:plan.revision})},active:(plan:NaturalGraphReviewCard)=>Boolean(review&&review.owner===uid&&review.digest===plan.digest),stale:(plan:NaturalGraphReviewCard)=>Boolean(review&&review.owner===uid&&review.digest===plan.digest&&revision!==undefined&&revision!==plan.revision)}
}
