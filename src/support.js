// Live support chat between the site's chat widget and the Admin panel's Support Desk.
//
// Two storage modes, same API:
//  * Supabase (SUPPORT_SUPABASE in config.js is filled in): every visitor on any device writes to
//    the project's database through the functions in supabase/support.sql. Widget and desk poll
//    every few seconds. A visitor only gets the tickets of their own random browser token; the
//    desk needs the operator key (select admin_key from support_config).
//  * Local (no Supabase): one localStorage array (support_tickets_db), synced between tabs of
//    the same browser by the "storage" event. Good for testing site + admin.html side by side.
import { useEffect, useRef, useState } from "react";
import { SUPPORT_SUPABASE } from "./config.js";

export const KEY = "support_tickets_db";
const PING = "support_op_ping";        // local mode: heartbeat of an open Support Desk tab
const GUEST = "support_guest_v1";      // this browser's guest id + name
const TOKEN = "support_token_v1";      // this browser's private token for the server
const OPKEY = "support_admin_key";     // operator key, kept on the operator's device
const EVT = "z1:support";

export const REMOTE = !!(SUPPORT_SUPABASE.url && SUPPORT_SUPABASE.anonKey);
const uid = () => Math.random().toString(36).slice(2, 10);
const ping = () => window.dispatchEvent(new Event(EVT));
const store = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

// ---------------------------------------------------------------- identity
export function guest() {
  try { const g = JSON.parse(localStorage.getItem(GUEST)); if (g?.id) return g; } catch {}
  const g = { id: "g_" + uid(), name: "" };
  store(GUEST, JSON.stringify(g));
  return g;
}
export function setGuestName(name) { const g = { ...guest(), name: name.trim().slice(0, 32) }; store(GUEST, JSON.stringify(g)); return g; }
function token() {
  let t = localStorage.getItem(TOKEN);
  if (!t) { t = (crypto.randomUUID?.() || uid() + uid() + uid()).replace(/-/g, ""); store(TOKEN, t); }
  return t;
}
export const ownerKey = user => (user ? "u_" + user.id : guest().id);
export const ticketOf = (list, owner) => list.find(t => t.owner === owner && t.status === "open") || list.find(t => t.owner === owner) || null;
export const getOpKey = () => localStorage.getItem(OPKEY) || "";
export const setOpKey = k => { store(OPKEY, k.trim()); ping(); };

