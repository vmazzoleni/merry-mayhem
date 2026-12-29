import {cinema} from './regia.js?v=100';
import {salone,welcome} from './salone.js?v=100';
import {stage,progress,fit,$} from './ui.js?v=100';
import {screenControl} from './screen.js?v=100';
import {build,resolve} from './game.js?v=100';
const direct=cinema();
document.body.classList.add('preview');
const cast=Object.fromEntries(['Vane','Olmo','Vincenzo','Timon','Neno','Mattia','Alessiandro','Fabio'].map((name,i)=>['p'+i,{name,avatar:[0,5,6,10,11,4,1,2][i]}]));
const roster=Object.keys(cast),plan=['quiz','social','mind','reverse','number'].map(type=>({type,count:1}));
const q=build([{type:'quiz',count:12}],[],cast,[],'places').find(q=>q.art.id===2);
const state={cast,roster,responded:roster.slice(0,4),q,index:0,total:5,mode:'classic',scores:{},plan,seconds:20,cats:['fun']};
const ballots=roster.map((id,i)=>[id,{value:(q.correct+[0,2,0,3,1,0,2,1][i])%4,at:100+i}]);
const revealed=resolve({...state,deadline:10000},q,Object.fromEntries(ballots));
const cards=build(plan,['fun'],cast,[]);
const steps=[{phase:'hotel',display:'ambient'},{phase:'lobby'},...['arrival','portraits','register'].map(display=>({phase:'hotel',display})),
 {phase:'intro'},{phase:'question'},revealed,{phase:'facts'},
 ...cards.slice(1).flatMap((q,j)=>['intro','question'].map(phase=>({phase,q,index:j+1,indexKey:String(j+1)}))),{...revealed,phase:'end'},{phase:'finished'}];
let page=0,lang='it';
$('tools').innerHTML='<button id="language">EN</button><button id="full"></button>';
$('status').textContent='';
const label=screenControl($('full'),$('status'),fit);
function show(){
 const it=lang==='it',g={...state,...steps[page],step:2,bank:{p0:325,p1:425,p2:125,p3:220,p4:100,p5:200,p6:75,p7:250}};
 document.documentElement.lang=lang;label();
 document.body.dataset.phase=g.phase;document.body.dataset.game=g.q.type;
 $('language').textContent=it?'EN':'IT';
 const w=Object.fromEntries(roster.map((id,i)=>[id,{a:i%3,b:(i+1)%3,c:i%2,d:i%2}]));
 $('app').innerHTML=g.phase==='lobby'?welcome(g,lang,cast,'DEMO',true):['hotel','finished'].includes(g.phase)?salone(g,lang,w):stage(g,lang);
 if(g.phase==='question'){$('progress').innerHTML=progress(g,cast,lang);$('clock').textContent='12 s'}
 $('extras').innerHTML='<a href="index.html">Home</a><button id="prev" '+(page?'':'disabled')+'>'+(it?'Indietro':'Back')+'</button><b>V10 · '+(page+1)+' / '+steps.length+'</b><button id="advance">'+(it?'Avanti':'Next')+'</button>';
 $('advance').onclick=()=>{page=(page+1)%steps.length;show()};
 $('prev').onclick=()=>{page=Math.max(0,page-1);show()};
 direct(g);fit();
}
$('language').onclick=()=>{lang=lang==='it'?'en':'it';show()};
addEventListener('resize',fit);show();document.fonts?.ready.then(fit);
