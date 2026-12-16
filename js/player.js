import {engine} from "./core/engine.js?v=51";
import {view} from "./games/view.js?v=51";
import {titles} from "./games/catalog.js?v=51";
import {
  db, ensureUser, ref, set, get, update, remove, onValue, onDisconnect, serverTimestamp
} from "./core/firebase.js?v=51";
import { roomRef, normalizeCode, joinRoom } from "./core/room.js?v=51";
import { h, mount, store, flash, friendlyError } from "./core/util.js?v=51";
import games from "./games/registry.js?v=51";

import { social } from "./core/social.js?v=51";
let chat, remote=false, settings={lang:"en",auto:true};
let lang=store.get("playerLang")==="it"?"it":"en";
const t=(en,it)=>lang==="it"?it:en;
const toggle=()=>h("div",{class:"language"},["en","it"].map(l=>h("button",{class:"btn alt","aria-pressed":String(l===lang),onclick:()=>{lang=l;store.set("playerLang",l);if(joined)render();else{code=document.getElementById("code").value;name=document.getElementById("name").value;showJoinForm();}}},l.toUpperCase())));
let round=0,offset=0;
let draft = {};
let eng, allAnswers={}, cfg={type:'quiz',category:'All',rounds:10,seconds:20,auto:true,teamMode:false};
function remotePanel(){const btn=(en,it,fn)=>h('button',{class:'btn alt',onclick:()=>Promise.resolve().then(fn).catch(flash)},t(en,it));const select=(key,values)=>h('select',{'aria-label':key,onchange:e=>cfg[key]=e.target.value},values.map(([v,label])=>h('option',{value:v,selected:cfg[key]===v?true:null},label)));return h('details',{class:'card remote',open:remoteOpen?'':null,ontoggle:e=>remoteOpen=e.currentTarget.open},h('summary',{},t('Host controls · V5.1','Telecomando host · V5.1')),game?null:[h("div",{class:"game-picker"},Object.entries(titles).map(([id,title])=>h("button",{type:"button",class:"btn alt", "aria-pressed":String(cfg.type===id),onclick:()=>{cfg.type=id;render();}},title[lang==="it"?1:0]))),select('type',Object.entries(titles).map(([k,v])=>[k,v[lang==='it'?1:0]])),select('category',['All','Science','Geography','History','Culture','Christmas'].map(x=>[x,x])),h('label',{},t('Rounds','Manche'),h('input',{type:'number',min:1,max:30,value:cfg.rounds,onchange:e=>cfg.rounds=Math.max(1,Math.min(30,Number(e.target.value)||1))})),h('label',{},t('Seconds','Secondi'),h('input',{type:'number',min:10,max:120,value:cfg.seconds,onchange:e=>cfg.seconds=Math.max(10,Math.min(120,Number(e.target.value)||20))})),h('label',{},h('input',{type:'checkbox',checked:cfg.teamMode,onchange:e=>cfg.teamMode=e.target.checked}),t('Teams','Squadre')),h('label',{},h('input',{type:'checkbox',checked:cfg.auto,onchange:e=>cfg.auto=e.target.checked}),t('Automatic','Automatico')),btn('Start','Avvia',()=>eng.start(cfg))],game?[btn('Next / reveal','Avanti / risultati',()=>eng.advance(game.roundId,game.phase)),btn('Pause / resume','Pausa / riprendi',()=>eng.pause()),btn('Lobby','Lobby',()=>eng.close())]:null,btn('Projector language','Lingua proiettore',()=>update(roomRef(code,'settings'),{lang:settings.lang==='en'?'it':'en',auto:true})));}
let remoteOpen=true;
const app = document.getElementById("app");

let uid = null;
let code = "";
let name = "";
let joined = false;
let online = true;
let game = null;
let myAnswer = null;
let listenedRound = null;
let unsubAnswer = null;
let subs = [];

const actions = {
  submitAnswer: (payload) =>
    set(roomRef(code, `answers/${game.roundId}/${game.phase}/${uid}`), { ...payload, at: serverTimestamp() })
};

function showJoinForm(message) {
  joined = false;
  const codeInput = h("input", { id: "code", maxlength: "4", autocapitalize: "characters", autocomplete: "off", placeholder: "ABCD", value: code });
  const nameInput = h("input", { id: "name", maxlength: "16", autocomplete: "off", placeholder: t("Your nickname","Il tuo nome"), value: name });
  const err = h("p", { class: "error" }, message || "");
  const btn = h("button", { class: "btn", type: "submit" }, t("Join","Entra"));

  const form = h("form", {
    class: "joinform",
    onsubmit: async (e) => {
      e.preventDefault();
      btn.disabled = true;
      try {
        await join(codeInput.value, nameInput.value);
      } catch (ex) {
        err.textContent = friendlyError(ex);
        btn.disabled = false;
      }
    }
  },
    h("label", {}, t("Room code","Codice stanza"), codeInput),
    h("label", {}, t("Nickname","Nome"), nameInput),
    btn, err);

  mount(app, h("div", { class: "card" }, h("h1", {}, "Merry Mayhem"), toggle(), form));
}

