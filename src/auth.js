// Account layer for Z1's own portal accounts (not linked to any game publisher's accounts).
// Everything lives in localStorage under "portal_users_db" with a backend-shaped structure:
//   { version: 2, session: { userId, at, remember } | null, users: { [id]: Profile }, challenges: { [id]: Challenge } }
// To move to Supabase / Firebase / Node.js, replace the functions in `backend` below; the UI only
// talks to this module. Codes are "sent" by a visual simulation (see onCodeSent), a real build
// would email them or send them through the Telegram bot.
//
// Profile = {
//   id, nickname, email, telegram, contact: "email" | "telegram", provider: "email" | "telegram" | "discord" | "google",
//   passwordHash, salt   (SHA-256 of salt + site password, never the password itself),
//   verified, verifiedAt, avatar: 0..7, createdAt, referredBy,
//   gaming: { primary, psn, xbox, ea },   // public IDs only, never passwords
//   telegramBot: { linked, at }, twoFA, referral: { code, invited, earned }, dailyAt, onboarded
// }
// Challenge = { id, purpose: "verify" | "login" | "reset", userId, codeHash, expires, sentAt, tries, to }
import { useEffect, useState } from "react";
import { SUPPORT_SUPABASE } from "./config.js";
import { logSecurityEvent, verifyAdminKey } from "./security.js";

