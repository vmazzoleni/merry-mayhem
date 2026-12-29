import {hotelStage} from './hotel.js?v=90';
import {screenControl} from './screen.js?v=90';
import {room,onValue,now} from './firebase.js?v=90';
import {$,avatar,cast,program,progress,stage,tick,fit} from './ui.js?v=90';
import {soundtrack} from './sound.js?v=90';
import {lang,tr} from './i18n.js?v=90';
const code=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
const app=$('app'),say=m=>$('status').textContent=m;
let g={phase:'lobby'},players={},key='',l='it';
$('tools').innerHTML='<div id="sound"></div><button id="full">⛶ Fullscreen</button>';
const label=screenControl($('full'),$('status'),fit);
const music=soundtrack($('sound'),now);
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
  app.innerHTML=hotelStage(g,l,work);
 }else if(g.phase==='sealed'){app.innerHTML='✦ 407 ✦'}
 else if(g.phase==='lobby'){
  app.innerHTML=`<div class="kicker">✦ Merry Mayhem · 9.0 ✦</div><h2>${tr(l,'Stanza','Room')} <strong>${code}</strong></h2>${cast(players,l)}${program(g,l)}`;
 }else if(key!==k)app.innerHTML=stage(g,l);
 key=k;
 if($('progress'))$('progress').innerHTML=progress(g,g.cast,l);
 tick(g,l,now());music.update(g);fit();
}
if(!/^[A-Z]{4}$/.test(code))say('Codice non valido / Invalid code');
else{
 const watch=(p,fn)=>onValue(room(code,p),s=>fn(s.val()),e=>say(e.message));
 watch('meta',v=>say(v?'':'Stanza inesistente / Room not found'));
 watch('players',v=>{players=v||{};if(g.phase==='lobby')draw()});
 watch('audio',v=>music.settings(v||{}));
 watch('state',v=>{g=v||{phase:'lobby'};draw()});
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
}
