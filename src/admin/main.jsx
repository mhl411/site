// Standalone Admin panel page (admin.html), separate from the site. It shares the browser's
// localStorage with the site (same origin), so every change applies to open site tabs at once.
// Demo only: the admin role is checked in the browser. A real deployment needs server checks.
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import { initPerfMode } from "../motion.js";
import { initLive } from "../live.js";
import { ensureAdmin, useAuth, isAdmin, backend, signInAdminLocal } from "../auth.js";
import { setPageLang } from "../domI18n.js";
import AdminPanel from "./AdminPanel.jsx";
import LogoMark from "../components/LogoMark.jsx";
import "../index.css";

initPerfMode();
initLive();
ensureAdmin();
// The admin console is Russian-only (the admin's own working language); unlike the public
// site it has no language switcher and doesn't read/write pp_lang.
document.documentElement.lang = "ru";
setPageLang("ru");

const KEY = "pp_store_v3";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const SITE = "./";

function AdminApp() {
  const { user } = useAuth();
  const [s, setRaw] = useState(load);
  const [note, setNote] = useState(null);
  // the site's own state (orders, points): read it, write it back, follow changes from site tabs
  const setS = f => setRaw(v => { const n = typeof f === "function" ? f(v) : f; try { localStorage.setItem(KEY, JSON.stringify(n)); } catch {} return n; });
  useEffect(() => { const on = e => { if (e.key === KEY && e.newValue) { try { setRaw(JSON.parse(e.newValue)); } catch {} } }; window.addEventListener("storage", on); return () => window.removeEventListener("storage", on); }, []);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), 2600); return () => clearTimeout(t); }, [note]);

  if (!isAdmin(user)) return <Login user={user} />;
  return (
    <>
      <AdminPanel s={s} setS={setS} user={user} onExit={() => { location.href = SITE; }} onToast={setNote} />
      {note && <div className="fixed bottom-5 left-1/2 z-[150] -translate-x-1/2 rounded-full border border-emerald/30 bg-bg-1 px-4 py-2 text-[13px] font-semibold text-emerald shadow-2xl">{note}</div>}
    </>
  );
}

function Login({ user }) {
  const [ident, setIdent] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const submit = async e => {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      const r = await signInAdminLocal({ ident: ident.trim(), password: pw });
      if (!isAdmin(r.user)) { backend.signOut(); setErr("This account has no admin rights."); }
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const field = "h-11 w-full rounded-[10px] border border-line bg-bg-2/60 px-3 text-[14px] text-fg-1 outline-none transition-colors focus:border-brand/60";
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-bg-0 p-5 text-fg-1">
      <form onSubmit={submit} className="w-full max-w-sm rounded-[18px] border border-line bg-bg-1 p-6 shadow-2xl">
        <div className="mb-5 flex items-center gap-2.5">
          <LogoMark className="h-10 w-10" />
          <div className="leading-tight">
            <div className="font-display text-[20px] font-bold tracking-[.08em]">Z<span className="text-brand">1</span></div>
            <div className="text-[10px] font-bold uppercase tracking-[.22em] text-gold">LiveOps Console</div>
          </div>
        </div>
        <h1 className="text-[18px] font-semibold">Admin sign-in</h1>
        {user && <p className="mt-1 text-[12.5px] text-fg-3">Signed in as {user.nickname}, which is not an admin account.</p>}
        <label className="mt-4 block text-[12px] font-semibold uppercase tracking-[.12em] text-fg-3">Nickname or email
          <input className={`${field} mt-1.5`} autoComplete="username" value={ident} onChange={e => setIdent(e.target.value)} autoFocus />
        </label>
        <label className="mt-3 block text-[12px] font-semibold uppercase tracking-[.12em] text-fg-3">Password
          <input className={`${field} mt-1.5`} type="password" autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} />
        </label>
        {err && <p role="alert" className="mt-3 text-[13px] text-danger">{err}</p>}
        <button type="submit" disabled={busy || !ident || !pw} className="mt-5 h-11 w-full rounded-[10px] bg-brand font-semibold text-bg-0 transition-opacity disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
        <a href={SITE} className="mt-4 block text-center text-[12.5px] text-fg-3 hover:text-fg-2">← Back to the site</a>
      </form>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<MotionConfig reducedMotion="user"><AdminApp /></MotionConfig>);