// ---- Supabase (REMOTE): when config.js's SUPPORT_SUPABASE is filled, sign-up/sign-in/reset and
// password/email changes go through real Supabase Auth, and each account gets one row in
// public.profiles (see supabase/profiles.sql) — a real, server-side registration record. The
// richer gameplay fields on a Profile below are still cached in this browser's "portal_users_db"
// (keyed by the Supabase user id) and mirrored to profiles on update(); orders (supabase/orders.sql)
// and the wallet (supabase/wallet.sql, pushWalletRemote/pullWalletRemote below) now follow the
// account to another browser/device too — see each file's own comment for exactly what "follows"
// means (a synced snapshot, not a server-authoritative balance). Club data (cards, SBC, squad) and
// the Admin panel's own live config still stay per-browser for now (separate, bigger steps).
// Admin's user list
// (ban / grant coins / reset password) still only manages the local demo roster: a service-role
// key can't safely live in a browser, so that needs its own server piece if you want it later.
const SB_URL = (SUPPORT_SUPABASE.url || "").replace(/\/$/, ""), SB_KEY = SUPPORT_SUPABASE.anonKey || "";
export const REMOTE = !!(SB_URL && SB_KEY);
const SESSION_KEY = "app_current_session";
const readSb = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };
const writeSb = s => { try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch {} };
async function sbAuth(path, body, token) {
  const r = await fetch(`${SB_URL}/auth/v1${path}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY, ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body || {}) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || j.error || j.message || "Request failed.");
  return j;
}
async function sbAuthUser(token, body) {
  const r = await fetch(`${SB_URL}/auth/v1/user`, { method: "PUT", headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${token}` }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error_description || j.msg || "Request failed.");
  return j;
}
async function sbRest(path, { method = "GET", body, token, prefer } = {}) {
  const r = await fetch(`${SB_URL}/rest/v1${path}`, { method, headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${token || SB_KEY}`, Prefer: prefer || "return=representation" }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return null;
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && (j.message || j.msg)) || "Request failed.");
  return j;
}
// Pushes the signed-in SITE account's own wallet (src/backendLedgerService.js's shape) to its
// Supabase row — see supabase/wallet.sql. A snapshot, not a server-authoritative ledger: every
// mutation still happens locally first, exactly as before; this just carries the result to
// whatever browser/device that account next signs into. Fire-and-forget: a failure (offline, not
// yet migrated) is swallowed, since the local wallet stays authoritative for this browser either way.
export async function pushWalletRemote(wallet) {
  if (!REMOTE) return;
  try {
    const sess = await freshToken(); if (!sess) { console.warn("[Z1 sync] pushWalletRemote: no session, skipped"); return; }
    await sbRest(`/wallets?on_conflict=user_id`, { method: "POST", token: sess.access_token, prefer: "resolution=merge-duplicates,return=minimal",
      body: { user_id: sess.id, data: wallet, updated_at: new Date().toISOString() } });
  } catch (e) { console.warn("[Z1 sync] pushWalletRemote failed:", e.message); }
}
// Pulls the signed-in SITE account's own wallet snapshot from Supabase as `{data, updatedAt}`, or
// null if there isn't one yet (brand-new account, offline, not migrated) — the caller decides what
// "no snapshot" means. `updatedAt` (ms) lets a caller tell "is this newer than what I already
// have", so a snapshot can be re-adopted on every sign-in, not just the very first one on this
// browser — the account's wallet can otherwise be MISSED if it changed on another browser/device
// after this one already had its own (even empty) local copy.
export async function pullWalletRemote() {
  if (!REMOTE) return null;
  try {
    const sess = await freshToken(); if (!sess) { console.warn("[Z1 sync] pullWalletRemote: no session, skipped"); return null; }
    const rows = await sbRest(`/wallets?user_id=eq.${sess.id}&select=data,updated_at`, { token: sess.access_token });
    const row = rows && rows[0];
    if (!row) console.warn("[Z1 sync] pullWalletRemote: no row yet for", sess.id);
    return row ? { data: row.data, updatedAt: new Date(row.updated_at).getTime() } : null;
  } catch (e) { console.warn("[Z1 sync] pullWalletRemote failed:", e.message); return null; }
}
// Same push/pull pattern as the wallet above, for everything else in a SITE account's per-browser
// state (owned cards, SBC storage/progress, squad, order/exchange history, Turnover Race record,
// pack-open counters, …) — see supabase/club_data.sql for the exact same honesty/security notes.
export async function pushClubDataRemote(data) {
  if (!REMOTE) return;
  try {
    const sess = await freshToken(); if (!sess) { console.warn("[Z1 sync] pushClubDataRemote: no session, skipped"); return; }
    await sbRest(`/club_data?on_conflict=user_id`, { method: "POST", token: sess.access_token, prefer: "resolution=merge-duplicates,return=minimal",
      body: { user_id: sess.id, data, updated_at: new Date().toISOString() } });
  } catch (e) { console.warn("[Z1 sync] pushClubDataRemote failed:", e.message); }
}
// Same `{data, updatedAt}` shape as pullWalletRemote above, same reason.
export async function pullClubDataRemote() {
  if (!REMOTE) return null;
  try {
    const sess = await freshToken(); if (!sess) { console.warn("[Z1 sync] pullClubDataRemote: no session, skipped"); return null; }
    const rows = await sbRest(`/club_data?user_id=eq.${sess.id}&select=data,updated_at`, { token: sess.access_token });
    const row = rows && rows[0];
    if (!row) console.warn("[Z1 sync] pullClubDataRemote: no row yet for", sess.id);
    return row ? { data: row.data, updatedAt: new Date(row.updated_at).getTime() } : null;
  } catch (e) { console.warn("[Z1 sync] pullClubDataRemote failed:", e.message); return null; }
}
const toSession = j => ({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in || 3600) * 1000, id: j.user?.id, email: j.user?.email });
async function freshToken() {
  const s = readSb(); if (!s) return null;
  if (s.expires_at - Date.now() > 20000) return s;
  try { const j = await sbAuth("/token?grant_type=refresh_token", { refresh_token: s.refresh_token }); const ns = toSession(j); writeSb(ns); return ns; }
  catch { writeSb(null); return null; }
}
// Supabase's own ("Confirm signup" / "Reset Password") email templates, once custom SMTP is set
// up, can be pointed at this site instead of Supabase's own /verify endpoint — important, because
// mail providers (Gmail etc.) pre-scan links in a new email for safety, which silently burns a
// one-time verify link before the person ever opens it. Landing here first and spending the token
// only when the person clicks a button avoids that: an automated scanner's GET never does that.
export function pendingEmailLink() {
  if (!REMOTE || typeof location === "undefined") return null;
  const qs = new URLSearchParams(location.search);
  const tokenHash = qs.get("token_hash"), type = qs.get("type");
  return tokenHash && type ? { tokenHash, type } : null;
}
export async function confirmEmailLink(tokenHash, type) {
  try {
    const sess = toSession(await sbAuth("/verify", { type, token_hash: tokenHash }));
    try { history.replaceState(null, "", location.pathname); } catch {}
    if (!sess?.access_token) return { kind: "error", message: "The link expired. Ask for a new one." };
    // Some GoTrue responses to a token_hash verify omit the `user` object; fetch it so sess.id/email
    // are never missing (a missing id would make every later per-user lookup fail).
    if (!sess.id) { const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${sess.access_token}` } }).then(r => r.json()).catch(() => null); sess.id = u?.id; sess.email = u?.email || sess.email; }
    writeSb(sess);
    if (type === "recovery") return { kind: "reset" };
    if (type === "email_change") return { kind: "email_change" };
    const { user: u, isNew } = await hydrateProfileOrLocal(sess, (sess.email || "").split("@")[0]);
    const db = read(); startSession(db, u, true); write(db);
    return { kind: "signedin", user: u, isNew };
  } catch (e) { return { kind: "error", message: e.message }; }
}
// A Google/Discord sign-in sends the browser here with the same #access_token=... hash shape as
// the old email-link fallback above, just with no `type` at all (type is an email-action thing).
// This doubles as that OAuth return handler: any access_token with no recognised type is a plain
// sign-in, new or returning.
export function oauthUrl(provider) {
  return `${SB_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(location.origin + location.pathname)}`;
}
function sanitizeNick(raw) {
  const n = (raw || "").replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 16);
  return n.length >= 3 ? n : "Player" + Math.floor(1000 + Math.random() * 9000);
}
export async function consumeEmailLink() {
  if (!REMOTE || typeof location === "undefined") return null;
  try {
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));
    const type = hash.get("type");
    const at = hash.get("access_token");
    if (!at) return null;
    const sess = { access_token: at, refresh_token: hash.get("refresh_token"), expires_at: Date.now() + (+hash.get("expires_in") || 3600) * 1000 };
    const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${at}` } }).then(r => r.json()).catch(() => null);
    sess.id = u?.id; sess.email = u?.email;
    try { history.replaceState(null, "", location.pathname); } catch {}
    writeSb(sess);
    if (type === "recovery") return { kind: "reset" };
    if (type === "email_change") return { kind: "email_change" };
    const meta = u?.user_metadata || {};
    const nick = sanitizeNick((sess.email || "").split("@")[0] || meta.full_name || meta.name || meta.user_name);
    const { user: u2, isNew } = await hydrateProfileOrLocal(sess, nick);
    const db = read(); startSession(db, u2, true); write(db);
    return { kind: "signedin", user: u2, isNew };
  } catch (e) { return { kind: "error", message: e.message }; }
}
// Anon-callable RPC (see supabase/profiles.sql): true/false only, exposes nothing else.
export async function nicknameTakenRemote(nick) {
  try { const r = await fetch(`${SB_URL}/rest/v1/rpc/nickname_taken`, { method: "POST", headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` }, body: JSON.stringify({ p_nick: nick }) });
    return r.ok ? await r.json() : false; } catch { return false; }
}
// Fetch (or, the first time, create) this Supabase user's public.profiles row, and merge it into
// the cached local Profile so every existing screen keeps reading the same shape as before.
async function hydrateProfile(sess, wantNickname) {
  const db = read();
  const hadLocal = !!db.users[sess.id];
  let remote = null;
  try { const rows = await sbRest(`/profiles?id=eq.${sess.id}&select=*`, { token: sess.access_token }); remote = rows && rows[0]; } catch {}
  const isNew = !remote && !hadLocal;
  if (!remote && wantNickname) {
    try { const created = await sbRest(`/profiles`, { method: "POST", token: sess.access_token, body: { id: sess.id, nickname: wantNickname } }); remote = Array.isArray(created) ? created[0] : created; }
    catch (e) { throw new Error(/nickname|duplicate/i.test(e.message) ? "This nickname is already taken." : e.message); }
  }
  let u = db.users[sess.id] || newProfile({ nickname: remote?.nickname || wantNickname || sess.email.split("@")[0], email: sess.email, contact: "email", provider: "email", passwordHash: "remote", salt: "", verified: true });
  u = { ...u, id: sess.id, email: sess.email, verified: true, verifiedAt: u.verifiedAt || Date.now(), passwordHash: "remote" };
  if (remote) u = { ...u, nickname: remote.nickname, avatar: remote.avatar ?? u.avatar, gaming: remote.gaming || u.gaming, telegramBot: remote.telegram_bot || u.telegramBot, referral: remote.referral || u.referral, dailyAt: remote.daily_at ?? u.dailyAt, onboarded: !!remote.onboarded, twoFA: !!remote.two_fa, role: remote.role || u.role, banned: !!remote.banned };
  db.users[u.id] = u; write(db);
  return { user: u, isNew };
}
// GoTrue already confirmed the account by the time a link-confirm calls this; the public.profiles
// sync above is a mirror, not the login itself — a hiccup there (RLS not yet seeing a brand-new
// token, a dropped request) must never leave the person stuck outside their own already-confirmed
// account. Builds the same local profile hydrateProfile would for a fresh user, with no network
// call to fail, so a link confirm always finishes signing the person in.
function localProfile(sess, wantNickname) {
  const db = read();
  const isNew = !db.users[sess.id];
  let u = db.users[sess.id] || newProfile({ nickname: wantNickname || sess.email.split("@")[0], email: sess.email, contact: "email", provider: "email", passwordHash: "remote", salt: "", verified: true });
  u = { ...u, id: sess.id, email: sess.email, verified: true, verifiedAt: u.verifiedAt || Date.now(), passwordHash: "remote" };
  db.users[u.id] = u; write(db);
  return { user: u, isNew };
}
async function hydrateProfileOrLocal(sess, wantNickname) {
  try { return await hydrateProfile(sess, wantNickname); }
  catch { return localProfile(sess, wantNickname); }
}

