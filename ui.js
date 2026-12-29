import {artwork} from './atlas.js?v=100';
import {lookup} from './facts.js?v=100';
import {titles} from './game.js?v=100';
import {tr,titlesEN,localQ} from './i18n.js?v=100';
import {animals} from './roles.js?v=100';
export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const vals=o=>Object.values(o||{});
export const title=(k,l)=>k==='egg'?'Midnight Bonus':(l==='en'?titlesEN:titles)[k];
export const modes={casual:'Casual',classic:'Classic',hard:'Hardcore'};
export const cats={fun:['Commedia','Comedy'],deep:['Segreti','Secrets'],hot:['After Dark','After Dark'],shame:['Senza filtri','No Filter']};
export function avatar(p,l='it'){
 const n=animals[p?.avatar]?p.avatar:0;
 return `<span class="avatar" role="img" aria-label="${animals[n][+(l==='en')]}" style="background-position:${n%4*100/3}% ${Math.floor(n/4)*50}%"></span>`;
}
export const person=(p,l)=>`<span class="who">${avatar(p,l)}<b>${esc(p?.name||'?')}</b></span>`;
export const cast=(players,l)=>`<div class="cast">${vals(players).map(p=>person(p,l)).join('')}</div>`;
const rules={
 social:['Vota come pensi voterà il gruppo. +100 se scegli una delle risposte più popolari.','Predict the group vote. +100 for picking any top answer.'],
 mind:['Chi è di scena risponde sinceramente. Gli altri guadagnano 100 punti se indovinano la sua risposta.','The featured player answers honestly. Everyone else gets 100 points for guessing their choice.'],
 reverse:['Scegli il contrario della verità. Ogni risposta giusta di fila vale 100 punti in più. Un errore azzera la serie.','Choose the opposite of the truth. Each consecutive hit is worth 100 more. A miss resets the streak.'],
 number:['Scrivi una stima. Chi si avvicina di più vince 100 punti, anche a pari merito.','Type an estimate. The closest guesses earn 100 points. Ties count.'],
 quiz:['Scegli la risposta esatta per guadagnare 100 punti.','Choose the right answer for 100 points.']
};
export function speed(mode,l){
 const T=(a,b)=>tr(l,a,b);
 return mode==='casual'?T('La velocità non conta.','Speed does not affect points.'):
 T('Prima risposta giusta +25.','First correct answer +25.')+(mode==='hard'?T(' Ultima giusta −25, solo con almeno due risposte giuste e senza parità in coda.',' Last correct −25, only with two or more correct answers and no tie for last.'):'');
}
export function program(g,l){
 const T=(a,b)=>tr(l,a,b);
 return `<div class="program"><div class="kicker">${modes[g.mode]} · ${g.seconds} s ${g.bonus?' · ✦ Bonus':''}</div>
 ${vals(g.plan).map((p,i)=>`<span data-kind="${esc(p.type)}">${i+1}. ${title(p.type,l)} × ${+p.count}</span>`).join('')||T('Scegli i giochi dal telefono host','Pick games on the host phone')}
 <small>${vals(g.cats).map(k=>cats[k]?.[+(l==='en')]).join(' · ')}</small></div>`;
}
export function progress(g,players,l){
 const ids=vals(g.roster),done=vals(g.responded);
 return `<b>${done.length} / ${ids.length} ${tr(l,'risposte','answered')}</b><div class="bar"><span style="width:${done.length*100/ids.length}%"></span></div>
 <div class="cast">${ids.map(i=>`<span class="${done.includes(i)?'answered':'pending'}">${done.includes(i)?'✓':'…'} ${person(players[i],l)}</span>`).join('')}</div>`;
}
const rank=(ids,s,i)=>1+ids.filter(x=>(s?.[x]||0)>(s?.[i]||0)).length;
const signed=n=>n>0?'+'+n:String(n);
function board(g,q,l,final){
 const T=(a,b)=>tr(l,a,b),p=g.cast,s=g.scores||{},r=g.result||{},ids=vals(g.roster).sort((a,b)=>(s[b]||0)-(s[a]||0));
 const records=ids.map(i=>{
  const place=rank(ids,s,i),d=rank(ids,r.previousScores,i)-place,v=r.ballots?.[i];
  const pts=r.points?.[i]||0,bonus=vals(r.fastest).includes(i)?'⚡':vals(r.slowest).includes(i)?'−25':'';
  return `<div class="row ${place===1?'lead':''}"><b>${place}.</b>${person(p[i],l)}
  ${final?'':`<span>${v==null?'—':esc(q.options?.[v]??v)}</span><b class="gain">${signed(pts)} <small>${bonus}</small></b>`}
  <strong>${s[i]||0}</strong>${final?'':`<span class="move">${d>0?'▲'+d:d<0?'▼'+(-d):'–'}</span>`}</div>`;
 }).join('');
 if(final){
  const winners=ids.filter(i=>rank(ids,s,i)===1&&s[i]>0);
  return `<div class="final"><div class="kicker">✦ ${T('Gran finale','Grand finale')} ✦</div>
  <h2>${winners.length>1?T('Vittoria a pari merito','Joint winners'):winners.length?T('Vince la serata','Tonight’s winner'):T('Nessun punto assegnato','No points scored')}</h2>
  <div class="podium">${winners.map(i=>person(p[i],l)).join('')}</div>
  ${winners.length?`<h3>${s[winners[0]]} ${T('punti','points')}</h3>`:''}<div class="board">${records}</div></div>`;
 }
 return `<div class="board"><div class="row columns"><b>#</b><span>${T('Nome','Name')}</span><span>${T('Risposta','Answer')}</span><span>${T('Punti','Gain')}</span><span>Tot.</span><span>±</span></div>${records}</div>`;
}
function reveal(g,q,l,uid){
 const T=(a,b)=>tr(l,a,b),r=g.result,w=vals(r.winners),a=vals(r.ballots);
 const val=q.type==='mind'&&!w.length?T('Nessuna risposta','No answer'):q.type==='number'?q.correct:w.map(i=>q.options[i]).join(' · ')||T('Nessun voto','No votes');
 const best=Math.max(0,...vals(r.points)),leaders=vals(g.roster).filter(i=>best&&r.points[i]===best);
 const label=q.type==='social'&&!a.length?T('Votazione chiusa','Voting closed'):q.type==='social'?T('Il voto del tavolo','The table voted'):q.type==='mind'?T('Scelta del protagonista','Their choice'):q.type==='reverse'?T('Risposta da dare','Play the opposite'):T('Risposta esatta','Correct answer');
 const top=Math.max(0,...vals(g.roundSummary));
 const round=top&&q.type!=='egg'?'<div class="round-win">'+T('Round vinto da ','Round won by ')+vals(g.roster).filter(i=>g.roundSummary[i]===top).map(i=>esc(g.cast[i].name)).join(' · ')+' · +'+top+'</div>':'';
 const freq=q.type==='social'&&a.length?`<small>${w.map(i=>esc(q.options[i])+' '+Math.round(r.counts[i]*100/a.length)+'%').join(' · ')}</small>`:'';
 return `<div class="split"><div><div class="verdict"><div class="kicker">${label}</div><h3>${esc(val)}</h3>${freq}
 ${q.type==='reverse'?T('Nella realtà è ','Actually ')+esc(q.options[1-q.correct]):''}</div>
 <div class="winners"><div class="kicker">${best?T('Vince la mano','Hand winners')+' · +'+best:T('Nessun punto in questa mano','No points this hand')}</div>${leaders.map(i=>esc(g.cast[i].name)).join(' · ')||''}</div>${round}
 ${uid&&r.points?.[uid]!=null?`<p>${T('Tu','You')} · ${signed(r.points[uid])} ${T('punti','points')} · ${g.scores[uid]} tot.</p>`:''}
 ${vals(r.fastest).length?`<small>⚡ +25 ${T('già inclusi','included')} ${vals(r.slowest).length?T(' · Anche il −25 è già incluso',' · −25 also included'):''}</small>`:''}
 </div>${board(g,q,l,false)}</div>`;
}
export function stage(g,l,uid,answer,demo=false){
 const T=(a,b)=>tr(l,a,b),q=localQ(g.q,l),k=q.type,tv=!uid;
 const head=`<div class="kicker game-title">${title(k,l)} ${k==='egg'?'· +50':' · '+(g.index+1)+' / '+g.total}</div>`;
 if(g.phase==='end')return board(g,q,l,true);
 if(g.phase==='intro')return `<div class="feature"><div class="kicker">${T('Come si gioca','How to play')} · ${modes[g.mode]}</div><h2>${title(k,l)}</h2><p>${rules[k][+(l==='en')]}</p>
 ${['reverse','quiz'].includes(k)?`<p>${speed(g.mode,l)}</p>`:''}${g.bonus?`<small>✦ ${T('Se compare una carta sulla TV, tocca il seme sul telefono per 50 punti.','If a card appears on TV, tap its suit on your phone for 50 points.')}</small>`:''}</div>`;
 const heading=head+`<h2>${esc(q.text)}</h2>`+(q.art?artwork(q.art,l):"");
 if(g.phase==='facts'){
  const f=lookup(q.cardId,l);
  const truth=k==='reverse'?T('Nella realtà · ','Actually · ')+q.options[1-q.correct]:q.options?.[q.correct]??q.correct;
  return heading+'<article class="feature dossier"><div class="kicker">'+T('Lo sapevi?', 'Did you know?')+'</div><h3>'+esc(truth)+'</h3>'+
    (f?'<p>'+esc(f.text)+'</p><a href="'+esc(f.url)+'" target="_blank" rel="noopener noreferrer">'+T('Fonte','Source')+' · '+esc(f.name)+' ↗</a>':'')+'</article>';
 }
 if(g.phase==='reveal')return heading+reveal(g,q,l,uid)+(g.showFactAt?'<div class="reel">'+T('A seguire · Curiosità','Up next · Did you know?')+'</div>':'');
 const msg=k==='reverse'?T('Rispondi al contrario!','Answer the opposite!'):k==='mind'?(uid===q.target?T('Rispondi sinceramente','Answer honestly'):T('Indovina la scelta di ','Guess the choice of ')+esc(g.cast[q.target].name)):'';
 let choices='';
 if(k==='egg'&&(tv||demo))choices=`<div class="card">${q.options[g.suit]}</div>`;
 if(uid&&!vals(g.roster).includes(uid))choices+=T('Giocherai dalla prossima partita','You can play in the next game');
 else if(answer!=null)choices+=`<div class="sent">✓ ${esc(q.options?.[answer]??answer)}<small>${T('Risposta registrata','Answer recorded')}</small></div>`;
 else if(k==='egg'&&tv){}
 else if(q.options)choices+=`<div class="choices">${q.options.map((o,i)=>`<${tv?'div':'button'} class="choice" data-answer="${i}"><span>${String.fromCharCode(65+i)}</span>${q.people?person(g.cast[q.people[i]],l):esc(o)}</${tv?'div':'button'}>`).join('')}</div>`;
 else choices+=tv?T('Invia la stima dal telefono','Enter your guess on your phone'):`<form id="numeric"><label>${T('La tua stima','Your estimate')}<input id="estimate" required inputmode="decimal" autocomplete="off"></label><button>${T('Invia','Send')}</button></form>`;
 return heading+`<div class="timer"><span id="clock"></span> ${msg}</div>${choices}<div id="progress"></div>`;
}
export function tick(g,l,now){
 if(!$('clock')||g.phase!=='question')return;
 const left=Math.max(0,Math.ceil((g.paused?g.remaining:g.deadline-now)/1000));
 $('clock').textContent=g.paused?tr(l,'Pausa','Paused'):left+' s';
 $('clock').classList.toggle('last',left<=5);
 document.querySelectorAll('button.choice,#numeric button').forEach(b=>b.disabled=g.paused||!left);
}
export function fit(){
 const box=$('app');
 if(!box)return;
 box.style.transform='';
 if(box.scrollHeight>box.clientHeight||box.scrollWidth>box.clientWidth)box.style.transform='scale('+Math.min(1,box.clientHeight/box.scrollHeight,box.clientWidth/box.scrollWidth)+')';
}
