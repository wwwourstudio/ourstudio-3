import {rankDojoSuggestions,type SuggestionRequest} from './neoComposerRank'
self.onmessage=(event:MessageEvent<SuggestionRequest>)=>{try{self.postMessage(rankDojoSuggestions(event.data))}catch{self.postMessage(null)}}