const KEY = "portal_users_db", OLD_KEY = "pp_auth_v1", ALIVE = "portal_session_alive";
const empty = () => ({ version: 2, session: null, users: {}, challenges: {} });
function read() {
  try {
    let db = JSON.parse(localStorage.getItem(KEY));
    if (!db) { // one-time move from the old key
      const old = JSON.parse(localStorage.getItem(OLD_KEY) || "null");
      db = old ? { ...empty(), ...old, version: 2, challenges: {}, users: Object.fromEntries(Object.entries(old.users || {}).map(([k, u]) => [k, { verified: true, ...u }])) } : empty();
    }
    db.challenges = db.challenges || {};
    // "Remember me" off: the session lasts only while this browser session is alive
    if (db.session && db.session.remember === false && !sessionStorage.getItem(ALIVE)) db.session = null;
    return db;
  } catch { return empty(); }
}
const write = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} subs.forEach(f => f()); };
const subs = new Set();
// The admin panel's own sign-in, kept in a key separate from the site's `db.session` — so
// signing in/out of admin.html never touches a player's session on the site's own tabs, and
// signing out of an account on the site never kicks admin.html out either. The two accounts
// (an admin account here, a player account on the site) can be different, in the same browser,
// at the same time. The admin account's profile still lives in `db.users` like any other.
const ADMIN_KEY = "portal_admin_session";
const readAdminSession = () => { try { return JSON.parse(localStorage.getItem(ADMIN_KEY)); } catch { return null; } };
const writeAdminSession = s => { try { if (s) localStorage.setItem(ADMIN_KEY, JSON.stringify(s)); else localStorage.removeItem(ADMIN_KEY); } catch {} subs.forEach(f => f()); };
const uid = () => "u_" + Math.random().toString(36).slice(2, 10);
const refCode = nick => (nick.replace(/[^a-z0-9]/gi, "").slice(0, 6) || "PP").toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
const wait = ms => new Promise(r => setTimeout(r, ms));
const lc = s => (s || "").trim().toLowerCase();

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}
// Local-fallback accounts only (with the Supabase backend on, passwords never reach this code: Supabase Auth
// stores them as bcrypt hashes). PBKDF2-SHA256, 210k iterations, per-user salt; hashes written by the old
// plain salted SHA-256 are still accepted and upgraded to PBKDF2 the next time that user sets a password.
// Identifiers go to the audit log masked (ab***@domain), never in full.
const maskIdent = v => { const t = String(v || "").trim(); const at = t.indexOf("@"); return at > 0 ? t.slice(0, Math.min(2, at)) + "***" + t.slice(at) : t.slice(0, 2) + "***"; };
const PBKDF2_ITER = 210000;
async function hashPw(pw, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: new TextEncoder().encode(salt || "z1"), iterations: PBKDF2_ITER }, key, 256);
  return "p2:" + [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
}
async function verifyPw(pw, salt, stored) {
  if (!stored) return false;
  const calc = stored.startsWith("p2:") ? await hashPw(pw, salt) : await sha256(salt ? `${salt}:${pw}` : pw);
  if (calc.length !== stored.length) return false;
  let d = 0; for (let i = 0; i < calc.length; i++) d |= calc.charCodeAt(i) ^ stored.charCodeAt(i);
  return d === 0;
}
const newSalt = () => [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, "0")).join("");

