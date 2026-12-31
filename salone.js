import qr from './qr.js?v=100';
import {cast,program,esc,vals,avatar} from './ui.js?v=100';
import {hotelStage,report} from './hotel.js?v=100';
import {jobs} from './roles.js?v=100';
export function welcome(g,l,players,code,demo=false){
 const en=l==='en';
 const link=new URL('player.html?room='+code+'&v=102',location.href);
 let target='';
 if(!demo){
  const tag=qr(0,'M');tag.addData(link.href);tag.make();
  target=tag.createSvgTag({cellSize:4,margin:16,scalable:true});
 }
 return '<div class="check"><div class="brand">Grand Hotel Midnight</div><div class="brassLine">✦</div><div class="arrival"><div>'+target+'</div><div><div class="kicker">'+(en?'Check in on your phone':'Check-in dal telefono')+'</div><strong>'+esc(code)+'</strong><div>'+(demo?'Demo TV':en?'Scan or enter the room code':'Inquadra il QR o inserisci il codice')+'</div></div></div>'+cast(players,l)+program(g,l)+'</div>';
}
export function salone(g,l,w){
 const en=l==='en',v=g.display;
 if(g.phase==='hotel'&&v==='ambient')return '';
 if(g.phase==='hotel'&&v==='arrival')return '<div class="story"><div class="kicker">Grand Hotel Midnight</div><h2>407</h2><p>'+(en?'The room has been empty for years.<br>So who keeps calling room service?':'La camera è vuota da anni.<br>Chi continua a chiamare il servizio in camera?')+'</p><small>'+(en?'Open your envelope on your phone':'Apri la busta sul telefono')+'</small></div>';
 const list=hotelStage(g,l,w);
 if(g.phase==='hotel'&&v!=='register'){
  const rows=report(g,w),top=rows[0].total;
  return list.split('<div class="ledger')[0]+'<div class="portraits" style="--cols:'+Math.min(4,rows.length)+';--lines:'+Math.ceil(rows.length/4)+'">'+rows.map((r,i)=>'<div class="face '+(r.total&&r.total===top?'best':'')+'"><div class="photo">'+avatar(r.p,l)+'<b>'+String(1+rows.findIndex(x=>x.total===r.total)).padStart(2,'0')+'</b></div><div class="caption"><strong>'+esc(r.p.name)+'</strong><b>'+r.total+'</b></div><div class="role">'+jobs[r.p.avatar].name[+en]+' · '+r.units+'/8</div><meter min="0" max="8" value="'+r.units+'"></meter></div>').join('')+'</div>';
 }
 if(g.phase==='finished'){
  const rows=report(g,w,g.keys,g.bets);
  const winners=rows.filter(r=>r.total&&r.total===rows[0].total);
  return list.replace('<h2>','<div class="laurel">'+winners.map(r=>avatar(r.p,l)).join('')+'</div><h2>');
 }
 return list;
}
