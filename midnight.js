// Midnight on 1 January in Zurich is 23:00 UTC on 31 December.
// Persist a single instant per room. Refreshes cannot start a second countdown.
const minute=60000, toast=20000;
const two=x=>String(x).padStart(2,'0');
const timeText=s=>[Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(two).join(':');
function nextYear(t){
 const y=new Date(t+3600000).getUTCFullYear();
 return Date.UTC(y,11,31,23);
}
function targetYear(t){return new Date(t+3600000).getUTCFullYear()}
function zurich(t){
 try{return new Date(t).toLocaleTimeString('en-GB',{timeZone:'Europe/Zurich',hour12:false})}
 catch{return new Date(t+3600000).toISOString().slice(11,19)}
}
export function scene(s,t){
 const end=Number(s.newYear)||0, test=Number(s.rehearsal)||0;
 const live=end>0&&t<end+toast;
 const real=live&&t>=end-minute;
 const practice=!real&&test>0&&test-t<=15000&&t<test+5000;
 const deadline=practice?test:end, seconds=practice?Math.min(10,Math.ceil((deadline-t)/1000)):Math.ceil((deadline-t)/1000);
 return {live,real,practice,deadline,seconds,year:targetYear(practice?(live?end:nextYear(t)):end),
   full:practice||real,won:t>=deadline,canTest:!live||end-t>minute+20000};
}

export function midnightPanel(node,now,getSettings,save,getGame,T){
 node.innerHTML='<details id="newYear"><summary><span id="nyLabel"></span><b id="nyMode"></b></summary>'+
 '<div id="nyPanel"><div id="nyTime"></div><div id="nyHelp"></div><button type="button" id="nyArm"></button><button type="button" class="alt" id="nyTry"></button><div id="nyMsg" role="status"></div></div></details>';
 const el=id=>node.querySelector('#'+id),arm=el('nyArm'),test=el('nyTry');
 let pending=false;
 function draw(){
  const s=getSettings(),t=now(),c=scene(s,t),phase=getGame().phase;
  const year=c.live?c.year:targetYear(nextYear(t));
  el('nyLabel').textContent=T('Capodanno','New Year')+' · '+year;
  el('nyMode').textContent=c.practice?T('Prova','Test'):c.live?T('Attivo','On'):T('Spento','Off');
  if(!el('newYear').open&&!pending)return;
  el('nyTime').textContent=T('Zurigo','Zurich')+' · '+zurich(t);
  el('nyHelp').textContent=c.practice?T('Prova in corso sulla TV','TV rehearsal in progress'):
   c.real?T('In diretta sulla TV','Live on TV'):
   T('Ultimo minuto in primo piano sulla TV. A mezzanotte, brindisi di 20 secondi. Tieni aperto il telefono host per la pausa automatica dei quiz.','The final minute fills the TV, followed by a 20-second toast. Keep the host phone open to pause quizzes automatically.');
  arm.textContent=c.live?T('Disattiva countdown','Disable countdown'):T('Attiva countdown','Enable countdown');
  arm.disabled=pending||c.practice;
  test.textContent=c.practice?T('Ferma la prova','Stop test'):T('Prova TV · 10 secondi','Test TV · 10 seconds');
  test.disabled=pending||!c.canTest||(!c.practice&&!['lobby','hotel'].includes(phase));
  if(test.disabled&&!pending&&!c.real&&c.canTest)el('nyHelp').textContent+=' '+T('Prova disponibile nella lobby e in Hotel.','Test in lobby or Hotel.');
 }
 async function change(isTest){
  if(pending)return;
  const t=now(),c=scene(getSettings(),t);
  if(isTest&&!c.canTest)return;
  if(!isTest&&c.real&&!confirm(T('Interrompere il countdown sulla TV?','Stop the countdown on TV?')))return;
  pending=true;el('nyMsg').textContent=T('Salvataggio…','Saving…');draw();
  try{
   await save(isTest?{rehearsal:c.practice?0:t+10500}:{newYear:c.live?0:nextYear(t),rehearsal:0});
   el('nyMsg').textContent='';
  }catch(e){el('nyMsg').textContent=T('Impostazione non salvata. Riprova.','Not saved. Try again.')}
  finally{pending=false;draw()}
 }
 arm.onclick=()=>change(false);test.onclick=()=>change(true);
 el('newYear').ontoggle=draw;
 setInterval(draw,500);draw();return draw;
}

export function midnightDisplay(now,getSettings,getGame,audio){
 const box=document.createElement('section');
 box.id='midnight';box.hidden=true;box.setAttribute('role','timer');
 box.innerHTML='<div class="nySky" aria-hidden="true"></div><div class="nyDial" aria-hidden="true"></div>'+
  '<div class="nyInner"><div class="nyBrand">Grand Hotel Midnight</div><div class="nyTop"></div><div class="nyNumber"></div><div class="nyFoot"></div></div>';
 document.body.appendChild(box);
 const top=box.querySelector('.nyTop'),num=box.querySelector('.nyNumber'),foot=box.querySelector('.nyFoot');
 const sky=box.querySelector('.nySky'),dial=box.querySelector('.nyDial');
 for(let i=0;i<60;i++){
  const mark=document.createElement('i');
  mark.style.transform='rotate('+i*6+'deg)';dial.appendChild(mark);
 }
 for(let i=0;i<64;i++){
  const fleck=document.createElement('i');
  fleck.style.left=(i*37%100)+'%';fleck.style.animationDelay=-(i%17)*.32+'s';
  fleck.style.animationDuration=(3+(i%9)*.44)+'s';sky.appendChild(fleck);
 }
 let last='',rang=0;
 function draw(){
  const t=now(),s=getSettings(),c=scene(s,t),g=getGame();
  const en=g.lang==='en',small=c.live&&!c.full&&['hotel','lobby','finished','end'].includes(g.phase);
  if(!c.full&&!small){box.hidden=true;last='';return}
  box.hidden=false;
  const mode=small?'watch':c.won?'toast':c.seconds>10?'minute':'last';
  const key=[mode,c.seconds,en,c.practice,c.year].join('/');
  if(key===last)return;
  last=key;box.className='ny-'+mode;
  top.textContent=small?(en?'Midnight':'Mezzanotte'):
    c.won?(en?'Happy New Year':'Buon anno'):
    (en?'Countdown to ':'Verso il ')+c.year;
  num.textContent=small?(c.seconds>86400?Math.ceil(c.seconds/86400)+(en?' days':' giorni'):timeText(c.seconds)):
    c.won?c.year:c.seconds>10?'00:'+two(c.seconds%60):c.seconds;
  if(mode==='minute'&&c.seconds===60)num.textContent='01:00';
  foot.textContent=c.practice?(en?'✦ Rehearsal ✦':'✦ Prova ✦'):
    c.won?(en?'✦ To us ✦':'✦ Alla nostra ✦'):(en?'Zurich':'Zurigo')+'   ·   '+zurich(t);
  if(mode==='last'&&num.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
   num.animate([{transform:'scale(.93)'},{transform:'scale(1)'}],{duration:300,easing:'ease-out'});
  if(c.full&&!c.won)for(let i=0;i<60;i++)dial.children[i].className=i<c.seconds?'lit':'';
  if(c.full&&c.won&&rang!==c.deadline){
   rang=c.deadline;
   if(t-c.deadline<1800)audio?.celebrate();
  }
 }
 setInterval(draw,125);document.addEventListener('visibilitychange',draw);draw();return draw;
}