export function passwordStrength(pw = "") {
  let s = 0;
  if (pw.length >= 8) s++; if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s); // 0..4
}
// Weak / Medium / Strong for the meter
export const strengthLevel = pw => { const s = passwordStrength(pw); return !pw ? null : s <= 1 ? "weak" : s <= 2 ? "medium" : "strong"; };

export const NICK_RE = /^[A-Za-z0-9_.-]{3,16}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const TG_RE = /^@[A-Za-z0-9_]{5,32}$/;
export const contactKind = v => (EMAIL_RE.test((v || "").trim()) ? "email" : TG_RE.test((v || "").trim()) ? "telegram" : null);
export const maskContact = u => {
  if (!u) return "";
  if (u.contact === "telegram" && u.telegram) return u.telegram;
  const e = u.email || ""; const [n, d] = e.split("@"); return d ? `${n.slice(0, 2)}${"•".repeat(Math.max(1, n.length - 2))}@${d}` : e;
};
// live check for the sign-up form
export function nicknameTaken(nick) { const db = read(); return Object.values(db.users).some(u => lc(u.nickname) === lc(nick) && (u.verified || Date.now() - u.createdAt < 15 * 6e4)); }

const NICK_A = ["Volley", "Rabona", "Panenka", "Nutmeg", "TopBins", "Chip", "Curler", "Target", "Libero", "Trequartista"];
const NICK_B = ["King", "Wizard", "Hunter", "Maestro", "Rocket", "Fox", "Engine", "Ghost"];
const randomNick = () => NICK_A[Math.floor(Math.random() * NICK_A.length)] + NICK_B[Math.floor(Math.random() * NICK_B.length)] + Math.floor(10 + Math.random() * 89);

function newProfile({ nickname, email = "", telegram = "", contact = "email", provider, passwordHash, salt, verified = false }) {
  return {
    id: uid(), nickname, email, telegram, contact, provider, passwordHash, salt, verified, verifiedAt: verified ? Date.now() : null,
    avatar: Math.floor(Math.random() * 8), createdAt: Date.now(), referredBy: null,
    gaming: { primary: null, psn: "", xbox: "", ea: "" }, telegramBot: { linked: false, at: null }, twoFA: false,
    referral: { code: refCode(nickname), invited: 0, earned: 0 }, dailyAt: 0, onboarded: false,
  };
}

// ---- verification codes (simulated delivery) ----
export const CODE_TTL = 10 * 6e4, RESEND_S = 59, MAX_TRIES = 5;
const listeners = new Set();
// The UI subscribes here to show the simulated incoming message. A real backend sends the code instead.
export const onCodeSent = f => { listeners.add(f); return () => listeners.delete(f); };
async function sendCode(db, purpose, user) {
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, "0");
  const id = "c_" + Math.random().toString(36).slice(2, 10);
  Object.keys(db.challenges).forEach(k => { const c = db.challenges[k]; if (c.userId === user.id || c.expires < Date.now()) delete db.challenges[k]; });
  const to = user.contact === "telegram" ? user.telegram : user.email;
  db.challenges[id] = { id, purpose, userId: user.id, codeHash: await sha256(`${id}:${code}`), expires: Date.now() + CODE_TTL, sentAt: Date.now(), tries: 0, to };
  write(db);
  listeners.forEach(f => f({ code, to, channel: user.contact || "email", purpose }));
  return { challengeId: id, to, channel: user.contact || "email", purpose };
}
function findUser(db, ident) {
  const v = lc(ident).replace(/^@/, "");
  return Object.values(db.users).find(u => lc(u.nickname) === v || lc(u.email) === v || lc(u.telegram).replace(/^@/, "") === v) || null;
}
const startSession = (db, user, remember = true) => {
  db.session = { userId: user.id, provider: user.provider, at: Date.now(), remember };
  try { if (!remember) sessionStorage.setItem(ALIVE, "1"); } catch {}
};

