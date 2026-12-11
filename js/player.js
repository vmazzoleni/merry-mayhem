import {
  db, ensureUser, ref, set, get, update, remove, onValue, onDisconnect, serverTimestamp
} from "./core/firebase.js";
import { roomRef, normalizeCode, joinRoom } from "./core/room.js";
import { h, mount, store, flash, friendlyError } from "./core/util.js";
import games from "./games/registry.js";

import { social } from "./core/social.js";
let chat, remote=false, settings={lang:"en",auto:true};
let lang=store.get("playerLang")==="it"?"it":"en";
const t=(en,it)=>lang==="it"?it:en;
const toggle=()=>h("div",{class:"language"},["en","it"].map(l=>h("button",{class:"btn alt","aria-pressed":String(l===lang),onclick:()=>{lang=l;store.set("playerLang",l);if(joined)render();else{code=document.getElementById("code").value;name=document.getElementById("name").value;showJoinForm();}}},l.toUpperCase())));
let round=0,offset=0;
function remotePanel(){const btn=(en,it,fn)=>h("button",{class:"btn alt",onclick:()=>Promise.resolve().then(fn).catch(flash)},t(en,it));return h("details",{class:"card remote",open:remoteOpen?"":null,ontoggle:e=>remoteOpen=e.currentTarget.open},h("summary",{},t("Host controls","Telecomando host")),btn("Start round","Avvia manche",async()=>{if(game)return;await set(roomRef(code,"game"),{type:"quick-question",roundId:"r"+crypto.randomUUID(),phase:"question",data:games["quick-question"].createRound(round++).data,startedAt:serverTimestamp(),deadline:Date.now()+offset+20000});}),btn("Reveal","Mostra risultati",async()=>{if(game?.phase!=="question")return;const a=(await get(roomRef(code,`answers/${game.roundId}`))).val()||{};await update(roomRef(code,"game"),{phase:"reveal",results:{counts:game.data.options.map((_,i)=>Object.values(a).filter(x=>x.choice===i).length)},revealUntil:Date.now()+offset+6000});}),btn("Lobby","Lobby",()=>remove(roomRef(code,"game"))),btn(settings.auto?"Auto: ON":"Auto: OFF",settings.auto?"Auto: SÌ":"Auto: NO",()=>update(roomRef(code,"settings"),{lang:settings.lang,auto:!settings.auto})),btn("Projector: "+settings.lang.toUpperCase(),"Proiettore: "+settings.lang.toUpperCase(),()=>update(roomRef(code,"settings"),{lang:settings.lang==="en"?"it":"en",auto:settings.auto})));}
let remoteOpen=false;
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
    set(roomRef(code, `answers/${game.roundId}/${uid}`), { ...payload, at: serverTimestamp() })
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
  const rid = game && game.roundId ? game.roundId : null;
  if (rid === listenedRound) return;
  if (unsubAnswer) unsubAnswer();
  unsubAnswer = null;
  myAnswer = null;
  listenedRound = rid;
  if (rid) {
    unsubAnswer = onValue(roomRef(code, `answers/${rid}/${uid}`), (s) => {
      myAnswer = s.val();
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
  const active = game && game.phase && game.phase !== "idle" && games[game.type];
  const body = h("div", {});
  if (active) {
    games[game.type].player.render(body, { game, myAnswer, actions, lang, onError: flash });
  } else {
    body.append(h("div", { class: "card" },
      h("h2", {}, `${t("Welcome","Benvenuto/a")}, ${name}.`),
      h("p", { class: "hint" }, t("Waiting for the host to start…","In attesa dell’host…"))));
  }
  chat?.refresh();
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

boot();
