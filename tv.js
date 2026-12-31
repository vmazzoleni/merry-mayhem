import {midnightDisplay} from './midnight.js';
import {cinema,stayAwake} from './regia.js?v=100';
import {welcome,salone} from './salone.js?v=100';
const direct=cinema();stayAwake();
import {screenControl} from './screen.js?v=100';
import {ready,room,onValue,now} from './firebase.js?v=100';
import {$,avatar,cast,program,progress,stage,tick,fit} from './ui.js?v=100';
import {soundtrack} from './sound.js?v=100';
import {lang,tr} from './i18n.js?v=100';
function startTV(){
const code=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
const app=$('app'),say=m=>$('status').textContent=m;
let g={phase:'lobby'},players={},key='',l='it';
$('tools').innerHTML='<div id="sound"></div><button id="full">⛶ Fullscreen</button>';
const label=screenControl($('full'),$('status'),fit);
const music=soundtrack($('sound'),now);
let eventSettings={};
const paintClock=midnightDisplay(now,()=>eventSettings,()=>g,music);
let hide;
function revealTools(){
 document.body.classList.add('show-tools');
 clearTimeout(hide);
 hide=setTimeout(()=>document.body.classList.remove('show-tools'),4500);
}
for(const ev of ['keydown','pointermove','pointerdown','focusin'])document.addEventListener(ev,revealTools);
revealTools();
document.fonts?.ready.then(fit);
let night='',unwatch,work={};
function draw(){
 l=lang(g.lang);document.documentElement.lang=l;label();
 document.body.dataset.phase=g.phase;document.body.dataset.game=g.q?.type||'';
 const k=[g.id,g.indexKey,g.phase,l].join('/');
 if(night!==(g.night||'')){
  unwatch?.();work={};night=g.night||'';
  if(night)unwatch=onValue(room(code,'hotel/'+night+'/work'),ss=>{work=ss.val()||{};draw()},e=>say(e.message));
 }
 if(['hotel','tally','curtain','finished'].includes(g.phase)){
  app.innerHTML=salone(g,l,work);
 }else if(g.phase==='sealed'){app.innerHTML='✦ 407 ✦'}
 else if(g.phase==='lobby'){
  app.innerHTML=welcome(g,l,players,code);
 }else if(key!==k)app.innerHTML=stage(g,l);
 key=k;direct(g);
 if($('progress'))$('progress').innerHTML=progress(g,g.cast,l);
 tick(g,l,now());music.update(g);fit();
}
if(!/^[A-Z]{4}$/.test(code))say('Codice non valido / Invalid code');
else{
 const watch=(p,fn)=>onValue(room(code,p),s=>fn(s.val()),e=>say(e.message));
 watch('meta',v=>say(v?'':'V10 · Stanza inesistente / Room not found'));
 watch('players',v=>{players=v||{};if(g.phase==='lobby')draw()});
 watch('audio',v=>{eventSettings=v||{};music.settings(eventSettings);paintClock()});
 watch('state',v=>{g=v||{phase:'lobby'};if(v)window.clearTimeout(window.tvTimeout);draw()});
 const seen={};
 watch('reactions',v=>{
  for(const [id,r] of Object.entries(v||{})){
   if(seen[id]===r.at||now()-r.at>5000)continue;
   seen[id]=r.at;
   const node=document.createElement('div');node.className='float';
   const p=g.cast?.[id]||players[id];
   if(!p)continue;
   node.innerHTML=avatar(p,l);
   const em=document.createElement('span');em.textContent=r.emoji;node.append(em);
   node.setAttribute('aria-label',p.name+' '+r.emoji);
   node.style.left=(6+Math.random()*76)+'%';
   document.body.append(node);setTimeout(()=>node.remove(),3200);
  }
 });
 setInterval(()=>{tick(g,l,now());music.update(g)},100);
 window.addEventListener('resize',fit);
 document.fonts?.addEventListener?.('loadingdone',fit);
}
}
ready.then(startTV).catch(e=>{clearTimeout(window.tvTimeout);document.getElementById('status').textContent='V10 · Accesso Firebase · '+e.message});