// ---- backend adapter (swap these for real API calls) ----
export const backend = {
  // OAuth stub: a real build would redirect to the provider and get the profile back.
  async signInWithProvider(provider) {
    await wait(1000);
    const db = read(), existing = Object.values(db.users).find(u => u.provider === provider);
    const user = existing || newProfile({ nickname: randomNick(), provider, verified: true });
    db.users[user.id] = user; startSession(db, user); write(db);
    return { user, isNew: !existing };
  },
  // Step 1 of sign-up: create the account (unverified) and send a code.
  async startSignUp({ nickname, contact, password, referral }) {
    if (REMOTE) {
      if (!NICK_RE.test(nickname)) throw new Error("Nickname: 3–16 letters, digits, _ . -");
      const email = contact.trim();
      if (!EMAIL_RE.test(email)) throw new Error("Enter a valid email address.");
      if (await nicknameTakenRemote(nickname)) throw new Error("This nickname is already taken.");
      await sbAuth(`/signup?redirect_to=${encodeURIComponent(location.origin + location.pathname)}`, { email, password, data: { nickname } });
      return { userId: email, challengeId: email, to: email, channel: "email", purpose: "verify", pendingNick: nickname };
    }
    await wait(600);
    const db = read(), kind = contactKind(contact), c = contact.trim();
    if (!NICK_RE.test(nickname)) throw new Error("Nickname: 3–16 letters, digits, _ . -");
    if (!kind) throw new Error("Enter an email or a Telegram @username.");
    // drop stale unverified sign-ups with the same nickname or contact
    Object.values(db.users).forEach(u => { if (!u.verified && (lc(u.nickname) === lc(nickname) || lc(u.email) === lc(c) || lc(u.telegram) === lc(c))) delete db.users[u.id]; });
    if (Object.values(db.users).some(u => lc(u.nickname) === lc(nickname))) throw new Error("This nickname is already taken.");
    if (Object.values(db.users).some(u => (kind === "email" ? lc(u.email) : lc(u.telegram)) === lc(c))) throw new Error(`An account with this ${kind === "email" ? "email" : "Telegram"} already exists. Sign in instead.`);
    const salt = newSalt();
    const user = newProfile({ nickname, email: kind === "email" ? c : "", telegram: kind === "telegram" ? c : "", contact: kind, provider: "email", passwordHash: await hashPw(password, salt), salt });
    const ref = (referral || "").trim().toUpperCase();
    if (ref) { const inviter = Object.values(db.users).find(u => u.verified && u.referral?.code === ref); if (!inviter) throw new Error("This friend code doesn't exist."); user.referredBy = inviter.id; }
    db.users[user.id] = user;
    return { userId: user.id, ...(await sendCode(db, "verify", user)) };
  },
  // Change the email / Telegram of an unverified sign-up and send a new code.
  async changeContact(userId, contact) {
    const db = read(), u = db.users[userId], kind = contactKind(contact), c = contact.trim();
    if (!u || u.verified) throw new Error("Start the sign-up again.");
    if (!kind) throw new Error("Enter an email or a Telegram @username.");
    if (Object.values(db.users).some(x => x.id !== userId && (kind === "email" ? lc(x.email) : lc(x.telegram)) === lc(c))) throw new Error("This contact is already used by another account.");
    db.users[userId] = { ...u, email: kind === "email" ? c : "", telegram: kind === "telegram" ? c : "", contact: kind };
    return sendCode(db, "verify", db.users[userId]);
  },
  async resendCode(challengeId, purpose = "verify") {
    if (REMOTE) {
      const rt = `?redirect_to=${encodeURIComponent(location.origin + location.pathname)}`;
      if (purpose === "reset") await sbAuth(`/recover${rt}`, { email: challengeId });
      else await sbAuth(`/resend${rt}`, { type: "signup", email: challengeId });
      return { challengeId, to: challengeId, channel: "email", purpose };
    }
    const db = read(), ch = db.challenges[challengeId]; if (!ch) throw new Error("The code expired. Start again.");
    if (Date.now() - ch.sentAt < RESEND_S * 1000) throw new Error("Please wait before asking for a new code.");
    return sendCode(db, ch.purpose, db.users[ch.userId]);
  },
  // Check a code. verify -> account verified + signed in (isNew); login -> signed in; reset -> returns a reset token.
  async verifyCode(challengeId, code, { remember = true, purpose, nickname } = {}) {
    if (REMOTE) {
      if (purpose === "reset") { const j = await sbAuth("/verify", { type: "recovery", email: challengeId, token: code }); writeSb(toSession(j)); return { resetToken: "remote" }; }
      const j = await sbAuth("/verify", { type: "signup", email: challengeId, token: code });
      const sess = toSession(j); writeSb(sess);
      const { user: u } = await hydrateProfile(sess, nickname);
      const db = read(); startSession(db, u, remember); write(db);
      return { user: u, isNew: true };
    }
    await wait(450);
    const db = read(), ch = db.challenges[challengeId];
    if (!ch || ch.expires < Date.now()) throw new Error("The code expired. Ask for a new one.");
    if (ch.tries >= MAX_TRIES) throw new Error("Too many attempts. Ask for a new code.");
    if (ch.codeHash !== await sha256(`${challengeId}:${code}`)) { ch.tries++; write(db); throw new Error(`Wrong code. ${MAX_TRIES - ch.tries} attempts left.`); }
    const user = db.users[ch.userId]; delete db.challenges[challengeId];
    if (ch.purpose === "reset") { const token = "r_" + Math.random().toString(36).slice(2, 12); db.challenges[token] = { id: token, purpose: "reset-ok", userId: user.id, expires: Date.now() + CODE_TTL }; write(db); return { resetToken: token }; }
    let isNew = false;
    if (ch.purpose === "verify" && !user.verified) {
      user.verified = true; user.verifiedAt = Date.now(); isNew = true;
      const inviter = user.referredBy && db.users[user.referredBy];
      if (inviter) inviter.referral = { ...inviter.referral, invited: (inviter.referral?.invited || 0) + 1 };
    }
    startSession(db, user, remember); write(db);
    return { user, isNew };
  },
  // Sign in with nickname / email / @telegram + password. Unverified accounts and 2FA get a code first.
  async signIn({ ident, password, remember = true }) {
    if (REMOTE) {
      const email = ident.trim();
      if (!EMAIL_RE.test(email)) throw new Error("Sign in with your email.");
      let j;
      try { j = await sbAuth("/token?grant_type=password", { email, password }); }
      catch (e) {
        if (/confirm/i.test(e.message)) { await sbAuth("/resend", { type: "signup", email }).catch(() => {}); return { needCode: true, challengeId: email, to: email, channel: "email", purpose: "verify" }; }
        logSecurityEvent("login_failed", maskIdent(email));
        throw new Error("Wrong email or password.");
      }
      const sess = toSession(j); writeSb(sess);
      const { user: u } = await hydrateProfile(sess);
      if (u.banned) { writeSb(null); throw new Error("This account is blocked. Contact support."); }
      const db = read(); startSession(db, u, remember); write(db);
      return { user: u, isNew: false };
    }
    await wait(550);
    const db = read(), user = findUser(db, ident);
    if (!user || !user.passwordHash || !(await verifyPw(password, user.salt, user.passwordHash))) { logSecurityEvent("login_failed", maskIdent(ident)); throw new Error("Wrong nickname/email or password."); }
    if (user.banned) throw new Error("This account is blocked. Contact support.");
    if (!user.verified) return { needCode: true, ...(await sendCode(db, "verify", user)) };
    if (user.twoFA) return { needCode: true, ...(await sendCode(db, "login", user)) };
    startSession(db, user, remember); write(db);
    return { user, isNew: false };
  },
  async startReset(ident) {
    if (REMOTE) {
      const email = ident.trim();
      if (!EMAIL_RE.test(email)) throw new Error("Enter the email on your account.");
      logSecurityEvent("reset_requested", maskIdent(email));
      await sbAuth(`/recover?redirect_to=${encodeURIComponent(location.origin + location.pathname)}`, { email });
      return { challengeId: email, to: email, channel: "email", purpose: "reset" };
    }
    await wait(500);
    const db = read(), user = findUser(db, ident);
    if (!user || !user.passwordHash) throw new Error("No account with this nickname, email or Telegram.");
    return sendCode(db, "reset", user);
  },
  async finishReset(token, password) {
    if (REMOTE) {
      const sess = readSb(); if (!sess) throw new Error("The reset link expired. Start again.");
      await sbAuthUser(sess.access_token, { password });
      const { user: u } = await hydrateProfile(sess);
      const db = read(); startSession(db, u, true); write(db);
      return { user: u, isNew: false };
    }
    const db = read(), t = db.challenges[token];
    if (!t || t.purpose !== "reset-ok" || t.expires < Date.now()) throw new Error("The reset link expired. Start again.");
    const u = db.users[t.userId], salt = newSalt();
    db.users[u.id] = { ...u, salt, passwordHash: await hashPw(password, salt), verified: true, verifiedAt: u.verifiedAt || Date.now() };
    delete db.challenges[token]; startSession(db, db.users[u.id]); write(db);
    return { user: db.users[u.id], isNew: false };
  },
  async changePassword(current, next) {
    if (REMOTE) {
      const sess = await freshToken(); if (!sess) throw new Error("Sign in first.");
      try { await sbAuth("/token?grant_type=password", { email: sess.email, password: current }); } catch { throw new Error("The current password is wrong."); }
      await sbAuthUser(sess.access_token, { password: next });
      return;
    }
    await wait(400);
    const db = read(), u = db.session && db.users[db.session.userId]; if (!u) throw new Error("Sign in first.");
    if (u.passwordHash && !(await verifyPw(current, u.salt, u.passwordHash))) throw new Error("The current password is wrong.");
    const salt = newSalt(); db.users[u.id] = { ...u, salt, passwordHash: await hashPw(next, salt) }; write(db);
  },
  // Change the email of an already signed-in, verified account (demo: no new confirmation code; a real backend would send one).
  async changeEmail(current, next) {
    if (REMOTE) {
      const sess = await freshToken(); if (!sess) throw new Error("Sign in first.");
      try { await sbAuth("/token?grant_type=password", { email: sess.email, password: current }); } catch { throw new Error("The current password is wrong."); }
      const c = next.trim(); if (!EMAIL_RE.test(c)) throw new Error("Enter a valid email address.");
      await sbAuthUser(sess.access_token, { email: c });
      return { pending: true }; // Supabase swaps the address over once the confirmation link is clicked
    }
    await wait(400);
    const db = read(), u = db.session && db.users[db.session.userId]; if (!u) throw new Error("Sign in first.");
    if (u.passwordHash && !(await verifyPw(current, u.salt, u.passwordHash))) throw new Error("The current password is wrong.");
    const c = next.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) throw new Error("Enter a valid email address.");
    if (Object.values(db.users).some(x => x.id !== u.id && lc(x.email) === lc(c))) throw new Error("This email is already used by another account.");
    db.users[u.id] = { ...u, email: c, contact: "email" }; write(db);
    return db.users[u.id];
  },
  signOut() {
    if (REMOTE) { const s = readSb(); writeSb(null); if (s) fetch(`${SB_URL}/auth/v1/logout`, { method: "POST", headers: { apikey: SB_KEY, Authorization: `Bearer ${s.access_token}` } }).catch(() => {}); }
    const db = read(); db.session = null; write(db);
  },

  // ---- Admin panel (demo: the role lives in this browser; a real backend checks it on the server) ----
  listUsers() { return Object.values(read().users).sort((a, b) => b.createdAt - a.createdAt); },
  adminPatch(id, patch) {
    const db = read(), u = db.users[id]; if (!u) return;
    db.users[id] = typeof patch === "function" ? patch(u) : { ...u, ...patch };
    if (db.users[id].banned && db.session?.userId === id) db.session = null; // a ban ends the session
    write(db);
  },
  // Coins for one account: added to the wallet the next time that account is signed in here.
  // wallet: "main" (withdrawable, the default) or "bonus" (site-only, per the ledger rules).
  // kind: null for an ordinary balance correction, or "tournament" for a Turnover Race prize
  // (credited with the TOURNAMENT_PRIZE ledger type instead of ADMIN_ADJUST).
  adminGrant(id, coins, note = "", wallet = "main", kind = null) { this.adminPatch(id, u => ({ ...u, grants: [...(u.grants || []), { id: Math.random().toString(36).slice(2, 9), coins, wallet, note, kind, at: Date.now() }] })); },
  // An order cancellation's refund: points (what the order was paid in) and, if part of the
  // order's price was covered by locked bonus coins, that amount back into the bonus wallet.
  // Queued the same way as adminGrant — orders are global/account-independent now (see
  // src/orders.js), so this can't just add to "the current wallet" the way the old single-blob
  // architecture did; it has to reach the specific account the order belongs to, whenever that
  // account is next signed in here.
  refundOrder(id, { points = 0, bonusBack = 0, note = "" } = {}) {
    if (!id || (!points && !bonusBack)) return;
    this.adminPatch(id, u => ({ ...u, grants: [...(u.grants || []), { id: Math.random().toString(36).slice(2, 9), coins: 0, points, bonusBack, wallet: "main", note, kind: "order_refund", at: Date.now() }] }));
  },
  // One-click Turnover Race payout: queues the grant AND stamps the account so the Admin panel's
  // prize list can show a permanent "Prize given ✓" for this season, regardless of whether the
  // account ever signs back in to actually collect the coins.
  giveTournamentPrize(id, coins, seasonId) {
    this.adminGrant(id, coins, `Turnover Race prize (${seasonId})`, "main", "tournament");
    this.adminPatch(id, u => ({ ...u, racePrizes: { ...(u.racePrizes || {}), [seasonId]: { coins, at: Date.now() } } }));
  },
  // The signed-in browser pushes its own wallet numbers here after every change, purely so the
  // admin panel has something to show for that account — this demo has no real server wallet,
  // so it is always a "last synced" snapshot, never a live balance the admin can trust blindly.
  // Keeps a short rolling history too (up to 6 points), which is all the Admin panel's anomaly
  // radar has to go on: a real backend would watch this server-side instead.
  syncWallet(id, { mainBalance, bonusBalance, ledgerTail, wallet, vault = 0 }) {
    this.adminPatch(id, u => {
      const hist = [...(u.wallet?.history || []), { at: Date.now(), total: mainBalance + bonusBalance }].slice(-6);
      return { ...u, wallet: { mainBalance, bonusBalance, ledgerTail, vault, syncedAt: Date.now(), history: hist } };
    });
    // Also pushes the FULL wallet (mainBalance/bonusBalance/ledger/wager) to this account's own
    // Supabase row, so it follows the account to the next browser/device it signs into — see
    // pushWalletRemote above and supabase/wallet.sql. Only when the caller passes the full shape;
    // syncRace/syncActivity-style callers that only have the summary fields skip this.
    if (wallet) pushWalletRemote(wallet);
  },
  // Pushes this browser's own copy of the account's Turnover Race standing (cup.js's record),
  // so the Admin panel's prize tab has something real to rank — same "last synced" honesty note.
  syncRace(id, { seasonId, xp, by }) {
    this.adminPatch(id, u => ({ ...u, race: { seasonId, xp, by, syncedAt: Date.now() } }));
  },
  // Tail of this account's own activity log (activityLog.js), synced so the Admin panel's
  // per-user Activity Log can show it without needing this browser to still be on that account.
  syncActivity(id, tail) {
    this.adminPatch(id, u => ({ ...u, activityTail: tail }));
  },
  // Referral: the inviter earns 10% of each credited order of a friend as bonus coins, paid
  // into their bonus wallet the next time they are signed in on this browser.
  referralReward(inviterId, coins) { if (coins > 0) this.adminPatch(inviterId, u => ({ ...u, referral: { ...u.referral, earned: (u.referral?.earned || 0) + coins, pending: (u.referral?.pending || 0) + coins } })); },
  takeReferralBonus(id) { const db = read(), u = db.users[id], n = u?.referral?.pending || 0; if (!n) return 0; db.users[id] = { ...u, referral: { ...u.referral, pending: 0 } }; write(db); return n; },
  takeGrants(id) { const db = read(), u = db.users[id]; if (!u?.grants?.length) return []; const g = u.grants; db.users[id] = { ...u, grants: [] }; write(db); return g; },
  // Admin's "Reset season" on the Turnover Race & Prizes tab: clears every account's synced
  // race snapshot and prize-given marks, so the Top 10 starts clean for the new weekly cycle.
  // Each account's own s.cup record still resets on its own, by date, the next time it is open —
  // this just clears what the Admin panel has cached about the season that just ended.
  resetRaceSnapshots() {
    const db = read();
    for (const id of Object.keys(db.users)) { const u = db.users[id]; if (u.race || u.racePrizes) db.users[id] = { ...u, race: null, racePrizes: {} }; }
    write(db);
  },
  // New temporary password, shown once to the admin; the user changes it after signing in.
  async adminResetPassword(id) {
    const db = read(), u = db.users[id]; if (!u) throw new Error("No such user.");
    const tmp = "Z1-" + Math.random().toString(36).slice(2, 6).toUpperCase() + Math.floor(1000 + Math.random() * 9000), salt = newSalt();
    db.users[id] = { ...u, salt, passwordHash: await hashPw(tmp, salt), mustChange: true }; write(db);
    return tmp;
  },
  update(patch) {
    const db = read(), id = db.session?.userId; if (!id) return;
    const u = db.users[id], nu = typeof patch === "function" ? patch(u) : { ...u, ...patch };
    db.users[id] = nu; write(db);
    if (REMOTE) {
      const s = readSb();
      if (s && s.id === id) sbRest(`/profiles?id=eq.${id}`, { method: "PATCH", token: s.access_token, body: { nickname: nu.nickname, avatar: nu.avatar, gaming: nu.gaming, telegram_bot: nu.telegramBot, referral: nu.referral, daily_at: nu.dailyAt, onboarded: nu.onboarded, two_fa: nu.twoFA } }).catch(() => {});
    }
  },
};

