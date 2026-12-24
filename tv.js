import {room,onValue,now} from './firebase.js?v=72';
import {$,cast,program,progress,stage,tick,fit} from './ui.js?v=72';
import {soundtrack} from './sound.js?v=72';
import {lang,tr} from './i18n.js?v=72';
const code=(new URLSearchParams(location.search).get('room')||'').toUpperCase();
const app=$('app'),say=m=>$('status').textContent=m;
let g={phase:'lobby'},players={},key='',l='it';
$('tools').innerHTML='<div id="sound"></div><button id="full">⛶ Fullscreen</button>';
$('full').onclick=async()=>{
 try{const el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen||el.webkitRequestFullScreen).call(el)}
 catch{say('Usa il menu del browser / Use the browser menu')}
};
const music=soundtrack($('sound'),now);
function draw(){
 l=lang(g.lang);document.documentElement.lang=l;
 document.body.dataset.phase=g.phase;document.body.dataset.game=g.q?.type||'';
 const k=[g.id,g.indexKey,g.phase,l].join('/');
 if(g.phase==='lobby'){
  app.innerHTML=`<div class="kicker">✦ Merry Mayhem · 7.2 ✦</div><h2>${tr(l,'Stanza','Room')} <strong>${code}</strong></h2>${cast(players,l)}${program(g,l)}`;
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
   node.textContent=r.emoji+' '+(players[id]?.name||'');node.style.left=(10+60*Math.random())+'%';
   document.body.append(node);setTimeout(()=>node.remove(),3200);
  }
 });
 setInterval(()=>{tick(g,l,now());music.update(g)},100);
 window.addEventListener('resize',fit);
}
