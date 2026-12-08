import {API_URL} from './config.js';
const $=s=>document.querySelector(s),key='rainers-santa-key-v1';
let token,storageOK=true;try{token=localStorage.getItem(key);if(!/^[a-f0-9]{64}$/.test(token||'')){token=Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');localStorage.setItem(key,token);}}catch{storageOK=false;}
let event,result=null,spinning=false,secretVisible=true,ready=false,pollTimer,wheelNames=[],rotating,spinEpoch=0,resetting=false;
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,data){const response=await fetch(API_URL+path,{method:data?'POST':'GET',headers:{Authorization:`Bearer ${token}`,...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined,credentials:'omit',signal:AbortSignal.timeout(20000)});const value=await response.json();if(!response.ok)throw new Error(value.error||'We couldn’t connect. Please try again.');return value;}
function accept(next){
 if(event&&next.revision<event.revision)return false;
 const restarted=event&&(next.generation||1)!==(event.generation||1);event=next;
 if(restarted){spinEpoch++;rotating?.cancel();rotating=null;spinning=false;result=null;secretVisible=true;ready=true;$('#person').value='';$('#wheel-stage').classList.remove('is-spinning');$('#spin span').textContent='Spin the wheel';$('#message').textContent='The draw has been reset. Choose your name to spin again.';}
 return true;
}
function drawWheel(names){
 wheelNames=[...names];const colors=['#a62f3d','#e7eadf','#173f35','#e9bf79','#7b2332','#cad9c7','#31604c'];
 const sectors=names.length?names.map((name,i)=>{const step=360/names.length,start=i*step-90,end=start+step,mid=(start+end)/2,r=184,p=a=>[r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)];const [x,y]=p(start),[x2,y2]=p(end),tx=117*Math.cos(mid*Math.PI/180),ty=117*Math.sin(mid*Math.PI/180),color=colors[i%colors.length],ink=[1,3,5].includes(i%colors.length)?'#173f35':'#fffdf6';return `${names.length===1?`<circle r="184" fill="${color}"/>`:`<path d="M0 0 L${x} ${y} A${r} ${r} 0 ${step>180?1:0} 1 ${x2} ${y2}Z" fill="${color}" stroke="#fffdf6" stroke-width="1.3"/>`}<text x="${names.length===1?0:tx}" y="${names.length===1?-115:ty}" fill="${ink}" text-anchor="middle" dominant-baseline="middle" transform="rotate(${names.length===1?0:mid+90} ${names.length===1?0:tx} ${names.length===1?-115:ty})">${escape(name)}</text>`;}).join(''):'<circle r="184" fill="#e3e9df"/><text x="0" y="-105" text-anchor="middle" fill="#173f35">All wrapped up</text>';
 $('#wheel-disc').innerHTML=`<svg viewBox="-200 -200 400 400" role="img" aria-label="${names.length?`Wheel with ${names.map(escape).join(', ')}`:'All recipients have been drawn'}"><circle r="195" fill="#fffdf6" stroke="#d5bb86" stroke-width="1"/>${sectors}<circle r="184" fill="none" stroke="#173f35" stroke-opacity=".08"/></svg>`;
}
function render(){
 if(!event||spinning)return;
 const chosen=$('#person').value;
 $('#person').innerHTML='<option value="">Select your name</option>'+event.names.map(name=>`<option value="${escape(name)}" ${event.drawn.includes(name)?'disabled':''}>${escape(name)}${event.drawn.includes(name)?' · already spun':''}</option>`).join('');
 if(chosen&&!event.drawn.includes(chosen))$('#person').value=chosen;
 $('#person').disabled=!ready||!!result;
 $('#spin').disabled=!ready||!storageOK||!$('#person').value||!!result;
 $('#choose-panel').hidden=!!result;$('#result-panel').hidden=!result;
 $('#family-list').innerHTML=event.names.map(name=>`<span class="family-person ${event.drawn.includes(name)?'has-spun':''}">${event.drawn.includes(name)?'<span class="check" aria-hidden="true">✓</span>':'<span class="person-star" aria-hidden="true">✧</span>'}${escape(name)}<span class="sr-only">${event.drawn.includes(name)?' has spun':' has not spun'}</span></span>`).join('');
 $('#progress').textContent=`${event.drawn.length} of ${event.names.length} have spun`;
 const names=event.remaining.filter(name=>result||name!==$('#person').value);drawWheel(names);
 $('#wheel-label').textContent=event.remaining.length?'THE CHRISTMAS LIST':'ALL WRAPPED UP';
 $('#wheel-hint').textContent=!event.remaining.length?'Every Santa has a secret. Let the gifting begin.':result?`${event.remaining.length} ${event.remaining.length===1?'name':'names'} still in the draw.`:$('#person').value?'Your own name sits this one out.':'A name, a spin, a little Christmas magic.';
 if(result){$('#giver-label').textContent=`${result.name.toUpperCase()}, YOUR CHRISTMAS MISSION`;
  $('#recipient').textContent=secretVisible?result.recipient:'•••••';$('#recipient').classList.toggle('concealed',!secretVisible);$('#toggle-secret').textContent=secretVisible?'Hide my name':'Show my name';$('#result-heading').textContent=secretVisible?'You’re gifting to…':'Your secret is safe.';$('#result-note').textContent=secretVisible?'Keep it a secret. Make it a good one.':'Just for your eyes, Santa.';
 }
 if(!event.remaining.length&&!result){$('#message').textContent='Everyone has spun. Merry Christmas!';$('#person').disabled=true;}
}
async function connect(){
 clearTimeout(pollTimer);$('#retry').hidden=true;$('#message').textContent='Connecting to the Christmas list…';ready=false;
 if(!storageOK){$('#message').textContent='Allow browser storage before spinning, so you can return to your result.';return;}
 try{const data=await api('/me');if(accept(data.event))result=data.result;ready=true;$('#message').textContent='';render();pollTimer=setTimeout(poll,6000);}catch(error){$('#message').textContent=error.message;$('#retry').hidden=false;}
}
async function poll(){
 try{if(!document.hidden){const data=await api('/event');accept(data.event);render();}}catch{}finally{pollTimer=setTimeout(poll,6000);}
}
async function spin(){
 const name=$('#person').value;if(spinning||result||!ready||!name||!storageOK)return;
 spinning=true;$('#spin').disabled=true;$('#person').disabled=true;$('#spin span').textContent='Finding your Christmas secret…';$('#message').textContent='';$('#retry').hidden=true;
 const before=[...wheelNames],epoch=spinEpoch,generation=event.generation||1;
 try{
  const data=await api('/spin',{name,generation});if(epoch!==spinEpoch||!accept(data.event))return;
  const index=before.indexOf(data.result.recipient);if(index<0)throw Error('Your result is saved. Reconnect to reveal it.');
  const step=360/before.length,target=before.length===1?360*6:360*6+(360-((index+.5)*step)%360);
  $('#spin span').textContent='A little Christmas magic…';$('#wheel-stage').classList.add('is-spinning');
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){rotating=$('#wheel-disc').animate([{transform:'rotate(0deg)'},{transform:`rotate(${target}deg)`}],{duration:4400,easing:'cubic-bezier(.12,.72,.15,1)',fill:'forwards'});await rotating.finished;await new Promise(r=>setTimeout(r,450));}
  if(epoch!==spinEpoch)return;result=data.result;secretVisible=true;$('#message').textContent='';
 }catch(error){
  if(epoch!==spinEpoch)return;
  // A timeout can happen after the server commits. Recover the same result, never reroll.
  try{const saved=await api('/me');if(!accept(saved.event))return;if(saved.result){result=saved.result;secretVisible=true;}else $('#message').textContent=error.message;}catch{$('#message').textContent='Connection interrupted. Reconnect to check your saved result before trying again.';ready=false;$('#retry').hidden=false;}
 }finally{if(epoch===spinEpoch){rotating?.cancel();rotating=null;spinning=false;$('#wheel-stage').classList.remove('is-spinning');$('#spin span').textContent='Spin the wheel';}render();}
}
$('#person').addEventListener('change',()=>{if(!spinning){$('#message').textContent='';render();}});$('#spin').addEventListener('click',spin);$('#toggle-secret').addEventListener('click',()=>{secretVisible=!secretVisible;render();});$('#retry').addEventListener('click',connect);$('#about-open').addEventListener('click',()=>$('#about').showModal());$('#about-close').addEventListener('click',()=>$('#about').close());document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!spinning){clearTimeout(pollTimer);if(ready)poll();else connect();}});connect();

