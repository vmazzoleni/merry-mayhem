import { db, ref, get, set, serverTimestamp } from "./firebase.js?v=51";

// No I or O to avoid confusion with 1 / 0. Letters only: easy to type on a phone.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const CODE_LENGTH = 4; // must match the regex in database.rules.json

export function randomCode() {
  const bytes = new Uint32Array(CODE_LENGTH);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (n) => ALPHABET[n % ALPHABET.length]).join("");
}

export function normalizeCode(value) {
  return String(value || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LENGTH);
}

export function roomRef(code, path = "") {
  return ref(db, `rooms/${code}${path ? "/" + path : ""}`);
}

/** Creates a room with a free code. A taken code is rejected by the rules (PERMISSION_DENIED). */
export async function createRoom(hostUid) {
  for (let attempt = 0; attempt < 10; attempt++) {
    const code = randomCode();
    try {
      await set(roomRef(code, "meta"), { hostUid, createdAt: serverTimestamp() });
      return code;
    } catch (e) {
      if (!String(e && e.message).includes("PERMISSION_DENIED")) throw e;
    }
  }
  throw new Error("Could not allocate a free room code.");
}

export async function joinRoom(code, uid, name) {
  const meta = await get(roomRef(code, "meta"));
  if (!meta.exists()) throw new Error("Room not found. Check the code.");
  await set(roomRef(code, `players/${uid}`), {
    name,
    joinedAt: serverTimestamp(),
    connected: true
  });
}
