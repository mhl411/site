// Account layer. Everything lives in localStorage under one key with a clean, backend-shaped
// structure: { version, session, users: { [id]: Profile } }. To move to Supabase / Firebase /
// NextAuth, replace the functions in `backend` below; the UI only talks to this module.
//
// Profile = {
//   id, nickname, email, provider: "telegram" | "discord" | "google" | "email",
//   passwordHash?  (SHA-256 of the site password, never the password itself),
//   avatar: 0..7, createdAt,
//   gaming: { primary: "ps" | "xbox" | "pc" | null, psn, xbox, ea },   // public IDs only, never passwords
//   telegramBot: { linked, at }, twoFA, referral: { code, invited, earned }, dailyAt, onboarded
// }
import { useEffect, useState } from "react";

const KEY = "pp_auth_v1";
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { version: 1, session: null, users: {} }; } catch { return { version: 1, session: null, users: {} }; } };
const write = db => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch {} subs.forEach(f => f()); };
const subs = new Set();
const uid = () => "u_" + Math.random().toString(36).slice(2, 10);
const refCode = nick => (nick.replace(/[^a-z0-9]/gi, "").slice(0, 6) || "PP").toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
const wait = ms => new Promise(r => setTimeout(r, ms));

export async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export function passwordStrength(pw = "") {
  let s = 0;
  if (pw.length >= 8) s++; if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++; if (/\d/.test(pw)) s++; if (/[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s); // 0..4
}

const NICK_A = ["Volley", "Rabona", "Panenka", "Nutmeg", "TopBins", "Chip", "Curler", "Target", "Libero", "Trequartista"];
const NICK_B = ["King", "Wizard", "Hunter", "Maestro", "Rocket", "Fox", "Engine", "Ghost"];
const randomNick = () => NICK_A[Math.floor(Math.random() * NICK_A.length)] + NICK_B[Math.floor(Math.random() * NICK_B.length)] + Math.floor(10 + Math.random() * 89);

function newProfile({ nickname, email = "", provider, passwordHash }) {
  return {
    id: uid(), nickname, email, provider, passwordHash, avatar: Math.floor(Math.random() * 8), createdAt: Date.now(),
    gaming: { primary: null, psn: "", xbox: "", ea: "" }, telegramBot: { linked: false, at: null }, twoFA: false,
    referral: { code: refCode(nickname), invited: 0, earned: 0 }, dailyAt: 0, onboarded: false,
  };
}

// ---- backend adapter (swap these for real API calls) ----
export const backend = {
  // OAuth stub: a real build would redirect to the provider and get the profile back.
  async signInWithProvider(provider) {
    await wait(1000);
    const db = read(), existing = Object.values(db.users).find(u => u.provider === provider);
    const user = existing || newProfile({ nickname: randomNick(), provider });
    db.users[user.id] = user; db.session = { userId: user.id, provider, at: Date.now() }; write(db);
    return { user, isNew: !existing };
  },
  async signUpEmail({ nickname, email, password }) {
    await wait(700);
    const db = read();
    if (Object.values(db.users).some(u => u.email && u.email.toLowerCase() === email.toLowerCase())) throw new Error("An account with this email already exists. Sign in instead.");
    const user = newProfile({ nickname, email, provider: "email", passwordHash: await sha256(password) });
    db.users[user.id] = user; db.session = { userId: user.id, provider: "email", at: Date.now() }; write(db);
    return { user, isNew: true };
  },
  async signInEmail({ email, password }) {
    await wait(600);
    const db = read(), user = Object.values(db.users).find(u => u.email && u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.passwordHash !== await sha256(password)) throw new Error("Wrong email or password.");
    db.session = { userId: user.id, provider: "email", at: Date.now() }; write(db);
    return { user, isNew: false };
  },
  signOut() { const db = read(); db.session = null; write(db); },
  update(patch) {
    const db = read(), id = db.session?.userId; if (!id) return;
    const u = db.users[id]; db.users[id] = typeof patch === "function" ? patch(u) : { ...u, ...patch }; write(db);
  },
};

export function useAuth() {
  const [db, setDb] = useState(read);
  useEffect(() => { const f = () => setDb(read()); subs.add(f); const st = e => e.key === KEY && f(); window.addEventListener("storage", st); return () => { subs.delete(f); window.removeEventListener("storage", st); }; }, []);
  const user = db.session ? db.users[db.session.userId] || null : null;
  return { user, ...backend };
}

// ---- VIP tiers from completed order volume (coins) ----
export const TIERS = [
  { id: "bronze", name: "Bronze VIP", from: 0, discount: 2, color: "#fb923c" },
  { id: "silver", name: "Silver VIP", from: 5e6, discount: 5, color: "#e2e8f0" },
  { id: "gold", name: "Gold VIP", from: 20e6, discount: 8, color: "#fcd34d" },
];
export function tierOf(volume) {
  let i = 0; TIERS.forEach((t, k) => { if (volume >= t.from) i = k; });
  const cur = TIERS[i], next = TIERS[i + 1];
  return { ...cur, next, progress: next ? (volume - cur.from) / (next.from - cur.from) : 1, toNext: next ? next.from - volume : 0 };
}

export const DAILY_BONUS = 25000;
export const canClaimDaily = u => !!u && new Date(u.dailyAt || 0).toDateString() !== new Date().toDateString();
export const WELCOME_BONUS = 50000;
