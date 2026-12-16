import { h, flash } from './util.js?v=51';
import { roomRef } from './room.js?v=51';
import { onValue, set, serverTimestamp, remove } from './firebase.js?v=51';
export const tr = (lang,en,it) => lang === 'it' ? it : en;
export function social(code, uid, name, host, lang = () => 'en') {
  const panel = h('section',{class:'social'});
  const title = h('h3',{},'The Gossip Column');
  const feed = h('div',{class:'feed',role:'log','aria-live':'polite'});
  const input = h('input',{maxlength:160,placeholder:'A little gossip…','aria-label':'Message'});
  const send = h('button',{class:'btn',type:'submit'},'Send');
  let last = 0;
  async function post(text,kind) {
    if (!text || Date.now()-last < 1500) return;
    last=Date.now();
    try { await set(roomRef(code,`chat/${uid}`),{name,text,kind,at:serverTimestamp()}); }
    catch(e){flash(e);}
  }
  const form=h('form',{class:'chat-form',onsubmit:async e=>{e.preventDefault();const text=input.value.trim();if(!text || Date.now()-last<1500)return;input.value='';await post(text,'message');}},input,send);
  const reactions=h('div',{class:'reactions'},['🥂','❤️','😂','👀','😱','💋'].map(e=>h('button',{type:'button',onclick:()=>post(e,'reaction'),'aria-label':e},e)));
  const clear=h('button',{class:'btn alt',onclick:()=>remove(roomRef(code,'chat')).catch(flash)},'Clear');
  panel.append(title,feed,...(host?[clear]:[form,reactions]));
  let seen=new Map();
  const unsub=onValue(roomRef(code,'chat'),s=>{
    const rows=Object.entries(s.val()||{}).sort((a,b)=>a[1].at-b[1].at);
    feed.replaceChildren(...rows.slice(-8).map(([id,m])=>h('div',{class:'message'},h('b',{},m.name),h('span',{},m.text))));
    if(host) for(const [id,m] of rows){if(m.kind==='reaction' && Date.now()-m.at<8000 && seen.get(id)!==m.at){const e=h('div',{class:'floating-reaction'},m.text);document.body.append(e);setTimeout(()=>e.remove(),3000);}seen.set(id,m.at);}
    feed.scrollTop=feed.scrollHeight;
  },flash);
  return {panel,unsub,refresh(){title.textContent=tr(lang(),'The Gossip Column','La rubrica dei segreti');clear.textContent=tr(lang(),'Clear','Cancella');send.textContent=tr(lang(),'Send','Invia');input.placeholder=tr(lang(),'A little gossip…','Un piccolo segreto…');}};
}
