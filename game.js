import {topic} from './facts.js?v=100';
import {socialEN,mindEN,quizEN,reverseEN,numberEN} from './questions-en.js?v=100';
import {social,mind,quiz,reverse,number,titles} from './questions.js?v=100';
import {scene} from './roles.js?v=100';
export {titles};
export const shuffle=a=>{
  a=[...a];
  for(let i=a.length-1;i>0;i--){
    let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
  }
  return a;
};
const banks={social,mind,quiz,reverse,number};
const english={social:socialEN,mind:mindEN,quiz:quizEN,reverse:reverseEN,number:numberEN};
const original={quiz:40,reverse:40,number:40,social:44,mind:36};
export const available=(type,cats,theme)=>banks[type].filter((x,i)=>type==='quiz'&&theme&&theme!=='mix'?(theme==='geo'?!!x[3]:(x[3]?.kind||'classic')===theme):!['social','mind'].includes(type)||cats.includes(x[0]));
const key='mm-v8-seen';
export function recent(){
 try{
  const value=JSON.parse(localStorage.getItem(key)||'[]');
  if(Array.isArray(value))return value.filter(v=>typeof v==='string');
 }catch{}
 return [];
}
export function remember(id){
 if(!id)return;
 try{localStorage.setItem(key,JSON.stringify([...recent().filter(x=>x!==id),id].slice(-1000)))}catch{}
}
export function build(plan,cats,players,history=recent(),theme){
 const ids=Object.keys(players),out=[],usedTopics=new Set();
 if(ids.length<2)throw Error('Servono due giocatori / Two players needed');
 for(const {type,count} of plan){
  const pool=available(type,cats,theme),cast=shuffle(ids);
  if(!Number.isInteger(count)||count<1||count>pool.length)throw Error(titles[type]+' · max '+pool.length);
  // First draw unseen new material, then the older deck, then least recently seen.
  const rank=d=>{
   const age=history.indexOf(d.id);
   return age>=0?1000+age: d.fresh?0:1;
  };
  const deck=pool.map(x=>{
   const pos=banks[type].indexOf(x);
   return {x,pos,id:type+pos,fresh:pos>=original[type]};
  });
  if(type==='social')for(const tag of cats)deck.push({tag,fresh:false,id:'scene-'+tag});
  let remaining=shuffle(deck);
  for(let n=0;n<count;n++){
   remaining.sort((a,b)=>rank(a)-rank(b));
   let index=remaining.findIndex(x=>rank(x)===rank(remaining[0])&&!usedTopics.has(topic(x.id)));
   if(index===-1)index=0;
   const d=remaining.splice(index,1)[0],x=d.x,en=english[type][d.pos];
   if(topic(d.id))usedTopics.add(topic(d.id));
   const a=cast[n%ids.length], b=cast[(n+1)%ids.length];
   const fmt=s=>s.replace(/\{([ab])\}/g,(_,k)=>players[k==='a'?a:b].name);
   let q={type,cardId:d.id};
   if(d.tag){
    q={...scene(d.tag,a,b,players,Math.floor(Math.random()*3)),cardId:d.id};
   }else if(type==='social'||type==='mind'){
    q.text=fmt(x[1]);q.textEN=fmt(en[0]);
    q.options=x[2]?x[2].map(fmt):ids.map(i=>players[i].name);
    q.optionsEN=en[1]?en[1].map(fmt):q.options;
    if(!x[2])q.people=ids;
    if(type==='mind')q.target=a;
   }else{
    q.text=x[0];q.textEN=Array.isArray(en)?en[0]:en;
    if(type==='quiz'){
     if(x[3])q.art=x[3];
     const order=shuffle(x[1].map((_,i)=>i));
     q.options=order.map(i=>x[1][i]);q.optionsEN=order.map(i=>en[1][i]);q.correct=order.indexOf(x[2]);
    }else if(type==='reverse'){
     q.options=['Vero','Falso'];q.optionsEN=['True','False'];q.correct=x[1]?1:0;
    }else q.correct=x[1];
   }
   out.push(q);
  }
 }
 return out;
}
export const validChoice=(q,v)=>Number.isFinite(v)&&Math.abs(v)<=1e12&&(!q.options||(Number.isInteger(v)&&v>=0&&v<q.options.length));
export function score(q,answers,ids,streaks={},times={},mode='classic'){
 const valid=ids.filter(i=>validChoice(q,answers[i]));
 const points={},next={...streaks},counts=(q.options||[]).map((_,j)=>valid.filter(i=>answers[i]===j).length);
 let winners=[],fastest=[],slowest=[];
 if(q.type==='social'&&valid.length)winners=counts.flatMap((n,j)=>n===Math.max(...counts)?[j]:[]);
 if(q.type==='mind'&&valid.includes(q.target))winners=[answers[q.target]];
 if(['quiz','reverse','egg'].includes(q.type))winners=[q.correct];
 if(q.type==='number'&&valid.length){
  const distance=i=>Math.abs(answers[i]-q.correct),d=Math.min(...valid.map(distance));
  winners=valid.filter(i=>distance(i)===d);
 }
 for(const i of ids){
  const ok=valid.includes(i)&&(q.type==='number'?winners.includes(i):winners.includes(answers[i]))&&i!==q.target;
  if(q.type==='reverse')next[i]=ok?(next[i]||0)+1:0;
  points[i]=ok?(q.type==='egg'?50:q.type==='reverse'?100*next[i]:100):0;
 }
 if(mode!=='casual'&&['quiz','reverse'].includes(q.type)){
  const eligible=valid.filter(i=>points[i]>0&&Number.isFinite(times[i]));
  const first=Math.min(...eligible.map(i=>times[i])),last=Math.max(...eligible.map(i=>times[i]));
  fastest=eligible.filter(i=>times[i]===first);
  fastest.forEach(i=>points[i]+=25);
  const tail=eligible.filter(i=>times[i]===last);
  if(mode==='hard'&&last>first&&tail.length===1){
   slowest=tail;points[tail[0]]-=25;
  }
 }
 return {points,streaks:next,counts,winners,fastest,slowest};
}
export function resolve(g,q,raw){
 const ids=Object.values(g.roster),a={},times={};
 for(const id of ids){
  const v=raw[id];
  if(v&&validChoice(q,v.value)&&v.at<=g.deadline){a[id]=v.value;times[id]=v.at}
 }
 const result=score(q,a,ids,g.streaks,times,g.mode);
 result.ballots=a;result.previousScores=g.scores||{};
 const scores={...g.scores};
 for(const i of ids)scores[i]=(scores[i]||0)+result.points[i];
 return {...g,phase:'reveal',q,result,scores,streaks:result.streaks,paused:false};
}
export const egg=()=>({type:'egg',text:'Quale seme è apparso sulla TV?',textEN:'Which suit appeared on TV?',options:['♠','♥','♦','♣'],optionsEN:['♠','♥','♦','♣'],correct:Math.floor(Math.random()*4)});
