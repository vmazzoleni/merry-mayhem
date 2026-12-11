import {
  db, ensureUser, ref, set, onValue, onDisconnect, serverTimestamp
} from "./core/firebase.js";
import { roomRef, normalizeCode, joinRoom } from "./core/room.js";
import { h, mount, store, flash, friendlyError } from "./core/util.js";
import games from "./games/registry.js";

import { social } from "./core/social.js";
let chat;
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
  const nameInput = h("input", { id: "name", maxlength: "16", autocomplete: "off", placeholder: "Your nickname", value: name });
  const err = h("p", { class: "error" }, message || "");
  const btn = h("button", { class: "btn", type: "submit" }, "Join");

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
    h("label", {}, "Room code", codeInput),
    h("label", {}, "Nickname", nameInput),
    btn, err);

  mount(app, h("div", { class: "card" }, h("h1", {}, "Merry Mayhem"), form));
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
  chat=social(code,uid,name,false);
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
    games[game.type].player.render(body, { game, myAnswer, actions, onError: flash });
  } else {
    body.append(h("div", { class: "card" },
      h("h2", {}, `Welcome, ${name}.`),
      h("p", { class: "hint" }, "Waiting for the host to start…")));
  }
  mount(app,
    h("div", { class: "pheader" }, h("strong", {}, name), h("span", {}, "Room " + code)),
    online ? null : h("div", { class: "offline" }, "⚠️ Connection lost – reconnecting…"),
    body, chat?.panel);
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
