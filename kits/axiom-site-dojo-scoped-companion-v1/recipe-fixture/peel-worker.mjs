import {create,begin,move,finish,cancel,keyboard,restore} from './peel-engine.mjs';
if(process.argv.length!==2)throw Error('No arguments permitted');
const s=create('paper');
const steps=[finish(move(begin(s,.1,.1,0),.2,.2)),finish(move(begin(s,.1,.1,0),.95,.95)),cancel(move(begin(s,.1,.1,0),.95,.95)),keyboard(s,0),restore(keyboard(s,0),0)];
console.log(JSON.stringify(steps.map(({removed,progress})=>({removed,progress}))));