// The admin console's local profile. It has NO password: signing in is done with the operator key, which is
// verified on the server (see signInAdminWithKey and supabase/security.sql). Any admin profile left over from
// the old hard-coded admin/admin123 login has its password hash wiped here.
export async function ensureAdmin() {
  const db = read(); let dirty = false;
  for (const id of Object.keys(db.users)) { const u = db.users[id]; if (u.role === "admin" && (u.passwordHash || u.salt)) { db.users[id] = { ...u, passwordHash: "", salt: "" }; dirty = true; } }
  if (!Object.values(db.users).some(u => u.role === "admin")) {
    const u = newProfile({ nickname: "admin", email: "admin@z1-fut.local", provider: "email", passwordHash: "", salt: "", verified: true });
    db.users[u.id] = { ...u, role: "admin", onboarded: true, avatar: 3 }; dirty = true;
  }
  if (dirty) write(db);
}
export const isAdmin = u => u?.role === "admin";

// Admin sign-in: the only credential is the operator key, checked by the server (security.sql admin_verify).
// There is no admin password in the code or the repo. Lockout/throttle lives in the database function.
export async function signInAdminWithKey({ key, remember = true }) {
  await verifyAdminKey(key);
  await ensureAdmin();
  const db = read(), user = Object.values(db.users).find(u => u.role === "admin");
  if (!user) throw new Error("No admin profile.");
  writeAdminSession({ userId: user.id, at: Date.now(), remember });
  return { user, isNew: false };
}
export function signOutAdmin() { writeAdminSession(null); }
// Mirrors useAuth() but resolves `user` from the admin-only session above instead of the site's.
export function useAdminAuth() {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump(n => n + 1);
    subs.add(f);
    const st = e => { if (e.key === KEY || e.key === ADMIN_KEY) f(); };
    window.addEventListener("storage", st);
    return () => { subs.delete(f); window.removeEventListener("storage", st); };
  }, []);
  const sess = readAdminSession(), db = read();
  return { user: sess ? db.users[sess.userId] || null : null };
}

