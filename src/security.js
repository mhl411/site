// Client side of supabase/security.sql: audit-log reporting and the server-checked admin sign-in.
import { SUPPORT_SUPABASE } from "./config.js";
import { setOpKey, getOpKey } from "./support.js";

const ON = !!(SUPPORT_SUPABASE.url && SUPPORT_SUPABASE.anonKey);
async function rpc(fn, args, token) {
  const r = await fetch(`${SUPPORT_SUPABASE.url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPPORT_SUPABASE.anonKey, Authorization: `Bearer ${token || SUPPORT_SUPABASE.anonKey}` },
    body: JSON.stringify(args || {}),
  });
  const text = await r.text();
  if (!r.ok) { let m = text; try { m = JSON.parse(text).message || text; } catch {} throw new Error(m); }
  return text ? JSON.parse(text) : null;
}

// Fire-and-forget; never throws and never blocks the UI. `detail` must not contain passwords or codes.
export function logSecurityEvent(kind, detail = "") {
  if (!ON) return;
  rpc("log_security_event", { p_kind: kind, p_detail: String(detail).slice(0, 200) }).catch(() => {});
}

// admin_verify comes from supabase/security.sql. Until that file has been run, the key is checked with the
// older support_op_list function instead (same server-side key check, just without the throttle and log).
async function checkKey(k) {
  try { return !!(await rpc("admin_verify", { p_key: k })); }
  catch (e) {
    if (!/could not find|not exist|schema cache|404/i.test(e.message)) throw e;
    try { await rpc("support_op_list", { p_key: k }); return true; } catch (e2) { if (/bad key/i.test(e2.message)) return false; throw e2; }
  }
}

// Admin sign-in: the operator key is checked on the server (wrong guesses are logged and throttled there).
export async function verifyAdminKey(key) {
  if (!ON) throw new Error("The backend is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).");
  const k = String(key || "").trim();
  if (k.length < 8 || k.length > 128) throw new Error("Wrong operator key.");
  const ok = await checkKey(k);
  if (!ok) throw new Error("Wrong operator key.");
  setOpKey(k);
  return true;
}
// Re-checks a saved key on page load so a rotated key logs the console out.
export async function stillAdmin() {
  const k = getOpKey(); if (!k || !ON) return false;
  try { return !!(await checkKey(k)); } catch (e) { return /too many/i.test(e.message); }
}
export const listSecurityEvents = () => rpc("admin_list_security_events", { p_key: getOpKey() });
