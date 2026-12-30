import {proposeGoalPass,type GoalPassAction} from './localGoalPass'
self.onmessage=async(event:MessageEvent<{requestId:string;action:GoalPassAction}>)=>{const port=event.ports[0];if(!port)return;const {requestId,action}=event.data;try{port.postMessage({requestId,result:await proposeGoalPass(action)})}catch{port.postMessage({requestId,blocked:true})}finally{port.close()}}
