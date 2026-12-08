import test from 'node:test';import assert from 'node:assert/strict';import {NAMES,freshDraw,publicEvent,candidates,myResult,spin,resetDraw} from '../draw.js';
test('fresh event has exactly the seven requested names and no private data',()=>{const e=publicEvent(freshDraw());assert.deepEqual(e.names,['Leo','Malcolm','Ramzay','Theo','Sandy','Kathy','Joy']);assert.equal(e.remainingCount,7);assert.equal(e.drawnCount,0);assert(!('claims'in e));assert(!('assignments'in e));});
test('every possible permitted draw in a fixed giver order finishes without duplicates or self draws',()=>{
 let completions=0;
 function visit(state,index){if(index===7){assert.equal(new Set(Object.values(state.assignments)).size,7);for(const name of NAMES)assert.notEqual(state.assignments[name],name);completions++;return;}
  const name=NAMES[index];const choices=candidates(state,name);assert(choices.length);
  for(let i=0;i<choices.length;i++){const copy=structuredClone(state);spin(copy,name,'claim-'+name,()=>i);visit(copy,index+1);}
 }
 visit(freshDraw(),0);assert.equal(completions,1854);
});
test('arbitrary giver orders complete without leaving the last person their own name',()=>{
 for(let run=0;run<400;run++){const state=freshDraw(),order=[...NAMES].sort(()=>Math.random()-.5);for(const name of order){const result=spin(state,name,'claim-'+name);assert.notEqual(result.name,result.recipient);}assert.equal(new Set(Object.values(state.assignments)).size,7);}
});
test('one giver and one browser can draw only once; matching retries and recovery return same result',()=>{
 const state=freshDraw(),r=spin(state,'Leo','private-key',()=>0),before=JSON.stringify(state);assert.deepEqual(spin(state,'Leo','private-key'),r);assert.deepEqual(myResult(state,'private-key'),r);assert.equal(myResult(state,'outsider'),null);assert.throws(()=>spin(state,'Leo','other-key'),{status:409});assert.throws(()=>spin(state,'Kathy','private-key'),{status:409});assert.throws(()=>spin(state,'Nino','other-key'),{status:400});assert.equal(JSON.stringify(state),before);
});
test('a recipient is removed but can still draw as a giver',()=>{
 const state=freshDraw(),r=spin(state,'Leo','key-Leo',()=>0);assert(!candidates(state,'Joy').includes(r.recipient));assert(!Object.hasOwn(state.assignments,r.recipient));const other=spin(state,r.recipient,'key-'+r.recipient);assert.notEqual(other.recipient,r.recipient);
});
test('last draw avoids self-match trap',()=>{const state=freshDraw();state.names=['Leo','Joy','Kathy'];assert.deepEqual(candidates(state,'Leo').sort(),['Joy','Kathy']);spin(state,'Leo','leo',()=>0);const next=candidates(state,'Joy');assert.equal(next.length,1);assert.equal(next[0],'Kathy');spin(state,'Joy','joy');assert.equal(spin(state,'Kathy','kathy').recipient,'Leo');});


test('reset clears every result and claim, advances version, and unlocks the same browser',()=>{
 const state=freshDraw();spin(state,'Leo','same-browser');spin(state,'Joy','other-browser');const before=JSON.stringify(state),next=resetDraw(state);
 assert.equal(next.revision,state.revision+1);assert.equal(next.generation,2);assert.equal(publicEvent(next).remainingCount,7);assert.equal(publicEvent(next).drawnCount,0);assert.equal(myResult(next,'same-browser'),null);assert.equal(JSON.stringify(state),before);assert.equal(spin(next,'Leo','same-browser').name,'Leo');
 const legacy=freshDraw();delete legacy.generation;assert.equal(resetDraw(legacy).generation,2);
});


test('public state cannot distinguish which giver or recipient was drawn',()=>{
 const first=freshDraw(),second=freshDraw();spin(first,'Leo','secret-1',()=>0);spin(second,'Joy','secret-2',()=>0);
 assert.notDeepEqual(first.assignments,second.assignments);assert.deepEqual(publicEvent(first),publicEvent(second));
 assert.deepEqual(Object.keys(publicEvent(first)).sort(),['drawnCount','generation','names','remainingCount','revision']);
 assert.deepEqual(publicEvent(first).names,NAMES);assert.equal(publicEvent(first).drawnCount,1);assert.equal(publicEvent(first).remainingCount,6);
});
