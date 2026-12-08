import {randomInt} from 'node:crypto';
export const NAMES=['Leo','Malcolm','Ramzay','Theo','Sandy','Kathy','Joy'];
export class DrawError extends Error{constructor(status,message){super(message);this.status=status;}}
export function freshDraw(){return {names:[...NAMES],assignments:{},claims:{},revision:1,generation:1};}
export function publicEvent(state){return {names:state.names,remainingCount:state.names.length-Object.keys(state.assignments).length,drawnCount:Object.keys(state.assignments).length,revision:state.revision,generation:state.generation||1};}
function canComplete(givers,recipients){if(!givers.length)return true;const [giver,...rest]=givers;return recipients.some((recipient,i)=>recipient!==giver&&canComplete(rest,recipients.filter((_,j)=>j!==i)));}
export function candidates(state,name){const givers=state.names.filter(n=>n!==name&&!Object.hasOwn(state.assignments,n)),remaining=state.names.filter(n=>!Object.values(state.assignments).includes(n));return remaining.filter(recipient=>recipient!==name&&canComplete(givers,remaining.filter(n=>n!==recipient)));}
export function myResult(state,claim){const name=Object.keys(state.claims).find(n=>state.claims[n]===claim);return name?{name,recipient:state.assignments[name]}:null;}
export function spin(state,name,claim,pick=randomInt){
 if(!state.names.includes(name))throw new DrawError(400,'Choose your name from the list.');
 const previous=myResult(state,claim);
 if(previous){if(previous.name!==name)throw new DrawError(409,'This browser has already drawn a name. Each person needs their own browser.');return previous;}
 if(Object.hasOwn(state.assignments,name))throw new DrawError(409,'This person has already spun. Choose only your own name.');
 const choices=candidates(state,name);if(!choices.length)throw new DrawError(409,'All names have been drawn.');
 const recipient=choices[pick(choices.length)];state.assignments[name]=recipient;state.claims[name]=claim;state.revision++;return {name,recipient};
}

export function resetDraw(state){return {...freshDraw(),revision:state.revision+1,generation:(state.generation||1)+1};}
