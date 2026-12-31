// Only imported by the TV and the offline rehearsal.
export function soundtrack(box,now){
 let context,track,gain,armed=false,local='',remote={music:true,volume:30,effects:true};
 let lastBell='',current='',lastTick='',ticking,first=true;
 const buffers={};
 box.innerHTML=`<button id="enable">♫ Attiva audio TV</button><label class="file">Scegli MP3<input id="song" type="file" accept="audio/mpeg,.mp3"></label><span id="sound-note" role="status"></span>`;
 const button=box.querySelector('#enable'),note=box.querySelector('#sound-note');
 function stop(){if(ticking){try{ticking.stop()}catch{}ticking=null}}
 function play(key,offset=0){
  if(!armed||!remote.effects||!buffers[key])return;
  const node=context.createBufferSource();
  node.buffer=buffers[key];node.connect(context.destination);
  node.start(0,offset);return node;
 }
 function adjust(){
  if(!track)return;
  const v=Math.max(0,Math.min(1,remote.volume/100));
  if(gain)gain.gain.setTargetAtTime(v,context.currentTime,.06);
  else track.volume=v;
  if(!armed||!remote.music)track.pause();
  else if(track.paused)track.play().catch(()=>{note.textContent='Premi di nuovo ♫ / Press ♫ again'});
 }
 function enable(){
  note.textContent='';
  if(!track){
   track=new Audio('jazz.mp3');track.loop=true;
   try{
    context=new (window.AudioContext||window.webkitAudioContext)();
    gain=context.createGain();gain.connect(context.destination);
    context.createMediaElementSource(track).connect(gain);
    for(const k of ['bell','applause','tick']){
     fetch(k+'.mp3').then(r=>r.arrayBuffer()).then(b=>context.decodeAudioData(b))
      .then(b=>buffers[k]=b).catch(()=>note.textContent='Effetto non disponibile · '+k);
    }
   }catch{note.textContent='Effetti non supportati / Effects unavailable'}
  }
  if(context)context.resume().catch(()=>{});
  if(local&&track.src!==local)track.src=local;
  armed=true;button.textContent='♫ Audio TV · ON';adjust();
 }
 button.onclick=()=>{
  if(armed){armed=false;stop();adjust();context?.suspend();button.textContent='♫ Attiva audio TV'}
  else enable();
 };
 box.querySelector('input').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  if(local)URL.revokeObjectURL(local);
  local=URL.createObjectURL(f);enable();note.textContent=f.name;
 };
 return {
  celebrate(){stop();play('bell');play('applause')},
  settings(s){remote={...remote,...s};if(!remote.effects)stop();adjust()},
  update(g){
   const key=[g.id,g.index,g.q?.type,g.phase,g.display].join('/');
   if(key!==current){
    stop();current=key;lastTick='';
    if(g.phase==='hotel'&&g.display==='arrival'&&!first)play('bell');
    if(g.phase==='reveal'&&lastBell!==key){lastBell=key;if(!first)play('bell')}
    if(!first&&(g.phase==='end'||g.phase==='finished'))play('applause');
    first=false;
   }
   const ms=g.deadline-now();
   if(g.phase!=='question'||g.paused||ms<=0){stop();lastTick='';return}
   if(ms<=5000&&armed&&remote.effects&&buffers.tick&&lastTick!==g.deadline){
    lastTick=g.deadline;ticking=play('tick',Math.max(0,Math.floor(5-ms/1000)));
   }
  }
 };
}
