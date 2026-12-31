import {midnightPanel,scene} from './midnight.js';
import {hotelClient} from './hotel.js?v=100';
import {lookup} from './facts.js?v=100';
import {$,esc,vals,person,avatar,cast,stage,program,progress,title,cats,modes,speed,tick} from './ui.js?v=100';
import {remember,build,titles,resolve,egg,validChoice,available} from './game.js?v=100';
import {animals} from './roles.js?v=100';
import {tr,lang} from './i18n.js?v=100';
import {cinema} from './regia.js?v=100';
const direct=cinema(true);
direct({phase:'entry'});
const demo=document.body.dataset.view==='test';
export async function phoneBoot(){
const connection=await (demo?import('./test.js?v=100'):import('./firebase.js?v=100'));
const {get,set,update,room,onValue,serverTimestamp,now,runTransaction}=connection;
const uid=demo?connection.uid:await connection.ready;
const params=new URLSearchParams(location.search);
const code=demo?'DEMO':(params.get('room')||'').toUpperCase();
const db=p=>room(code,p),read=async p=>(await get(db(p))).val();
const say=m=>$('status').textContent=m,app=$('app');
const defaults={phase:'lobby',mode:'classic',lang:'it',seconds:20,autoFacts:true,bonus:true,cats:['fun','deep'],plan:['social','quiz','reverse'].map(type=>({type,count:demo?1:3}))};
let g=defaults,host=false,players={},editing=false,busy=false,answer=null,raw={},last='',key='',offs=[],posting=false,ready=false;
let personal=localStorage.getItem('mm-language')||'auto',pack,fx,settings={music:true,volume:30,effects:true};
const L=()=>personal==='auto'?lang(g.lang):lang(personal),T=(a,b)=>tr(L(),a,b);
const act=fn=>async(...args)=>{
 if(busy)return;
 busy=true;say('');
 try{await fn(...args)}catch(e){if(e.name!=='AbortError')say(e.message)}finally{busy=false}
};
const watch=(p,fn)=>onValue(db(p),s=>fn(s.val()),e=>say(e.message));
const bind=(id,fn)=>{if($(id))$(id).onclick=act(fn)};
const write=v=>set(db('state'),v);
const btn=(id,label,cl='')=>`<button id="${id}" class="${cl}">${label}</button>`;
const check=b=>b?'checked':'';
const introLang=()=>{document.documentElement.lang=L();$('personal').value=personal;if($('roomLang'))$('roomLang').value=g.lang||'it'};
async function create(){
 for(let i=0;i<12;i++){
  const c=Array.from(crypto.getRandomValues(new Uint8Array(4)),x=>'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[x%26]).join('');
  const result=await runTransaction(room(c,'meta'),v=>v===null?{host:uid}:undefined);
  if(result.committed){await set(room(c,'state'),defaults);location.replace('player.html?room='+c+'&v=102');return}
 }
 throw Error('Riprova / Try again');
}
function profile(){
 direct({phase:"lobby"});
 editing=true;
 const me=players[uid],pos=animals.findIndex((_,i)=>!vals(players).some(p=>p.avatar===i)),n=me?.avatar??Math.max(0,pos);
 const en=+(L()==='en');
 app.innerHTML=`<form id="join"><div class="kicker">${code} · ${host?'Host':'Guest'}</div>
 <h2>${T('Il tuo personaggio','Your character')}</h2>
 <label>${T('Nome','Name')}<input id="name" required maxlength="16" autocomplete="nickname" value="${esc(me?.name??(host?'Vane':''))}"></label>
 <div class="animals">${animals.map((a,i)=>`<label><input type="radio" name="avatar" value="${i}" ${check(i===n)}>${avatar({avatar:i},L())}${a[en]}</label>`).join('')}</div>
 <button>${me?T('Salva','Save'):T('Entra','Join')}</button></form>`;
 $('join').onsubmit=e=>{
  e.preventDefault();
  act(async()=>{
   const name=$('name').value.trim();
   if(!name||(!host&&name.toLowerCase()==='vane')||Object.entries(players).some(([id,p])=>id!==uid&&p.name.toLowerCase()===name.toLowerCase()))throw Error(T('Scegli un altro nome','Choose another name'));
   const avatar=Number(new FormData($('join')).get('avatar'));
   const p={name,avatar};
   await set(db('players/'+uid),p);players[uid]=p;editing=false;last='';render();
  })();
 };
}
function lobby(){
 const url=new URL('player.html?room='+code+'&v=102',location.href).href;
 const tvURL=new URL('tv.html?room='+code+'&v=102',location.href).href;
 const plan=vals(g.plan),tags=vals(g.cats);
 app.innerHTML=`<div class="kicker">${host?'HOST':'GUEST'} · ${esc(players[uid].name)} · ${vals(players).length} ${T('giocatori','players')}</div>
 <h2>${T('Stanza','Room')} ${code}</h2>${cast(players,L())}
 <div class="actions">${btn('edit',T('Nome e avatar','Edit profile'),'alt')}${demo?'':btn('share',T('Invita amici','Invite friends'))}</div>
 ${demo?'':`<details><summary>${T('Link per WhatsApp','WhatsApp link')}</summary><input id="url" readonly value="${esc(url)}"><a href="https://wa.me/?text=${encodeURIComponent(url)}">WhatsApp ↗</a></details>`}
 ${host&&!demo?btn('shareTV',T('Invia link TV / iPad','Share TV / iPad link'),'alt'):''}
 ${program(g,L())}`;
 bind('edit',profile);
 bind('shareTV',async()=>{
  if(navigator.share)return navigator.share({url:tvURL,title:'Merry Mayhem · TV'});
  if(navigator.clipboard){await navigator.clipboard.writeText(tvURL);say(T('Link TV copiato','TV link copied'))}
  else prompt('TV / iPad',tvURL);
 });
 if($('url'))$('url').onclick=e=>e.target.select();
 bind('share',()=>navigator.share?navigator.share({url,title:'Merry Mayhem'}):location.assign('https://wa.me/?text='+encodeURIComponent(url)));
 if(!host)return;
 app.insertAdjacentHTML('beforeend',`<section class="panel"><div class="kicker">01 · Grand Hotel Midnight</div><h2>${T('Una notte alla 407','A night in 407')}</h2>
 <p>${T('2–12 persone. Mestieri visibili, obiettivi segreti. I doppioni cambiano e la posta è sempre assegnata. Attendi tutti prima di iniziare.','2–12 people. Public jobs, secret goals. Duplicates are reassigned and mail is always staffed. Wait for everyone.')}</p>
 <label><input id="random" type="checkbox"> ${T('Sorteggia i mestieri','Randomise jobs')}</label>
 ${btn('checkin',T('Apri l’hotel','Open the hotel'))}<small>${T('Puoi avviare i quiz anche durante la cena.','You can also play quizzes during dinner.')}</small></section><div class="kicker">02 · Merry Mayhem</div>`);
 bind('checkin',()=>hotel.begin(players,$('random').checked));
 settingsPanel(app);
}
function settingsPanel(box){
 const plan=vals(g.plan).map(x=>({...x})),tags=vals(g.cats);
 const options=(n,x)=>Array.from({length:n},(_,i)=>`<option ${x===i+1?'selected':''}>${i+1}</option>`).join('');
 box.insertAdjacentHTML('beforeend',`<div class="panel"><div class="kicker">${T('Regia della serata','Host settings')}</div><p>${T('Seleziona i giochi in ordine di uscita.','Select games in playing order.')}</p>
 ${Object.keys(titles).map(k=>{
  const x=plan.find(p=>p.type===k),n=available(k,tags,g.topic).length;
  return `<div class="game" data-kind="${k}"><label><input type="checkbox" data-game="${k}" ${check(x)}>${title(k,L())}</label>
  <select aria-label="${T('Domande','Questions')} · ${k}" data-count="${k}" ${x?'':'disabled'}>${options(n,x?.count||1)}</select></div>`;
 }).join('')}
 <label>${T('Cultura generale · tema','General knowledge · theme')}<select id="topic">${['mix','geo','flags','maps','places','capitals','classic'].map((k,i)=>'<option value="'+k+'" '+(k===g.topic?'selected':'')+'>'+T(['Misto','Geografia','Bandiere','Sagome','Monumenti','Capitali','Altre materie'][i],['Mix','Geography','Flags','Outlines','Landmarks','Capitals','Other subjects'][i])+'</option>').join('')}</select></label>
 <h3>${T('Temi sociali','Social themes')}</h3><div class="tags">${Object.keys(cats).map(k=>`<label><input type="checkbox" data-cat="${k}" ${check(tags.includes(k))}>${cats[k][+(L()==='en')]}</label>`).join('')}</div>
 <label>${T('Tempo per risposta','Time per answer')}<select id="seconds">${[5,10,15,20,30,45,60,90,120].map(s=>`<option value="${s}" ${g.seconds===s?'selected':''}>${s} s</option>`).join('')}</select></label>
 <label>${T('Difficoltà','Difficulty')}<select id="mode">${Object.entries(modes).map(([k,v])=>`<option value="${k}" ${g.mode===k?'selected':''}>${v}</option>`).join('')}</select></label>
 <small>${T('Quiz e Al contrario','Quiz & Reverse Logic')} · ${speed(g.mode,L())}</small>
 <label><input type="checkbox" id="autoFacts" ${check(g.autoFacts!==false)}> ${T('Curiosità dopo 8 secondi','Show a fact after 8 seconds')}</label>
 <label><input type="checkbox" id="bonus" ${check(g.bonus)}> Midnight Bonus · +50</label>
 ${btn('start',T('Inizia partita','Start game'))}</div>`);
 box.querySelectorAll('.game input,.game select,.tags input,#topic,#autoFacts,#bonus,#seconds,#mode').forEach(el=>el.onchange=()=>{
  const {game,count,cat}=el.dataset;
  if(game)el.checked?plan.push({type:game,count:1}):plan.splice(plan.findIndex(x=>x.type===game),1);
  if(count)plan.find(x=>x.type===count).count=+el.value;
  if(cat){
   if(!el.checked&&tags.length===1){el.checked=true;return}
   el.checked?tags.push(cat):tags.splice(tags.indexOf(cat),1);
   plan.forEach(p=>p.count=Math.min(p.count,available(p.type,tags).length));
  }
  const change={plan,cats:tags,seconds:+$('seconds').value,mode:$('mode').value,bonus:$('bonus').checked,autoFacts:$('autoFacts').checked,topic:$('topic').value};
  const q=plan.find(x=>x.type==='quiz');
  if(q)q.count=Math.min(q.count,available('quiz',tags,change.topic).length);
  update(db('state'),change).catch(e=>say(e.message));
  if(g.night){box.querySelector('.panel').remove();settingsPanel(box)}
 });
 bind('start',start);
}
const config=()=>({phase:'lobby',mode:g.mode,topic:g.topic||'mix',plan:vals(g.plan),seconds:g.seconds,lang:g.lang,cats:vals(g.cats),bonus:g.bonus,autoFacts:g.autoFacts!==false});
const hotelData=()=>g.night?{night:g.night,step:g.step,roster:g.roster,post:g.post,cast:g.cast,bank:g.bank||{}}:{};
const backToHotel=()=>write({...config(),...hotelData(),phase:'hotel',bank:Object.fromEntries(vals(g.roster).map(i=>[i,(g.bank?.[i]||0)+(g.scores?.[i]||0)]))});
const hotel=hotelClient({db,get,set,update,onValue,runTransaction,uid,get host(){return host},demo,app,L,say,act,write,state:()=>g,settings:settingsPanel,reset:config,resumeQuiz,closeQuiz:backToHotel,serverTimestamp});
// Keep the current round, ballots and private deck in place. Only the public view changes.
const canLeave=s=>s.night&&['intro','question','reveal','facts'].includes(s.phase);
async function parkQuiz(){
 if(!canLeave(g)||posting)return;
 const t=now(),s=g;
 const left=s.phase==='question'?Math.max(0,s.paused?s.remaining:s.deadline-t):0;
 const wait=s.phase==='reveal'&&s.showFactAt?Math.max(0,s.showFactAt-t):null;
 await update(db('state'),{phase:'hotel',held:s.phase,paused:true,remaining:left,remainingFact:wait,showFactAt:null});
}
async function resumeQuiz(){
 const s=g;
 if(s.phase!=='hotel'||!s.held)return;
 if(scene(settings,now()).real)return say(T('Attendi la fine del brindisi.','Wait for the toast to finish.'));
 await load(s);
 const t=now();
 await write({...s,phase:s.held,held:null,paused:false,remaining:null,remainingFact:null,
  deadline:s.held==='question'&&s.remaining>0?t+s.remaining:(s.deadline||t),
  showFactAt:s.held==='reveal'&&s.remainingFact!=null?t+s.remainingFact:null});
}
async function start(){
 if(g.held)return;
 const plan=vals(g.plan),roster=Object.keys(players);
 if(!plan.length)throw Error(T('Scegli almeno un gioco','Select a game'));
 if(roster.length<2)throw Error(T('Servono almeno due giocatori','At least two players needed'));
 const queue=build(plan,vals(g.cats),g.night?g.cast:players,demo?[]:undefined,g.topic),id=Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(36)).join('-');
 const special={};
 if(g.bonus)for(let i=0;i<queue.length;i+=5)special[demo?i:i+Math.floor(Math.random()*Math.min(5,queue.length-i))]=egg();
 pack={id,queue,special};
 await set(db('private'),pack);
 await write({...config(),id,roster,cast:players,...hotelData(),index:0,indexKey:'0',phase:'intro',q:{type:queue[0].type},total:queue.length,paused:false});
}
async function load(s){
 if(pack?.id!==s.id)pack=await read('private');
 if(pack?.id!==s.id)throw Error(T('Ricarica la pagina','Reload the page'));
 return pack;
}
async function open(s,i,bonus=false,intro=false){
 const p=await load(s),q=bonus?p.special[i]:p.queue[i];
 const {correct,cardId,...shown}=q;
 const {result,responded,suit,roundSummary,showFactAt,...rest}=s;
 const roundStart=intro||!s.roundStart?s.scores||Object.fromEntries(s.roster.map(id=>[id,0])):s.roundStart;
 await write({...rest,roundStart,index:i,indexKey:(bonus?'b':'')+i,phase:intro?'intro':'question',q:intro?{type:q.type}:shown,
  choices:q.options?.length||0,...(bonus?{suit:correct}:{}),paused:false,deadline:now()+(bonus?8:s.seconds)*1000});
 if(!intro&&!bonus&&!demo)remember(q.cardId);
}
async function next(){
 const s=g,p=await load(s);
 if(s.q.type!=='egg'&&p.special?.[s.index]&&s.phase!=='question')return open(s,s.index,true);
 const i=s.index+1;
 if(i>=s.total)return write({...s,phase:'end',paused:false});
 return open(s,i,false,p.queue[i].type!==p.queue[s.index].type);
}
async function reveal(){
 const s=g;if(s.phase!=='question'||posting)return;
 const p=await load(s),q=s.q.type==='egg'?p.special[s.index]:p.queue[s.index];
 const data=await read('answers/'+s.id+'/'+s.indexKey)||{};
 if(g.phase==='question'&&s.indexKey===g.indexKey&&g.id===s.id){
  const result=resolve(s,q,data);
  if(s.autoFacts!==false&&lookup(q.cardId,L()))result.showFactAt=now()+8000;
  if(!p.queue[s.index+1]||p.queue[s.index+1].type!==p.queue[s.index].type){
   result.roundSummary=Object.fromEntries(vals(s.roster).map(i=>[i,result.scores[i]-(s.roundStart?.[i]||0)]));
  }
  await write(result);
 }
}
async function submit(v){
 if(posting||busy||answer!=null||g.phase!=='question'||g.paused||!g.cast[uid]||!validChoice(g.q,v)||now()>g.deadline)return;
 posting=true;
 try{await set(db('answers/'+key+'/'+uid),{value:v,at:serverTimestamp()})}
 catch{say(T('Invio non riuscito. Controlla il tempo e la connessione.','Submission failed. Check the timer and connection.'))}
 finally{posting=false}
}
function controls(){
 if(!host)return;
 let html='';
 if(g.phase==='question')html=btn('pause',g.paused?T('Riprendi','Resume'):T('Pausa','Pause'),'alt')+btn('reveal',T('Rivela','Reveal'))+btn('skip',T('Salta','Skip'),'alt');
 if(g.phase==='intro')html=btn('begin',T('Inizia round','Start round'));
 if(g.phase==='reveal'&&lookup(g.q.cardId,L()))html=btn('facts',T('Curiosità','Fact'),'alt');
 if(g.phase==='facts')html=btn('back',T('Risultati','Results'),'alt');
 if(g.phase==='facts'||g.phase==='reveal')html+=btn('next',T('Continua','Continue'));
 app.insertAdjacentHTML('beforeend',`<div class="host"><div class="actions">${html}</div>
 ${canLeave(g)?btn('parkQuiz',T('Pausa e torna in Hotel','Pause and return to Hotel'),'alt'):''}
 <details ${g.phase==='end'?'open':''}><summary>${T('Gestisci partita','Game settings')}</summary>${g.night?btn('return',g.phase==='end'?T('Salva punti e torna in hotel','Bank points and return to hotel'):T('Termina quiz e salva punti','Finish quiz and bank points')):btn('restart',T('Ricomincia','Restart'))+btn('end',T('Torna alla lobby','Back to lobby'),'alt')}</details></div>`);
 bind('parkQuiz',parkQuiz);
 bind('return',()=>{if(g.phase==='end'||confirm(T('Interrompi il quiz e salva i punti già assegnati?','Stop quiz and keep awarded points?')))return backToHotel()});
 const duringToast=fn=>()=>scene(settings,now()).real?say(T('Attendi la fine del brindisi.','Wait for the toast to finish.')):fn();
 bind('begin',duringToast(()=>open(g,g.index)));bind('next',duringToast(next));bind('skip',duringToast(next));bind('reveal',duringToast(reveal));
 bind('facts',showFact);
 bind('back',()=>update(db('state'),{phase:'reveal',showFactAt:null}));
 bind('pause',duringToast(()=>update(db('state'),g.paused?{paused:false,deadline:now()+g.remaining}:{paused:true,remaining:Math.max(0,g.deadline-now())})));
 bind('end',()=>{if(g.phase==='end'||confirm(T('Terminare?','End game?')))return write(config())});
 bind('restart',()=>{if(confirm(T('Nuova partita da zero?','Start a fresh game?')))return start()});
}
async function showFact(){
 if(g.phase==='reveal'&&lookup(g.q.cardId,L()))await update(db('state'),{phase:'facts',showFactAt:null});
}
function render(){
 if(!ready)return;
 document.body.classList.toggle('is-host',host);
 introLang();
 direct(g);
 if(g.phase==='lobby'&&editing)return;
 if(g.phase!=='lobby')editing=false;
 document.body.dataset.phase=g.phase;document.body.dataset.game=g.q?.type||'';
 if(hotel.render(g)){last='';fx?.update(g);return}
 const id=[g.id,g.phase,g.indexKey,L(),answer].join('/');
 if(g.phase==='lobby'){
  last='';if(!players[uid])profile();else lobby();
 }else if(last!==id){
  const draft=$('estimate')?.value,same=last&&last.split('/')[2]===g.indexKey;
  last=id;
  app.innerHTML=stage(g,L(),uid,answer,demo);
  app.querySelectorAll('[data-answer]').forEach(el=>el.onclick=()=>submit(+el.dataset.answer));
  if($('numeric')){
   if(same&&draft)$('estimate').value=draft;
   $('numeric').onsubmit=e=>{
    e.preventDefault();const value=$('estimate').value.trim().replace(',','.');
    if(!value||!validChoice(g.q,Number(value)))say(T('Inserisci un numero valido','Enter a valid number'));
    else submit(+value);
   };
  }
  controls();
  if(!same||g.phase!=='question'||answer!=null)window.scrollTo(0,0);
 }
 if($('pause'))$('pause').textContent=g.paused?T('Riprendi','Resume'):T('Pausa','Pause');
 if($('progress'))$('progress').innerHTML=progress(g,g.cast,L());
 tick(g,L(),now());fx?.update(g);
}
function sync(v){
 g=v||defaults;
 const k=g.phase==='question'?g.id+'/'+g.indexKey:'';
 if(key!==k){
  offs.forEach(f=>f());offs=[];answer=null;raw={};key=k;
  if(k){
   const path='answers/'+k;
   offs.push(watch(path+'/'+uid,v=>{if(key===k){answer=v?.value??null;render()}}));
   if(host)offs.push(watch(path,v=>{
    if(k!==key)return;
    raw=v||{};
    const responded=vals(g.roster).filter(i=>validChoice(g.q,raw[i]?.value));
    if(responded.join(',')!==vals(g.responded).join(','))update(db('state'),{responded}).catch(e=>say(e.message));
   }));
  }
 }
 render();
}
function tools(){
 $('tools').innerHTML=`<label>IT / EN <select id="personal"><option value="auto">Auto</option><option>it</option><option>en</option></select></label>${host?'<label>TV <select id="roomLang"><option>it</option><option>en</option></select></label>':''}`;
 $('personal').onchange=e=>{
  const name=$('name')?.value,ava=document.querySelector('[name=avatar]:checked')?.value;
  personal=e.target.value;localStorage.setItem('mm-language',personal);
  if(editing){profile();$('name').value=name;document.querySelector('[name=avatar][value="'+ava+'"]').checked=true}
  render();
 };
 if(host)$('roomLang').onchange=e=>update(db('state'),{lang:lang(e.target.value)}).catch(e=>say(e.message));
 $('extras').innerHTML=demo?'':`<div class="reactions">${['😂','❤️','👏','😱','🥂','🔥'].map(x=>`<button class="alt">${x}</button>`).join('')}</div>`;
 $('extras').querySelectorAll('button').forEach(b=>b.onclick=()=>set(db('reactions/'+uid),{emoji:b.textContent,at:serverTimestamp()}).catch(()=>say(T('Attendi un momento','Wait a moment'))));
 if(host){
  $('mixer').innerHTML='<details><summary>♫ Audio TV</summary><label><input id="music" type="checkbox"> Jazz / MP3</label><input id="volume" aria-label="Music volume" type="range" max="100"><label><input id="effects" type="checkbox"> Effetti / Effects</label></details>';
  const box=document.createElement('div');
  $('tools').after(box);
  const saveShow=patch=>update(db('audio'),{music:settings.music,volume:settings.volume,effects:settings.effects,...patch});
  const refreshPanel=midnightPanel(box,now,()=>settings,saveShow,()=>g,T);
  watch('audio',v=>{
   settings={music:true,volume:30,effects:true,...v};refreshPanel();$('volume').value=settings.volume;$('music').checked=settings.music;$('effects').checked=settings.effects;fx?.settings(settings);
  });
  $('mixer').onchange=()=>update(db('audio'),{volume:+$('volume').value,music:$('music').checked,effects:$('effects').checked}).catch(e=>say(e.message));
 }
}
async function init(){
 if(params.has('create')&&!demo)return create();
 if(!/^[A-Z]{4}$/.test(code))throw Error('Codice non valido / Invalid code');
 const meta=await read('meta');if(!meta)throw Error('Stanza inesistente / Room not found');
 host=meta.host===uid;
 if(demo){const node=document.createElement('div');$('mixer').after(node);fx=(await import('./sound.js?v=100')).soundtrack(node,now)}
 if(demo)await write(defaults);
 g=await read('state')||defaults;players=await read('players')||{};
 tools();ready=true;say('');
 watch('players',p=>{players=p||{};if(g.phase==='lobby'&&!editing)render()});
 watch('state',sync);
 let retry=0;
 setInterval(()=>{
  fx?.update(g);
  // A host may explicitly resume after the toast. Never unpause a manual pause.
  if(host&&scene(settings,now()).real){
   if(!busy&&!posting&&g.phase==='question'&&!g.paused&&now()>=retry){
    retry=now()+650;
    const remain=Math.max(0,g.deadline-now());
    act(()=>update(db('state'),{paused:true,remaining:remain}))();
   }
   if(g.phase==='question')tick(g,L(),now());
   return;
  }
  if(host&&g.phase==='reveal'&&g.showFactAt&&now()>=g.showFactAt&&!busy&&now()>=retry){
   retry=now()+1500;act(showFact)();
  }
  if(g.phase!=='question')return;
  tick(g,L(),now());
  if(host&&!g.paused&&!busy&&!posting&&now()>=retry&&(now()>=g.deadline||vals(g.roster).every(i=>validChoice(g.q,raw[i]?.value)))){
   retry=now()+1000;act(reveal)();
  }
 },100);
}
init().catch(e=>say(/permission/i.test(e.message)?'Pubblica le regole Firebase V9 / Check Firebase rules':e.message));

}
phoneBoot().catch(e=>document.getElementById("status").textContent="V10 · Accesso / Sign in · "+e.message);