// Reads the signed-in account id straight from storage — safe to call from anywhere (even a
// memoized callback created before a component has its own `user` yet), unlike useAuth()'s own
// `user`, which only updates on that component's next render.
export function currentUserId() { const db = read(); return db.session ? db.session.userId : null; }

// A valid Supabase access token for the signed-in SITE account (never the local-only admin
// session) — for a feature that must act as that specific real account against Supabase (RLS
// keyed on auth.uid()), such as src/orders.js's own order creation/resubmit. null when not
// REMOTE, not signed in, or the token couldn't be refreshed.
export async function getAccessToken() { if (!REMOTE) return null; const s = await freshToken(); return s?.access_token || null; }

export function useAuth() {
  const [db, setDb] = useState(read);
  useEffect(() => { const f = () => setDb(read()); subs.add(f); const st = e => e.key === KEY && f(); window.addEventListener("storage", st); return () => { subs.delete(f); window.removeEventListener("storage", st); }; }, []);
  // Keep the Supabase session's access token from expiring under a signed-in tab.
  useEffect(() => { if (!REMOTE) return; freshToken(); const t = setInterval(freshToken, 5 * 6e4); return () => clearInterval(t); }, []);
  const user = db.session ? db.users[db.session.userId] || null : null;
  return { user, ...backend };
}

