// Global activity / clickstream log: every notable step a visitor takes on this browser,
// across every account that has signed in here (plus "guest" for anyone signed out).
// Demo-architecture note, same honesty pattern as everywhere else in this project: there is no
// server, so this log only ever sees what happened in THIS browser — it is not a cross-device
// record of a real user's whole history, only of their sessions on this device.
const KEY = "z1_activity_log_v1";
const CAP_TOTAL = 4000;   // hard cap on the whole shared log
export const CAP_PER_USER = 200; // what the Admin panel shows/exports for one account

export const CATEGORIES = ["nav", "pack", "club", "game", "draft", "wallet", "orders", "chat", "admin"];

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, CAP_TOTAL))); } catch {}
}

// category: one of CATEGORIES. title: short human line. details: small plain object (optional).
export function logUserAction(userId, category, title, details = null) {
  const list = read();
  list.unshift({ id: Math.random().toString(36).slice(2, 10), t: Date.now(), userId: userId || "guest", category, title, details });
  write(list);
}

export function getUserLog(userId, limit = CAP_PER_USER) {
  return read().filter(e => e.userId === (userId || "guest")).slice(0, limit);
}

export function userSummary(userId) {
  const log = getUserLog(userId);
  const counts = {};
  for (const e of log) counts[e.category] = (counts[e.category] || 0) + 1;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return { total: log.length, topCategory: top?.[0] || null, lastAt: log[0]?.t || null, byCategory: counts };
}

export function exportUserLog(userId, format = "json") {
  const log = getUserLog(userId);
  if (format === "txt") {
    return log.map(e => `[${new Date(e.t).toLocaleString()}] (${e.category}) ${e.title}${e.details ? " — " + JSON.stringify(e.details) : ""}`).join("\n");
  }
  return JSON.stringify(log, null, 2);
}

export function clearUserLog(userId) {
  write(read().filter(e => e.userId !== (userId || "guest")));
}
