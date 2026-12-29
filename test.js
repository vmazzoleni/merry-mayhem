// Local rehearsal. Same views, host and scoring as production, entirely in memory.
export const uid='host',now=Date.now,serverTimestamp=now,room=(code,path)=>path;
const data={meta:{host:uid},players:{}},listeners=new Map();
const ids=['Olmo','Vincenzo','Timon','Neno','Mattia','Alessiandro','Fabio'];
ids.forEach((name,i)=>data.players['bot'+i]={name,avatar:i+1,role:i%4});
const read=path=>path.split('/').reduce((o,k)=>o?.[k],data);
const snap=p=>({val:()=>JSON.parse(JSON.stringify(read(p)??null)),exists:()=>read(p)!=null});
export const get=async p=>snap(p);
export function onValue(p,cb){
 const token={p,cb};listeners.set(token,true);
 queueMicrotask(()=>{if(listeners.has(token))cb(snap(p))});
 return ()=>listeners.delete(token);
}
export async function set(p,v){
 const path=p.split('/'),key=path.pop(),node=path.reduce((o,k)=>o[k]??={},data);
 node[key]=JSON.parse(JSON.stringify(v));
 for(const {p:k,cb} of listeners.keys())if(k===p||p.startsWith(k+'/')||k.startsWith(p+'/'))cb(snap(k));
 if(p==='state')bots(v);
}
export const update=(p,v)=>set(p,{...read(p),...v});
let last='',epoch=0;
function bots(g){
 const key=g.id+'/'+g.indexKey;
 if(g.phase!=='question'){last='';epoch++;return}
 if(last===key)return;
 const turn=++epoch;
 last=key;
 ids.forEach((_,i)=>{
  const go=()=>{
   const s=data.state;
   if(turn!==epoch||s.phase!=='question'||s.id+'/'+s.indexKey!==key||read('answers/'+key+'/bot'+i))return;
   if(s.paused)return setTimeout(go,200);
   if(now()>s.deadline)return;
   const value=g.q.options?Math.floor(Math.random()*g.q.options.length):Math.round(data.private.queue[g.index].correct*(.6+.8*Math.random()));
   set('answers/'+key+'/bot'+i,{value,at:now()});
  };
  setTimeout(go,450+i*520);
 });
}