async function join(rawCode, rawName) {
  const c = normalizeCode(rawCode);
  const n = rawName.trim().replace(/\s+/g, " ").slice(0, 16);
  if (c.length !== 4) throw new Error("Enter the 4-letter room code.");
  if (!n) throw new Error("Enter a nickname.");
  await joinRoom(c, uid, n);
  code = c;
  name = n;
  store.set("room", code);
  store.set("name", name);
  startSession();
}

function markPresence() {
  const c = roomRef(code, `players/${uid}/connected`);
  onDisconnect(c).set(false);
  set(c, true).catch(() => {});
}

function syncAnswer() {
  const rid = game && game.roundId ? game.roundId+"/"+game.phase : null;
  if (rid === listenedRound) return;
  if (unsubAnswer) unsubAnswer();
  unsubAnswer = null;
  myAnswer = null; allAnswers={}; draft={};
  listenedRound = rid;
  if (rid) {
    unsubAnswer = onValue(roomRef(code, `answers/${rid}`), (s) => {
      allAnswers = s.val()||{}; myAnswer = allAnswers[uid];
      render();
    }, flash);
  }
}

function stopSession() {
  chat?.unsub(); chat=undefined;
  subs.forEach((u) => u());
  subs = [];
  if (unsubAnswer) unsubAnswer();
  unsubAnswer = null;
  listenedRound = null;
  myAnswer = null;
  game = null;
}

function startSession() {
  stopSession();
  joined = true;
  eng=engine(code,()=>Date.now()+offset);
  chat=social(code,uid,name,false,()=>lang);
  subs.push(onValue(roomRef(code,"remoteUid"),s=>{remote=s.val()===uid;render();},flash));
  subs.push(onValue(roomRef(code,"settings"),s=>{settings=s.val()||{lang:"en",auto:true};render();},flash));
  subs.push(onValue(roomRef(code, "game"), (s) => { game = s.val(); syncAnswer(); render(); }, flash));
  subs.push(onValue(roomRef(code, `players/${uid}`), (s) => {
    if (!s.exists() && joined) leave("You were removed from the room.");
  }, flash));
  if (online) markPresence();
  render();
}

function leave(message) {
  stopSession();
  store.del("room");
  showJoinForm(message);
}

function render() {
  if (!joined) return;
  const active = game && game.phase && game.phase !== "idle" && game.type;
  const body = h("div", {});
  if (active) {
    body.append(view(game,lang,game.roster,allAnswers,uid,p=>actions.submitAnswer(p).catch(flash),false,draft));
  } else {
    body.append(h("div", { class: "card" },
      h("h2", {}, `${t("Welcome","Benvenuto/a")}, ${name}.`),
      h("p", { class: "hint" }, t("Waiting for the host to start…","In attesa dell’host…"))));
  }
  chat?.refresh();
  document.documentElement.lang=lang;
  mount(app,
    h("div", { class: "pheader" }, h("strong", {}, name), h("span", {}, t("Room ","Stanza ") + code),toggle()),
    online ? null : h("div", { class: "offline" }, "⚠️ Connection lost – reconnecting…"),
    body, remote?remotePanel():null, chat?.panel);
}

async function boot() {
  mount(app, h("p", {}, "Connecting…"));
  try {
    uid = (await ensureUser()).uid;
  } catch (e) {
    mount(app, h("p", { class: "error" }, friendlyError(e)));
    return;
  }

  onValue(ref(db, ".info/connected"), (s) => {
    online = s.val() === true;
    if (online && joined) markPresence();
    render();
  });

  onValue(ref(db,".info/serverTimeOffset"),s=>offset=s.val()||0);
  const params=new URLSearchParams(location.search);const pair=params.get("pair");
  if(pair){try{await set(roomRef(normalizeCode(params.get("room")),`requests/${pair}`),uid);history.replaceState(null,"",`player.html?room=${normalizeCode(params.get("room"))}`);}catch(e){flash(e);}}
  const urlCode = normalizeCode(new URLSearchParams(location.search).get("room"));
  const savedCode = store.get("room") || "";
  const savedName = store.get("name") || "";
  code = urlCode || savedCode;
  name = savedName;

  if (code && name && (!urlCode || urlCode === savedCode)) {
    try { await join(code, name); } catch (e) { showJoinForm(friendlyError(e)); }
  } else {
    showJoinForm();
  }
}

setInterval(()=>document.querySelectorAll("[data-deadline]").forEach(e=>e.textContent=e.dataset.paused==="yes"?t("Paused","Pausa"):Math.max(0,Math.ceil((Number(e.dataset.deadline)-Date.now()-offset)/1000))+" s"),500);
boot();