// ---------------------------------------------------------------- server calls (Supabase RPC)
async function rpc(fn, args) {
  const r = await fetch(`${SUPPORT_SUPABASE.url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPPORT_SUPABASE.anonKey, Authorization: `Bearer ${SUPPORT_SUPABASE.anonKey}` },
    body: JSON.stringify(args),
  });
  const text = await r.text();
  if (!r.ok) { let m = text; try { m = JSON.parse(text).message || text; } catch {} throw new Error(m); }
  return text ? JSON.parse(text) : null;
}
const after = p => p.then(ping, e => { console.warn("[support]", e.message); ping(); throw e; });

// ---------------------------------------------------------------- local storage mode
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = list => { store(KEY, JSON.stringify(list.slice(0, 200))); ping(); };
const patch = (id, f) => write(read().map(t => (t.id === id ? f(t) : t)));
const localOnline = () => Date.now() - (+localStorage.getItem(PING) || 0) < 12000;
const sys = text => ({ id: uid(), from: "system", text, at: Date.now() });
export const BOT_TEXT = "Your request has been passed to a free operator. Please wait for a reply in this window…";
export const BOT_OFFLINE = "Your request is saved. No operator is online right now: the reply will appear in this window as soon as one is.";
const META_KEYS = ["nick", "userId", "guest", "vip", "lastOrder", "snap"];
const pick = m => Object.fromEntries(Object.entries(m || {}).filter(([k]) => META_KEYS.includes(k)));

// ---------------------------------------------------------------- actions (both modes)
export function sendUser(owner, text, meta) {
  if (REMOTE) return after(rpc("support_user_send", { p_token: token(), p_owner: owner, p_text: text.slice(0, 1000), p_meta: pick(meta) }));
  const list = read(), now = Date.now(), msg = { id: uid(), from: "user", text: text.trim().slice(0, 1000), at: now };
  const t = list.find(x => x.owner === owner && x.status === "open");
  if (!t) {
    const n = { id: "T-" + uid().slice(0, 6).toUpperCase(), owner, status: "open", createdAt: now, updatedAt: now, opRead: 0, userRead: now, bonus: 0, ...pick(meta),
      msgs: [msg, { id: uid(), from: "bot", text: localOnline() ? BOT_TEXT : BOT_OFFLINE, at: now + 1 }] };
    write([n, ...list]);
  } else write([{ ...t, ...pick(meta), updatedAt: now, msgs: [...t.msgs, msg] }, ...list.filter(x => x.id !== t.id)]);
  return Promise.resolve();
}
export function markUserRead(id) {
  if (REMOTE) return after(rpc("support_user_read", { p_token: token(), p_id: id }));
  patch(id, t => ({ ...t, userRead: Date.now() })); return Promise.resolve();
}
export function sendOp(id, text, nick) {
  if (REMOTE) return after(rpc("support_op_send", { p_key: getOpKey(), p_id: id, p_text: text.slice(0, 1000), p_nick: nick || "" }));
  patch(id, t => ({ ...t, status: "open", updatedAt: Date.now(), opRead: Date.now(), msgs: [...t.msgs, { id: uid(), from: "op", text: text.trim().slice(0, 1000), at: Date.now(), nick }] }));
  return Promise.resolve();
}
function opUpdate(id, fields, note) {
  if (REMOTE) return after(rpc("support_op_update", { p_key: getOpKey(), p_id: id, p_patch: fields, p_note: note || null }));
  patch(id, t => ({ ...t, ...fields, ...(note ? { updatedAt: Date.now(), msgs: [...t.msgs, sys(note)] } : {}) }));
  return Promise.resolve();
}
export const markOpRead = id => opUpdate(id, { opRead: Date.now() });
export const setStatus = (id, status) => opUpdate(id, { status }, status === "solved" ? "The operator marked this question as solved." : "The conversation was reopened.");
// The bonus is recorded on the ticket; the visitor's own browser credits it to their wallet.
export const giveBonus = (id, total, text) => opUpdate(id, { bonus: total }, text);

// ---------------------------------------------------------------- counters
export const unreadForUser = t => (t ? t.msgs.filter(m => (m.from === "op" || m.from === "system") && m.at > (t.userRead || 0)).length : 0);
export const unreadForOp = t => t.msgs.filter(m => m.from === "user" && m.at > (t.opRead || 0)).length;
export const awaiting = t => t.status === "open" && t.msgs.filter(m => m.from === "user" || m.from === "op").slice(-1)[0]?.from === "user";
export const lastMsg = t => t.msgs.filter(m => m.from !== "system").slice(-1)[0] || t.msgs.slice(-1)[0];
function localAvg(list) {
  const d = list.map(t => { const u = t.msgs.find(m => m.from === "user"), o = t.msgs.find(m => m.from === "op"); return u && o ? o.at - u.at : null; }).filter(x => x > 0);
  return d.length ? Math.max(1, Math.round(d.reduce((a, b) => a + b, 0) / d.length / 6e4)) : null;
}

// Local mode: an open Support Desk writes a heartbeat every 5 s (server mode: the desk's polling does it).
export function useOperatorHeartbeat() {
  useEffect(() => {
    if (REMOTE) return undefined;
    const beat = () => store(PING, String(Date.now()));
    beat(); const i = setInterval(beat, 5000);
    return () => { clearInterval(i); try { localStorage.removeItem(PING); } catch {} };
  }, []);
}

// Live list. role "user": this visitor's tickets; role "op": every ticket (needs the operator key
// in server mode). Returns { list, online, avg, error, ready }.
export function useTickets(role = "user", { fast = true } = {}) {
  const [st, setSt] = useState(() => (REMOTE ? { list: [], online: false, avg: null, error: null, ready: false } : localState()));
  const busy = useRef(false);
  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!REMOTE) { setSt(localState()); return; }
      if (busy.current) return; busy.current = true;
      try {
        if (role === "op" && !getOpKey()) { if (alive) setSt(s => ({ ...s, error: "key", ready: true })); return; }
        const r = role === "op" ? await rpc("support_op_list", { p_key: getOpKey() }) : await rpc("support_user_list", { p_token: token() });
        if (alive) setSt({ list: r.tickets || [], online: !!r.online, avg: r.avg ?? null, error: null, ready: true });
      } catch (e) {
        if (alive) setSt(s => ({ ...s, error: /bad key/.test(e.message) ? "key" : "network", ready: true }));
      } finally { busy.current = false; }
    };
    load();
    const st = e => { if (!REMOTE && (e.key === KEY || e.key === PING || e.key === null)) load(); };
    window.addEventListener("storage", st); window.addEventListener(EVT, load);
    const i = setInterval(load, REMOTE ? (role === "op" ? 2500 : fast ? 3000 : 10000) : 6000);
    return () => { alive = false; window.removeEventListener("storage", st); window.removeEventListener(EVT, load); clearInterval(i); };
  }, [role, fast]);
  return st;
}
function localState() { const list = read(); return { list, online: localOnline(), avg: localAvg(list), error: null, ready: true }; }
