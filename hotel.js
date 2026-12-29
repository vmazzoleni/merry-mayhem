import {jobs} from './roles.js?v=100';
import {shuffle} from './game.js?v=100';
import {esc,person,avatar,vals} from './ui.js?v=100';
const tr=(l,a,b)=>l==='en'?b:a,idx=l=>+(l==='en');
const shifts=[['Aperitivo','Reception'],['Cena','Dinner'],['Dopocena','After dinner'],['Ultimo turno','Last shift']];
const ranks=[['Apprendista','Trainee'],['Impiegato','Staff'],['Responsabile','Manager'],['Direttore','Director']];
const keys=['a','b','c','d','e'],max=[2,2,2,1,1],price=[50,50,50,150,250],locks=[0,1,2,3,0];
const secret=(p,c,l)=>c==null?tr(l,'Dossier assente','Missing file'):jobs[p.avatar].tasks[4+Number(c)]?.[idx(l)]||'—';
const ids=s=>vals(s.roster);
export function assign(players,random){
 const roster=shuffle(Object.keys(players)),pool=shuffle(jobs.map((_,i)=>i)),cast={};
 if(random)pool.unshift(...pool.splice(pool.indexOf(2),1));
 else for(const i of roster){
  const n=pool.indexOf(players[i].avatar);
  if(n>=0)cast[i]={...players[i],avatar:pool.splice(n,1)[0]};
 }
 for(const i of roster)if(!cast[i])cast[i]={...players[i],avatar:pool.shift()};
 if(!vals(cast).some(p=>p.avatar===2))cast[roster[0]].avatar=2;
 return {cast,roster,post:roster.find(i=>cast[i].avatar===2)};
}
export function report(s,w={},cards={},bets={}){
 const members=ids(s),final=['curtain','finished'].includes(s.phase);
 return members.map((id,j)=>{
  const p=s.cast[id],a=keys.map((k,i)=>Math.min(max[i],Math.max(0,Number(w[id]?.[k])||0)));
  const tasks=a.reduce((v,x,n)=>v+x*price[n],0),units=a.reduce((x,y)=>x+y,0);
  const suspects=members.filter(x=>x!==id&&bets[x]?.[id]!=null);
  const caught=suspects.filter(x=>bets[x][id]===cards[id]).length;
  const hits=members.filter(x=>x!==id&&cards[x]!=null&&bets[id]?.[x]===cards[x]).length;
  const stealth=final&&suspects.length>0&&!caught&&a[4]&&cards[id]!=null?200:0;
  const bonus=final?hits*100+stealth:0,quiz=(s.bank?.[id]||0)+(s.held?(s.scores?.[id]||0):0);
  return {id,p,a,units,tasks,card:cards[id],caught,hits,stealth,bonus,quiz,total:tasks+quiz+bonus,level:Math.min(3,Math.floor(units/2)),target:s.cast[members[(j+1)%members.length]].name};
 }).sort((a,b)=>b.total-a.total);
}
const scene=(s,l)=>'<div class="shift">'+shifts.map((v,i)=>'<span class="'+(s.step===i?'on':s.step>i?'past':'')+'">'+v[idx(l)]+'</span>').join('')+'</div>';
export function hotelStage(s,l,w={},small=false){
 const T=(a,b)=>tr(l,a,b),e=idx(l),rows=report(s,w,s.keys,s.bets),fin=s.phase==='finished',top=rows[0].total;
 const head='<div class="kicker game-title">Grand Hotel Midnight · '+(fin?T('Gran finale','Grand finale'):s.phase==='tally'?T('Sospetti · Vota sul telefono','Suspicions · Vote by phone'):s.phase==='curtain'?T('Rivelazione','Reveal')+' '+(s.slide+1)+' / '+rows.length:T('In servizio','On duty'))+'</div>';
 if(s.phase==='curtain'){
  const r=rows.find(x=>x.id===ids(s)[s.slide]);
  return head+'<div class="report">'+avatar(r.p,l)+'<div class="kicker">'+jobs[r.p.avatar].name[e]+'</div><h2>'+esc(r.p.name)+'</h2><p>'+esc(secret(r.p,r.card,l))+'</p><b>'+(r.a[4]?T('✓ Compiuta','✓ Completed'):T('Non registrata','Not logged'))+' · '+T('Scoperto da ','Guessed by ')+r.caught+'</b><p>'+T('Incarichi','Tasks')+' +'+r.tasks+' · Quiz +'+r.quiz+' · '+T('Indizi','Guesses')+' +'+100*r.hits+' · '+T('Discrezione','Stealth')+' +'+r.stealth+'</p></div>';
 }
 function award(key,title){
  const best=Math.max(...rows.map(x=>x[key]));
  return best?'<span>'+title+' · '+rows.filter(r=>r[key]===best).map(r=>esc(r.p.name)).join(', ')+'</span>':'';
 }
 const banner=fin?'<h2>'+(top?rows.filter(x=>x.total===top).map(x=>esc(x.p.name)).join(' & ')+' · '+top:T('Nessun punto','No points'))+'</h2><div class="ending">'+T('407 · Il cliente misterioso? Il personale, a turno.','407 · The mystery guest? The staff, taking turns.')+'</div><div class="awards">'+award('tasks',T('Servizio','Service'))+award('hits',T('Detective','Sleuth'))+award('stealth',T('Discrezione','Stealth'))+award('quiz','Quiz')+'</div>':scene(s,l);
 return head+banner+(s.held?'<div class="heldNotice">'+T('Quiz in pausa','Quiz paused')+' · '+(s.index+1)+' / '+s.total+'</div>':'')+'<div class="ledger '+(rows.length>8?'dense':'')+'">'+rows.map((r,i)=>'<div class="entry '+(r.total===top&&top?'best':'')+'"><b>'+ (rows.findIndex(x=>x.total===r.total)+1)+'</b>'+avatar(r.p,l)+'<div><strong>'+esc(r.p.name)+'</strong><small>'+jobs[r.p.avatar].name[e]+'</small></div><div>'+ranks[r.level][e]+' · '+r.units+'/8<meter min="0" max="8" value="'+r.units+'"></meter></div><div class="subscore">Hotel '+r.tasks+' · Quiz '+r.quiz+(fin?' · Bonus '+r.bonus:'')+'</div><strong>'+r.total+'</strong></div>').join('')+'</div>';
}
export function hotelClient(env){
 const {db,get,set,update,onValue,runTransaction,uid,demo,app,L,say,act,write,state,settings,reset,quiz}=env;
 const T=(a,b)=>tr(L(),a,b);
 let opened='',night='',stops=[],w={},bets={},card=null,inbox={},done={},ready={},tab='tasks',view='',draft='',to='',opening=false;
 const path=k=>db('hotel/'+night+'/'+k);
 const safe=f=>async(...a)=>{try{await f(...a)}catch(e){say(e.message)}};
 function listen(k,f){
  const n=night;
  stops.push(onValue(path(k),ss=>{if(n===night){f(ss.val());refresh()}},e=>say(e.message)));
 }
 const bind=(k,fn)=>{const el=document.getElementById(k);if(el)el.onclick=act(fn)};
 const btn=(id,t,cl='alt')=>'<button type="button" class="'+cl+'" id="'+id+'">'+t+'</button>';
 async function begin(players,random){
  const n=Object.keys(players).length;
  if(n<2||n>12)throw Error(T('Servono da 2 a 12 persone','Requires 2–12 people'));
  const cast=assign(players,random),night=Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
  if(demo){const j=cast.roster.find(i=>cast.cast[i].avatar===2);[cast.cast[j].avatar,cast.cast[uid].avatar]=[cast.cast[uid].avatar,cast.cast[j].avatar];cast.post=uid}
  await write({...reset(),...cast,phase:'hotel',night,step:0,display:'arrival'});
  if(demo){
   for(const id of cast.roster.filter(x=>x!==uid)){
    await set(path('cards/'+id),Math.floor(Math.random()*3));
    await set(path('work/'+id),{a:Math.floor(Math.random()*3)});
    await set(path('bets/'+id),{[uid]:Math.floor(Math.random()*3)});
   }
   await set(path('mail/bot0/m1'),{text:T('Il tavolo sette ha chiesto di te.','Table seven asked for you.'),to:'bot1',at:Date.now()});
  }
 }
 function connect(s){
  if(night===(s.night||''))return;
  stops.forEach(f=>f());stops=[];night=s.night||'';tab='tasks';view='';w={};ready={};bets={};card=null;inbox={};done={};draft='';to='';opening=false;
  if(!night||!s.cast?.[uid])return;
  listen('work',x=>w=x||{});
  listen('cards/'+uid,x=>card=x);
  listen('bets/'+uid,x=>bets=x||{});
  listen('ready',x=>ready=x||{});
  listen('mail'+(s.post===uid?'':'/'+uid),x=>inbox=x||{});
  listen('done',x=>done=x||{});
  if(!['tally','curtain','finished'].includes(s.phase))safe(createCard)();
 }
 async function createCard(){
  const k=path('cards/'+uid),choice=crypto.getRandomValues(new Uint32Array(1))[0]%3;
  if(demo){if(!(await get(k)).exists())await set(k,choice)}
  else await runTransaction(k,x=>x===null?choice:undefined);
 }
 function onEnvelope(s){return s.phase==='hotel'&&s.display==='arrival'&&opened!==night}
 function refresh(){
  const s=state();if(s.night!==night||!['hotel','tally','curtain','finished'].includes(s.phase)||!document.getElementById('desk'))return;
  const el=k=>document.getElementById(k),e=idx(L()),p=s.cast[uid],fin=['curtain','finished'].includes(s.phase),vote=s.phase==='tally',post=uid===s.post;
  if(!p||fin){el('desk').innerHTML=(p?'':'<p>'+T('Spettatore · Giocherai dalla prossima serata','Spectator · Join next night')+'</p>')+hotelStage(s,L(),w,true);return}
  if(onEnvelope(s)&&tab==='tasks'){
   el('desk').innerHTML='<button class="envelope" id="unseal"><span>407</span><strong>'+T('Apri il tuo dossier','Open your file')+'</strong></button>';
   bind('unseal',()=>{opened=night;refresh();el('desk').classList.add('opening');setTimeout(()=>el('desk')?.classList.remove('opening'),650)});
   return;
  }
  const j=jobs[p.avatar],r=report(s,w).find(x=>x.id===uid);
  const mails=Object.entries(post?inbox:{[uid]:inbox}).flatMap(([id,letters])=>Object.entries(letters).map(([key,m])=>({...m,id,key}))).sort((a,b)=>b.at-a.at);
  el('summary').textContent=ranks[r.level][e]+' · '+r.total+' pt · '+shifts[s.step][e];
  if(el('mailTab'))el('mailTab').textContent=T('Posta','Mail')+' '+mails.filter(x=>!done[x.key]).length;
  if(el('count'))el('count').textContent=vals(ready).filter(Boolean).length+' / '+ids(s).length+' '+T('conferme','confirmed');
  if(tab==='tasks'){
   el('desk').innerHTML='<div class="staff">'+avatar(p,L())+'<div><h2>'+j.name[e]+'</h2>'+T('Oggetto','Prop')+' · '+j.prop[e]+'</div></div>'+
   '<small>'+T('La camera 407 è vuota, ma continuano ad arrivare richieste. Registra le azioni con +. Il segreto vale da subito. Usa solo oggetti di scena e coinvolgi chi ci sta.','Room 407 is empty but keeps calling. Tap + to log actions. Your secret starts now. Use props only and involve willing guests.')+'</small>'+
   [0,4,1,2,3].map(i=>{
    const locked=s.step<locks[i],text=i===4?secret(p,card,L()):j.tasks[i][e].replace('@',()=>r.target);
    return '<div class="duty '+(locked?'locked':'')+'"><div><b>'+(i===4?'✦ '+T('Segreto','Secret'):shifts[locks[i]][e])+' · +'+price[i]+' × '+max[i]+'</b><p>'+esc((i===4&&card==null)?T('In attesa del dossier','Waiting for dossier'):text)+'</p></div><div class="taps">'+(locked?'🔒':(r.a[i]?btn('minus'+i,'−'):'')+'<b>'+r.a[i]+'/'+max[i]+'</b>'+(r.a[i]<max[i]&&(i!==4||card!=null)?btn('plus'+i,'+',''):'✓'))+'</div></div>';
   }).join('')+(card==null?btn('retryCard',T('Riprova dossier','Retry dossier')):'');
   bind('retryCard',createCard);
   keys.forEach((key,i)=>{for(const delta of [-1,1])bind((delta===1?'plus':'minus')+i,()=>set(path('work/'+uid+'/'+key),Math.min(max[i],Math.max(0,r.a[i]+delta))))});
  }
  if(tab==='board')el('desk').innerHTML=hotelStage(s,L(),w,true);
  if(tab==='notes'&&!el('notes')){
   const key='mm-notes-'+night+'-'+uid;
   el('desk').innerHTML='<label>'+T('Appunti solo su questo dispositivo','Notes on this device only')+'<textarea id="notes" maxlength="3000"></textarea></label>'+btn('clearNote',T('Cancella appunti','Clear notes'));
   el('notes').value=localStorage.getItem(key)||'';
   el('notes').oninput=safe(()=>localStorage.setItem(key,el('notes').value));
   bind('clearNote',()=>{if(confirm(T('Cancellare?','Clear?'))){localStorage.removeItem(key);el('notes').value=''}});
  }
  if(tab==='mail'){
   if(!el('letters')){
    el('desk').innerHTML='<p>'+T('Scrivi alla postina. Trascrive e consegna a mano. Nessun dato sensibile.','The carrier copies your note and delivers it by hand. No sensitive details.')+'</p>'+
    '<label>'+T('Per','To')+'<select id="to">'+ids(s).filter(i=>i!==uid).map(i=>'<option value="'+esc(i)+'">'+esc(s.cast[i].name)+'</option>').join('')+'</select></label><textarea aria-label="Telegram" maxlength="160" id="telegram"></textarea>'+btn('sendLetter',T('Invia alla postina','Send to carrier'),'')+'<div id="letters"></div>';
    if(to)el('to').value=to;el('telegram').value=draft;
    el('to').onchange=()=>to=el('to').value;el('telegram').oninput=()=>draft=el('telegram').value;
    bind('sendLetter',async()=>{
     const text=el('telegram').value.trim(),to=el('to').value;if(!text)return;
     const key=Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
     await set(path('mail/'+uid+'/'+key),{text,to,at:env.serverTimestamp()});draft='';if(el('telegram'))el('telegram').value='';
    });
   }
   el('letters').innerHTML=mails.map(m=>'<div class="letter"><b>'+esc(s.cast[m.id]?.name)+' → '+esc(s.cast[m.to]?.name)+'</b><p>'+esc(m.text)+'</p>'+(done[m.key]?T('✓ Consegnato','✓ Delivered'):post?btn('letter'+m.key,T('Segna consegnato','Mark delivered')):T('In consegna','In transit'))+'</div>').join('')||T('Nessun telegramma','No telegrams');
   if(post)mails.forEach(m=>bind('letter'+m.key,()=>set(path('done/'+m.key),true)));
  }
  if(tab==='bets'){
   const locked=ready[uid]===true;
   el('desk').innerHTML='<p>'+T('Indovina la missione segreta di ogni collega. +100 per risposta. +200 se completi il segreto e nessuno di chi ha votato ti scopre.','Guess each secret for +100. Complete yours undetected for +200 if anyone guessed.')+'</p>'+
    ids(s).filter(i=>i!==uid).map(i=>'<div class="letter"><b>'+esc(s.cast[i].name)+'</b>'+[0,1,2].map(n=>'<button class="'+(bets[i]===n?'picked':'alt')+'" id="guess'+i+n+'" '+(locked?'disabled':'')+'>'+(bets[i]===n?'✓ ':'')+esc(secret(s.cast[i],n,L()))+'</button>').join('')+'</div>').join('')+
    (vote?locked?'<p>✓ '+T('Confermato','Confirmed')+'</p>':btn('confirmBet',T('Conferma i sospetti','Confirm guesses'),''):'');
   if(!locked)for(const i of ids(s).filter(i=>i!==uid))for(let n=0;n<3;n++)bind('guess'+i+n,()=>set(path('bets/'+uid+'/'+i),n));
   bind('confirmBet',()=>set(path('ready/'+uid),true));
  }
 }
 function draw(s){
  const id=[night,s.phase,s.step,s.slide,L(),tab,s.held].join('.');
  document.body.dataset.tab=tab;
  document.querySelectorAll('[data-display]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.display===(s.display||'portraits'))));
  if(view===id&&document.getElementById('desk'))return refresh();
  window.scrollTo(0,0);
  const prior=view.split('.')[1];if(prior!==s.phase)tab=s.phase==='tally'?'bets':'tasks';
  view=[night,s.phase,s.step,s.slide,L(),tab,s.held].join('.');
  document.body.dataset.tab=tab;
  const on=s.phase==='hotel',vote=s.phase==='tally',p=s.cast[uid];
  const tabs=[['tasks',T('Turno','Shift')],['notes',T('Note','Notes')],['mail',T('Posta','Mail')],['bets',T('Sospetti','Guesses')],['board',T('Punti','Scores')]].filter(([k])=>on||k==='bets'||k==='notes');
  app.innerHTML=(p&&(on||vote)?'<div class="kicker">Grand Hotel Midnight</div><b id="summary"></b><nav>'+tabs.map(([k,t])=>btn(k+'Tab',t,tab===k?'picked':'alt')).join('')+'</nav>':'')+'<div id="desk"></div><div id="director"></div>';
  for(const [k] of tabs)bind(k+'Tab',()=>{tab=k;draw(s)});
  refresh();
  if(!env.host)return;
  const box=document.getElementById('director');
  if(on&&s.held){
   const when=s.held==='question'?' · '+Math.ceil(s.remaining/1000)+' s':'';
   const slot=document.createElement('section');slot.className='heldControls';
   slot.innerHTML=btn('resumeQuiz',T('Riprendi quiz','Resume quiz')+' · '+(s.index+1)+' / '+s.total+when,'');
   app.insertBefore(slot,document.getElementById('desk'));
   box.innerHTML='<div class="kicker">'+T('Regia','Director')+'</div>'+(s.step<3?btn('shift',T('Passa a ','Advance to ')+shifts[s.step+1][idx(L())],''):'')+btn('bankHeld',T('Termina quiz e salva punti','Finish quiz and bank points'));
   bind('resumeQuiz',env.resumeQuiz);
   bind('shift',()=>update(db('state'),{step:s.step+1}));
   bind('bankHeld',()=>{if(confirm(T('Termino il quiz in pausa? Salvo solo i punti già assegnati.','End the paused quiz? Only awarded points will count.')))return env.closeQuiz()});
  }else if(on){
   box.innerHTML='<div class="kicker">'+T('Regia','Director')+'</div>'+(s.step<3?btn('shift',T('Passa a ','Advance to ')+shifts[s.step+1][idx(L())],''):'')+btn('poll',T('Apri votazione finale','Start final guesses'))+'<details id="setup"><summary>✦ Merry Mayhem · '+T('Avvia quiz','Play quizzes')+'</summary></details>';
   settings(document.getElementById('setup'));
   bind('shift',()=>update(db('state'),{step:s.step+1}));
   bind('poll',async()=>{if(confirm(T('Bloccare le missioni e aprire il voto finale?','Freeze tasks and open final guesses?'))){
    if(demo)for(const i of ids(s).filter(i=>i!==uid))await set(path('ready/'+i),true);
    await update(db('state'),{phase:'tally'});
   }});
  }else if(vote){
   box.innerHTML='<p id="count"></p>'+btn('seal',T('Chiudi e svela','Lock and reveal'),'')+btn('resumeHotel',T('Torna ai turni','Return to shifts'));refresh();
   bind('resumeHotel',()=>update(db('state'),{phase:'hotel'}));
   bind('seal',async()=>{
    if(!confirm(T('Chiudo anche se manca qualcuno? Contano anche i voti già inseriti.','Close even if someone is missing? Saved votes also count.')))return;
    await update(db('state'),{phase:'sealed'});
   });
  }else if(s.phase==='curtain'){
   box.innerHTML=btn('turn',s.slide+1<ids(s).length?T('Prossimo dossier','Next file'):T('Premiazione','Awards'),'');
   bind('turn',()=>update(db('state'),s.slide+1<ids(s).length?{slide:s.slide+1}:{phase:'finished'}));
  }else if(s.phase==='finished'){
   box.innerHTML=btn('closeHotel',T('Chiudi e torna alla lobby','Close and return to lobby'),'');
   bind('closeHotel',()=>write(reset()));
  }
  if(on){
   const opts=[['portraits','Ritratti','Portraits'],['register','Registro','Ledger'],['ambient','Salotto','Lounge'],['arrival','Camera 407','Room 407']];
   box.insertAdjacentHTML('afterbegin','<div class="kicker">'+T('Regia TV','TV controls')+'</div><div class="tv-switch">'+opts.map(([k,a,b])=>'<button data-display="'+k+'" aria-pressed="'+(k===(s.display||'portraits'))+'">'+T(a,b)+'</button>').join('')+'</div>');
   for(const b of box.querySelectorAll('[data-display]'))b.onclick=act(()=>update(db('state'),{display:b.dataset.display}));
  }
  const shortcut=document.createElement('button');
  shortcut.className='toDirector';shortcut.textContent='✦ '+T('Regia','Host');shortcut.type='button';
  shortcut.onclick=()=>box.scrollIntoView({block:'start'});
  if(on||vote)app.prepend(shortcut);

 }
 async function unlock(){
  if(opening||!env.host)return;opening=true;
  try{
   const [cards,bets]=await Promise.all([get(path('cards')),get(path('bets'))]);
   if(state().phase==='sealed')await update(db('state'),{phase:'curtain',slide:0,keys:cards.val(),bets:bets.val()});
  }finally{opening=false}
 }
 function render(s){
  connect(s);
  if(s.phase==='sealed'){
   app.innerHTML='<p>'+T('Apertura dossier…','Opening files…')+'</p>'+(env.host?btn('recover',T('Riprova','Retry')):'');bind('recover',unlock);safe(unlock)();return true;
  }
  if(!['hotel','tally','curtain','finished'].includes(s.phase)){view='';return false}
  draw(s);return true;
 }
 return {begin,render,refresh};
}
