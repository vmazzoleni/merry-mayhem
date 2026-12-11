import { ensureUser, get, onValue, remove, update, set, serverTimestamp } from "./core/firebase.js";
import { createRoom, roomRef } from "./core/room.js";
import { h, mount, store, flash, friendlyError } from "./core/util.js";
import games from "./games/registry.js";

import { social, tr } from "./core/social.js";
let lang = store.get("lang") === "it" ? "it" : "en";
let chat;
const t=(en,it)=>tr(lang,en,it);
const app = document.getElementById("app");

let uid = null;
let code = null;
let players = {};
let game = null;
let answers = {};
let listenedRound = null;
let unsubAnswers = null;
let roundCounter = 0;

const actions = {
  update: (patch) => update(roomRef(code, "game"), patch),
  close: () => remove(roomRef(code, "game"))
};

async function launch(gameId) {
  const mod = games[gameId];
  try {
    await set(roomRef(code, "game"), {
      type: gameId,
      roundId: "r" + Date.now().toString(36), // unique per round, so old answers never collide
      phase: "question",
      data: mod.createRound(roundCounter++).data,
      startedAt: serverTimestamp()
    });
  } catch (e) { flash(e); }
}

function syncAnswers() {
  const rid = game && game.roundId ? game.roundId : null;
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
  const active = game && game.phase && game.phase !== "idle" && games[game.type];

  let main;
  if (active) {
    const slot = h("div", { class: "main" });
    games[game.type].host.render(slot, { game, players, answers, actions, lang, onError: flash });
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
      h("button", { class: "btn launch", disabled: list.length === 0, onclick: () => launch("quick-question") },
        t("Begin the evening","Inizia la serata")));
  }

  chat?.refresh();
  mount(app,
    h("div", { class: "top" },
      h("span", {class:"brand"}, "MERRY MAYHEM"),
      h("div", {class:"controls"}, ["en","it"].map(l=>h("button",{class:"btn alt", "aria-pressed":String(lang===l),onclick:()=>{lang=l;store.set("lang",l);render();}},l.toUpperCase())),h("button",{class:"btn alt",onclick:()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(flash);}},"⛶")), 
      h("span", { class: "room" }, code)),
    h("div",{class:"host-content"},main,chat?.panel),
    h("div", { class: "foot" },
      h("span", {}, "Host: " + uid.slice(0, 6)),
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
    onValue(roomRef(code, "players"), (s) => { players = s.val() || {}; render(); }, flash);
    onValue(roomRef(code, "game"), (s) => { game = s.val(); syncAnswers(); render(); }, flash);
    render();
  } catch (e) {
    console.error(e);
    mount(app, h("p", { class: "error" }, friendlyError(e)));
  }
}

boot();