// ---- VIP ranks from completed order volume (coins) ----
// discount: % off every Coin Shop price · cashback: % of the order's coins paid to the bonus
// wallet when the order is credited · priority: orders go to the top of the admin queue ·
// manager: support chats go to the top of the Support Desk, marked "Personal manager".
export const TIERS = [
  { id: "starter", name: "Starter", from: 0, discount: 0, cashback: 0, color: "#94a3b8" },
  { id: "pro", name: "Pro", from: 1e6, discount: 3, cashback: 3, color: "#22d3ee" },
  { id: "elite", name: "Elite", from: 5e6, discount: 6, cashback: 5, priority: true, color: "#a855f7" },
  { id: "legend", name: "Legend VIP", from: 15e6, discount: 10, cashback: 8, priority: true, manager: true, color: "#fcd34d" },
];
export function tierOf(volume, override) {
  if (override && override !== "auto") { const i = TIERS.findIndex(t => t.id === override); if (i >= 0) return { ...TIERS[i], next: null, progress: 1, toNext: 0, manual: true }; }
  let i = 0; TIERS.forEach((t, k) => { if (volume >= t.from) i = k; });
  const cur = TIERS[i], next = TIERS[i + 1];
  return { ...cur, next, progress: next ? (volume - cur.from) / (next.from - cur.from) : 1, toNext: next ? next.from - volume : 0 };
}

export const DAILY_BONUS = 25000;
export const canClaimDaily = u => !!u && new Date(u.dailyAt || 0).toDateString() !== new Date().toDateString();
export const WELCOME_BONUS = 50000;
