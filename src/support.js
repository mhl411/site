// Live support chat between the site's chat widget and the Admin panel's Support Desk.
// Every conversation lives in one localStorage array (support_tickets_db). Tabs of the same
// browser stay in sync through the "storage" event (other tabs) and a window event (same tab),
// so the site in one tab and admin.html in another can chat without reloading.
// Demo limit, shown to visitors: localStorage is per browser, so the desk only sees chats
// written in this browser. Real support across devices needs a backend (Supabase / Firebase).
import { useEffect, useState } from "react";

export const KEY = "support_tickets_db";
const PING = "support_op_ping";       // last heartbeat of an open Support Desk tab
const GUEST = "support_guest_v1";     // this browser's guest id + name
const EVT = "z1:support";

const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch { return []; } };
const write = list => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 200))); } catch {} window.dispatchEvent(new Event(EVT)); };
const uid = () => Math.random().toString(36).slice(2, 10);
const patch = (id, f) => write(read().map(t => (t.id === id ? f(t) : t)));

export const BOT_TEXT = "Your request has been passed to a free operator. Please wait for a reply in this window…";
export const BOT_OFFLINE = "Your request is saved. No operator is online right now: the reply will appear in this window as soon as one is.";

export function guest() {
  try { const g = JSON.parse(localStorage.getItem(GUEST)); if (g?.id) return g; } catch {}
  const g = { id: "g_" + uid(), name: "" };
  try { localStorage.setItem(GUEST, JSON.stringify(g)); } catch {}
  return g;
}
export function setGuestName(name) { const g = { ...guest(), name: name.trim().slice(0, 32) }; try { localStorage.setItem(GUEST, JSON.stringify(g)); } catch {} return g; }

// The open (or latest) conversation of this visitor: signed-in account first, else this browser's guest id.
export const ownerKey = user => (user ? "u_" + user.id : guest().id);
export const ticketOf = (list, owner) => list.find(t => t.owner === owner && t.status === "open") || list.find(t => t.owner === owner) || null;

// Visitor sends a message. Opens a new ticket if there is none (or the last one was solved)
// and answers the first message of a ticket with the automatic greeting.
export function sendUser(owner, text, meta) {
  const list = read(), now = Date.now(), msg = { id: uid(), from: "user", text: text.trim().slice(0, 1000), at: now };
  let t = list.find(x => x.owner === owner && x.status === "open");
  if (!t) {
    const online = operatorOnline();
    t = { id: "T-" + uid().slice(0, 6).toUpperCase(), owner, status: "open", createdAt: now, updatedAt: now, msgs: [], opRead: 0, userRead: now, bonus: 0, ...meta };
    t.msgs.push(msg, { id: uid(), from: "bot", text: online ? BOT_TEXT : BOT_OFFLINE, at: now + 1 });
    write([t, ...list]);
  } else {
    write([{ ...t, ...meta, updatedAt: now, msgs: [...t.msgs, msg] }, ...list.filter(x => x.id !== t.id)]);
  }
}
export const sendOp = (id, text, nick) => patch(id, t => ({ ...t, status: "open", updatedAt: Date.now(), opRead: Date.now(), msgs: [...t.msgs, { id: uid(), from: "op", text: text.trim().slice(0, 1000), at: Date.now(), nick }] }));
export const noteSystem = (id, text) => patch(id, t => ({ ...t, updatedAt: Date.now(), msgs: [...t.msgs, { id: uid(), from: "system", text, at: Date.now() }] }));
export const markOpRead = id => patch(id, t => ({ ...t, opRead: Date.now() }));
export const markUserRead = id => patch(id, t => ({ ...t, userRead: Date.now() }));
export const setStatus = (id, status) => patch(id, t => ({ ...t, status, updatedAt: Date.now(), msgs: [...t.msgs, { id: uid(), from: "system", text: status === "solved" ? "The operator marked this question as solved." : "The conversation was reopened.", at: Date.now() }] }));
export const setBonus = (id, coins) => patch(id, t => ({ ...t, bonus: (t.bonus || 0) + coins }));

// Counters.
export const unreadForUser = t => (t ? t.msgs.filter(m => (m.from === "op" || m.from === "system") && m.at > (t.userRead || 0)).length : 0);
export const unreadForOp = t => t.msgs.filter(m => m.from === "user" && m.at > (t.opRead || 0)).length;
export const awaiting = t => t.status === "open" && t.msgs.filter(m => m.from === "user" || m.from === "op").slice(-1)[0]?.from === "user";
export const lastMsg = t => t.msgs.filter(m => m.from !== "system").slice(-1)[0] || t.msgs.slice(-1)[0];

// Real average first-response time over answered tickets (minutes), or null with no data.
export function avgResponseMin(list) {
  const d = list.map(t => { const u = t.msgs.find(m => m.from === "user"), o = t.msgs.find(m => m.from === "op"); return u && o ? o.at - u.at : null; }).filter(x => x != null);
  return d.length ? Math.max(1, Math.round(d.reduce((a, b) => a + b, 0) / d.length / 6e4)) : null;
}

// Operator presence: an open Support Desk writes a heartbeat every 5 s.
export const operatorOnline = () => { const t = +localStorage.getItem(PING) || 0; return Date.now() - t < 12000; };
export function useOperatorHeartbeat() {
  useEffect(() => {
    const beat = () => { try { localStorage.setItem(PING, String(Date.now())); } catch {} };
    beat(); const i = setInterval(beat, 5000);
    return () => { clearInterval(i); try { localStorage.removeItem(PING); } catch {} };
  }, []);
}

// Live list of tickets (+ operator presence), re-rendered on any change in any tab.
export function useTickets() {
  const [state, setState] = useState(() => ({ list: read(), online: operatorOnline() }));
  useEffect(() => {
    const f = () => setState({ list: read(), online: operatorOnline() });
    const st = e => { if (e.key === KEY || e.key === PING || e.key === null) f(); };
    window.addEventListener("storage", st); window.addEventListener(EVT, f);
    const i = setInterval(f, 6000); // presence can expire without an event
    return () => { window.removeEventListener("storage", st); window.removeEventListener(EVT, f); clearInterval(i); };
  }, []);
  return state;
}