$('#reset-open').addEventListener('click',()=>{$('#reset-error').textContent='';$('#reset-password').value='';$('#reset-dialog').showModal();$('#reset-password').focus();});
$('#reset-close').addEventListener('click',()=>{if(!resetting)$('#reset-dialog').close();});
$('#reset-dialog').addEventListener('close',()=>{$('#reset-password').value='';});
$('#reset-dialog').addEventListener('cancel',e=>{if(resetting)e.preventDefault();});
$('#reset-form').addEventListener('submit',async e=>{
 e.preventDefault();if(resetting||!event)return;
 resetting=true;const generation=event.generation||1;$('#reset-confirm').disabled=true;$('#reset-close').disabled=true;$('#reset-password').disabled=true;$('#reset-error').textContent='';$('#reset-confirm').textContent='Resetting…';
 try{const data=await api('/reset',{password:$('#reset-password').value,generation});accept(data.event);render();$('#reset-dialog').close();}
 catch(error){
  // Check for a committed reset after a lost response; never submit a second reset automatically.
  try{const current=await api('/event');accept(current.event);render();if((current.event.generation||1)>generation){$('#reset-dialog').close();}else $('#reset-error').textContent=error.message;}
  catch{$('#reset-error').textContent=error.message;}
 }finally{resetting=false;$('#reset-confirm').disabled=false;$('#reset-close').disabled=false;$('#reset-password').disabled=false;$('#reset-password').value='';$('#reset-confirm').textContent='Reset all draws';}
});
