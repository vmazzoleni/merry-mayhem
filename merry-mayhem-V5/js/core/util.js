/** Safe DOM builder: text is always inserted as text, never as HTML (nicknames are untrusted). */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "disabled") el.disabled = !!v;
    else el.setAttribute(k, v);
  }
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function mount(container, ...nodes) {
  container.replaceChildren(...nodes.flat(Infinity).filter(Boolean));
}

export const store = {
  get(k) { try { return localStorage.getItem("xmas." + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem("xmas." + k, v); } catch { /* ignore */ } },
  del(k) { try { localStorage.removeItem("xmas." + k); } catch { /* ignore */ } }
};

export function friendlyError(e) {
  const m = String((e && e.message) || e);
  if (m.includes("operation-not-allowed")) return "Anonymous sign-in is not enabled in Firebase Authentication.";
  if (m.includes("unauthorized-domain")) return "This domain is not in Firebase's authorized domains list.";
  if (m.includes("PERMISSION_DENIED")) return "Denied by the database rules. (" + m + ")";
  return m;
}

export function flash(message) {
  const t = h("div", { class: "toast" }, friendlyError(message));
  document.body.append(t);
  setTimeout(() => t.remove(), 4000);
}
