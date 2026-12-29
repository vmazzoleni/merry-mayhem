// Keep the native full-screen action on the display that receives the gesture.
export function screenControl(button,status,fit){
 const doc=document,root=doc.documentElement;
 const active=()=>!!(doc.fullscreenElement||doc.webkitFullscreenElement||doc.webkitCurrentFullScreenElement||doc.webkitIsFullScreen);
 let timeout;
 function label(){
  const en=root.lang==='en';
  button.setAttribute('aria-pressed',String(active()));
  button.textContent=active()?(en?'⤡ Exit':'⤡ Esci'):(en?'⛶ Fullscreen':'⛶ Schermo intero');
 }
 function refresh(){label();requestAnimationFrame(fit)}
 function fallback(){
  const note=root.lang==='en'?'Fullscreen unavailable here. Try the browser menu.':'Schermo intero non disponibile qui. Prova il menu del browser.';
  status.textContent=note;clearTimeout(timeout);
  timeout=setTimeout(()=>{if(status.textContent===note)status.textContent=''},5500);
 }
 button.onclick=async()=>{
  try{
   const exit=active(),owner=exit?doc:root;
   const fn=exit?(doc.exitFullscreen||doc.webkitExitFullscreen||doc.webkitCancelFullScreen):
    (root.requestFullscreen||root.webkitRequestFullscreen||root.webkitRequestFullScreen);
   if(!fn)return fallback();
   await fn.call(owner);
   refresh();
  }catch{fallback()}
 };
 for(const event of ['fullscreenchange','webkitfullscreenchange'])doc.addEventListener(event,refresh);
 for(const event of ['fullscreenerror','webkitfullscreenerror'])doc.addEventListener(event,fallback);
 window.addEventListener('resize',refresh);
 label();return label;
}
