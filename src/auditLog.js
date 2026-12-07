// Admin audit log: every change made inside the Admin panel itself, on this browser
// (RTP edits, pack/odds edits, prize payouts, balance edits, promo changes, ...).
const KEY = "z1_audit_log_v1";
const CAP = 300;

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, CAP))); } catch {}
}

export function logAdminAction(title, details = null) {
  const list = read();
  list.unshift({ id: Math.random().toString(36).slice(2, 10), at: Date.now(), title, details });
  write(list);
}

export const getAuditLog = () => read();
