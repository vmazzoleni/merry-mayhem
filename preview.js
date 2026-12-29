import {hotelStage} from './hotel.js?v=90';
// Independent TV rehearsal, no sign-in and no writes to the live game.
import {stage,progress,fit,$} from './ui.js?v=90';
import {screenControl} from './screen.js?v=90';
import {build,resolve} from './game.js?v=90';
document.body.classList.add("preview");
const cast=Object.fromEntries(['Vane','AJ','Mia','Luca','Sofia','Leo','Elia'].map((name,i)=>['p'+i,{name,avatar:[0,5,6,9,11,4,1][i]}]));
const roster=Object.keys(cast);
const q=build([{type:'quiz',count:12}],[],cast,[],'places').find(q=>q.art.id===2);
const state={cast,roster,responded:roster.slice(0,4),q,index:0,total:3,deadline:10000,mode:'classic',scores:{}};
const ballots=roster.map((id,i)=>[id,{value:(q.correct+[0,2,0,3,1,0,2][i])%4,at:100+i}]);
const revealed=resolve(state,q,Object.fromEntries(ballots));
const steps=['hotel','question','reveal','facts','end'];
let page=0,lang='it',timer;
$('tools').innerHTML='<button id="language">EN</button><button id="full"></button>';
$('status').textContent='';
const label=screenControl($('full'),$('status'),fit);
document.body.dataset.game='quiz';
function show(){
 clearTimeout(timer);
 const phase=steps[page],it=lang==='it',g={...revealed,phase,showFactAt:phase==='reveal'?Date.now()+8000:null};
 document.documentElement.lang=lang;label();
 document.body.dataset.phase=phase;
 $('language').textContent=it?'EN':'IT';
 const w=Object.fromEntries(roster.map((id,i)=>[id,{a:i%3,b:(i+1)%3,c:i%2,d:i%2}]));
 $('app').innerHTML=page===0?hotelStage({...g,step:2,bank:{p0:325,p1:425,p2:125,p3:220,p4:100,p5:200,p6:75}},lang,w):stage(g,lang);
 document.body.dataset.game=page===0?'':'quiz';
 if(page===1){$('progress').innerHTML=progress(g,cast,lang);$('clock').textContent='12 s'}
 if(page===2)timer=setTimeout(()=>{page=3;show()},8000);
 $('extras').innerHTML='<a href="index.html">Home</a><button id="prev" '+(page?'':'disabled')+'>'+(it?'Indietro':'Back')+'</button><b>Demo TV · '+(page+1)+'/5</b><button id="advance">'+(it?['Quiz','Rivela','Curiosità','Finale','Ripeti']:['Quiz','Reveal','Fact','Final','Replay'])[page]+'</button>';
 $('advance').onclick=()=>{page=(page+1)%steps.length;show()};
 $('prev').onclick=()=>{page=Math.max(0,page-1);show()};
 fit();
}
$('language').onclick=()=>{lang=lang==='it'?'en':'it';show()};
addEventListener('resize',fit);
show();
