import {sample,validate} from './storyboard.mjs';
const raw=process.argv[2];
if(process.argv.length!==3||typeof raw!=='string'||raw.length>256)throw Error('bounded recipe only');
const recipe=validate(JSON.parse(raw));
const geometries=[[-120,120,480],[180,120,480],[480,120,480]];
console.log(JSON.stringify(geometries.flatMap(g=>[false,true].map(reduced=>sample(recipe,...g,0,1,reduced)))));
