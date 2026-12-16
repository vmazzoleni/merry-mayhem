import {engine} from "./core/engine.js?v=51";
import {view} from "./games/view.js?v=51";
import { ensureUser, get, onValue, remove, update, set, serverTimestamp } from "./core/firebase.js?v=51";
import { createRoom, roomRef } from "./core/room.js?v=51";
import { h, mount, store, flash, friendlyError } from "./core/util.js?v=51";
import games from "./games/registry.js?v=51";

import { social, tr } from "./core/social.js?v=51";
let lang = store.get("lang") === "it" ? "it" : "en";
let chat;
let settings={lang,auto:true}, token, remoteUid, busy=false;
let offset=0;
import { db, ref } from "./core/firebase.js?v=51";
const t=(en,it)=>tr(lang,en,it);
const app = document.getElementById("app");

let eng;
let uid = null;
let code = null;
let players = {};
let game = null;
let answers = {};
let listenedRound = null;
let unsubAnswers = null;
let roundCounter = 0;

function syncAnswers() {
  const rid = game && game.roundId ? game.roundId+"/"+game.phase : null;
  if (rid === listenedRound) return;
  if (unsubAnswers) unsubAnswers();
  unsubAnswers = null;
  answers = {};
  listenedRound = rid;
  if (rid) {
    unsubAnswers = onValue(roomRef(code, `answers/${rid}`), (s) => {
      answers = s.val() || {};
      render();
    }, flash);
  }
}

function render() {
  if (!code) return;
  const joinUrl = new URL("player.html", location.href);
  joinUrl.searchParams.set("room", code);

  const list = Object.entries(players).sort((a, b) => (a[1].joinedAt || 0) - (b[1].joinedAt || 0));
  const active = game && game.phase && game.phase !== "idle" && game.type;

  let main;
  if (active) {
    const slot = h("div", { class: "main" });
    slot.append(view(game,lang,players,answers,null,null,true));
    main = slot;
  } else {
    main = h("div", { class: "main" },
      h("div", { class: "lobby" },
        h("div", { class: "join-box" },
          h("h3", {}, t("Your invitation", "Il tuo invito")),
          h("div", { class: "code" }, code),
          h("div", { class: "url" }, joinUrl.href), h("button", {class:"btn alt", onclick:async()=>{try{await navigator.clipboard.writeText(joinUrl.href);flash(t("Link copied","Link copiato"));}catch(e){flash(e);}}},t("Copy invitation","Copia invito"))),
        h("div", { class: "players-box" },
          h("h3", {}, `${t("Guest list","Lista invitati")} (${list.length})`),
          list.length
            ? list.map(([, p]) => h("span", { class: "chip" + (p.connected === false ? " off" : "") }, p.name))
            : h("span", { class: "muted" }, t("Waiting for guests…","In attesa degli ospiti…")))),
      h("section", {class:"game-picker"}, h("h3",{},t("Choose a game on your host phone","Scegli un gioco sul telefono host")), Object.values(games).map(m=>h("div",{class:"game-tile"},m.title[lang==='it'?1:0]))),
      h("div",{class:"pair"},remoteUid?t("Remote connected","Telecomando collegato"):token?h("a",{href:new URL(`player.html?room=${code}&pair=${token}`,location.href).href,onclick:async e=>{e.preventDefault();await navigator.clipboard.writeText(e.currentTarget.href);flash(t("Private link copied","Link privato copiato"));}},t("Copy private host link","Copia link privato host")):null));
  }

  document.body.classList.toggle("playing",!!active);
  chat?.refresh();
  mount(app,
    active ? null : h("div", { class: "top" },
      h("span", {class:"brand"}, "MERRY MAYHEM"),
      h("div", {class:"controls"}, ["en","it"].map(l=>h("button",{class:"btn alt", "aria-pressed":String(lang===l),onclick:()=>{update(roomRef(code,"settings"),{lang:l,auto:settings.auto}).catch(flash);}},l.toUpperCase())),h("button",{class:"btn alt",onclick:()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(flash);}},"⛶")), 
      h("span", { class: "room" }, code)),
    h("div",{class:"host-content"},main,chat?.panel),
    active ? null : h("div", { class: "foot" },
      h("span", {}, "V5.1 · Host: " + uid.slice(0, 6)),
      h("button", {
        class: "btn alt",
        onclick: () => {
          if (confirm("Start a new room? Current players will need the new code.")) {
            store.del("hostRoom");
            location.reload();
          }
        }
      }, t("New room","Nuova stanza"))));
}

async function boot() {
  mount(app, h("p", {}, "Connecting…"));
  try {
    uid = (await ensureUser()).uid;

    code = store.get("hostRoom");
    if (code) { // resume after refresh, if the room is still ours
      const snap = await get(roomRef(code, "meta"));
      if (!snap.exists() || snap.val().hostUid !== uid) code = null;
    }
    if (!code) {
      code = await createRoom(uid);
      store.set("hostRoom", code);
    }

    chat=social(code,uid,"Host",true,()=>lang);
    onValue(ref(db,".info/serverTimeOffset"),s=>offset=s.val()||0);
    const existing=await get(roomRef(code,"pairing"));
    token=existing.val()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
    if(!existing.exists()) await set(roomRef(code,"pairing"),token);
    onValue(roomRef(code,"remoteUid"),s=>{remoteUid=s.val();render();});
    onValue(roomRef(code,`requests/${token}`),async s=>{if(s.exists() && !(await get(roomRef(code,"remoteUid"))).exists()){await set(roomRef(code,"remoteUid"),s.val());await remove(roomRef(code,"pairing"));}} ,flash);
    onValue(roomRef(code,"settings"),s=>{settings=s.val()||{lang,auto:true};lang=settings.lang;render();});
    eng=engine(code,()=>Date.now()+offset);
    setInterval(()=>{const now=Date.now()+offset;document.querySelectorAll('[data-deadline]').forEach(e=>e.textContent=e.dataset.paused==='yes'?t('Paused','Pausa'):Math.max(0,Math.ceil((Number(e.dataset.deadline)-now)/1000))+' s');if(game?.auto&&!game.paused&&game.phase!=='final'&&now>=game.deadline)eng.advance(game.roundId,game.phase).catch(flash);},500);
    onValue(roomRef(code, "players"), (s) => { players = s.val() || {}; render(); }, flash);
    onValue(roomRef(code, "game"), (s) => { game = s.val(); syncAnswers(); render(); }, flash);
    render();
  } catch (e) {
    console.error(e);
    mount(app, h("p", { class: "error" }, friendlyError(e)));
  }
}

boot();
