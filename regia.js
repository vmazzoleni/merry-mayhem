const art=name=>['registro','quiz'].includes(name)?name+'.png':name+'.webp';
// V10. Scene, luce e movimento. Ogni stato usa dati reali, mai il DOM come archivio di punteggi.
export const rooms={
 quiz:['quiz','Biblioteca','Library'],social:['stage','Cabaret','Cabaret'],
 mind:['archive','Archivio','Archive'],reverse:['billiards','Sala da biliardo','Billiard room'],
 number:['sky','Osservatorio','Observatory'],egg:['billiards','Tavolo verde','Card table']
};
export const lighting={entry:.36,lobby:.46,arrival:.28,ambient:0,portraits:.48,register:.64,
 intro:.45,question:.67,paused:.8,reveal:.56,facts:.65,tally:.56,sealed:.5,curtain:.52,finished:.54,end:.54};
export function cue(s,phone=false){
 const p=s.phase||'entry',game=s.q?.type;
 const quiz=['intro','question','reveal','facts'].includes(p);
 const key=p==='hotel'?(['ambient','register','arrival'].includes(s.display)?s.display:'portraits'):p==='question'&&s.paused?'paused':p;
 const set=phone?(p==='entry'?'floor':quiz?'felt':'desk'):
  quiz?rooms[game]?.[0]||'library':
  ['arrival','sealed'].includes(key)?'landing':
  ['portraits','register'].includes(key)?'registro':
  ['tally','curtain','facts'].includes(key)?'archive':
  ['finished','end'].includes(key)?'stage':'lounge';
 return {key,set,shade:phone?(set==='desk'?.32:.26):lighting[key]??.55,
  id:[key,s.night,s.id,s.indexKey,quiz?game:'',s.slide,s.step].join('|')};
}
export function cinema(phone=false){
 const body=document.body,reduce=matchMedia('(prefers-reduced-motion: reduce)');
 body.insertAdjacentHTML('afterbegin','<div id="scenery" aria-hidden="true"><div class="plate"></div><div class="plate"></div><div class="shade"></div></div>'+
  (phone?'':'<div id="passage" aria-hidden="true"><div></div><div></div></div>'));
 const shell=document.getElementById('scenery'),panes=[...shell.querySelectorAll('.plate')],gate=document.getElementById('passage');
 let last,front=0,animation=[],film;
 if(!phone){
  film=document.createElement('video');film.muted=true;film.loop=true;film.playsInline=true;film.setAttribute('muted','');film.setAttribute('playsinline','');
  film.poster='lounge.webp';film.preload='none';film.src='salotto.mp4';film.addEventListener('error',()=>film.hidden=true);
  film.addEventListener('playing',()=>film.hidden=false);
  film.hidden=true;shell.prepend(film);
  const play=()=>{
   if(last?.set==='lounge'&&!document.hidden&&!reduce.matches){
    if(film.paused&&!film.error)film.play()?.catch(()=>{film.hidden=true});
   }else film.pause();
  };
  document.addEventListener('visibilitychange',play);document.addEventListener('click',play);
  reduce.addEventListener?.('change',()=>{film.hidden=reduce.matches;play()});
  film.recheck=play;
  const warm=()=>['landing','registro',...new Set(Object.values(rooms).map(r=>r[0]))].forEach(name=>{const i=new Image();i.src=art(name)});
  setTimeout(warm,950);
 }
 return s=>{
  const c=cue(s,phone),old=last;last=c;
  if(old?.id===c.id)return;
  body.dataset.scene=c.key;body.dataset.set=c.set;
  const timed=['question','paused'].includes(c.key);
  const doors=!phone&&old&&!timed&&['intro','arrival','finished','end'].includes(c.key)&&
   (old.set!==c.set||c.key==='intro');
  shell.style.setProperty('--shade',c.shade);
  shell.style.setProperty('--speed',timed?'220ms':'850ms');
  if(c.set!==old?.set){
   front=1-front;
   if(c.set==='lounge'){
    shell.style.backgroundImage='url(lounge.webp)';
   }else {
    panes[front].style.backgroundImage=phone?'':'url('+art(c.set)+')';
    if(phone)panes[front].dataset.surface=c.set;
   }
   panes.forEach((n,i)=>n.style.opacity=+(i===front&&c.set!=='lounge'));
   if(film){film.style.opacity=+(c.set==='lounge');film.recheck()}
  }
  for(const a of animation)a.cancel();animation=[];
  if(reduce.matches||!shell.animate||!old)return;
  const ease='cubic-bezier(.2,.74,.24,1)';
  if(doors){
   [...gate.children].forEach((el,i)=>{
    const r=i?-1:1;
    animation.push(el.animate([
     {opacity:0,transform:'translateX('+(-r*101)+'%)',offset:0},
     {opacity:1,transform:'translateX(0)',offset:.29},
     {opacity:1,transform:'rotateY(0deg)',offset:.49},
     {opacity:.95,transform:'rotateY('+(r*62)+'deg)',offset:.81},
     {opacity:0,transform:'rotateY('+(r*98)+'deg)'}],{duration:1520,easing:'ease-in-out',fill:'both'}));
   });
  }
  if(!phone&&!timed){
   const main=document.querySelector('main');
   animation.push(main.animate([{opacity:0,transform:'perspective(1300px) translateZ(-55px)'},{opacity:1,transform:'none'}],
   {duration:doors?690:400,delay:doors?730:0,fill:'backwards',easing:ease}));
  }
 };
}
export async function stayAwake(){
 let lock,requesting=false;
 async function hold(){
  if(document.hidden||requesting||lock&&!lock.released||!navigator.wakeLock)return;
  requesting=true;
  try{lock=await navigator.wakeLock.request('screen')}catch{}finally{requesting=false}
 }
 document.addEventListener('visibilitychange',hold);window.addEventListener('pageshow',hold);
 window.addEventListener('pagehide',()=>lock?.release().catch(()=>{}));document.addEventListener('click',hold);hold();
}
