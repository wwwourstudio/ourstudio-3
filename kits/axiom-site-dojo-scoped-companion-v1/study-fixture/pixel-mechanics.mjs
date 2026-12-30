export const COLS=25,ROWS=6,ROW_ODDS=[.1,.2,.5,.7,1,1];
export const clamp=(v)=>Math.min(1,Math.max(0,v));
export function pixelWidth(progress,width){return Math.max(1,Math.min(width,Math.round(18+(width-18)*clamp(progress)**2.5)))}
export function scrollProgress(top,height){return clamp((height-top)/(height*.8))}
export function tiles(seed=3812){let s=seed>>>0;const rand=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);const cells=Array.from({length:COLS*ROWS},(_,id)=>({id,row:Math.floor(id/COLS),active:false,accent:false,threshold:rand()*.88}));for(const cell of cells)cell.active=rand()<ROW_ODDS[cell.row];const candidates=cells.filter(c=>c.row<4&&c.active).sort((a,b)=>a.threshold-b.threshold);for(const cell of candidates.slice(0,6))cell.accent=true;return cells}
export function tileBlend(cell,progress){return cell.active?clamp((progress-cell.threshold)/.12):0}
export function mix(a,b,t){return a.map((n,i)=>Math.round(n+(b[i]-n)*t))}
