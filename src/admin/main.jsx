// Standalone Admin panel page (admin.html), separate from the site. It shares the browser's
// localStorage with the site (same origin), so every change applies to open site tabs at once.
// Demo only: the admin role is checked in the browser. A real deployment needs server checks.
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import { initPerfMode } from "../motion.js";
import { initLive } from "../live.js";
import { ensureAdmin, useAdminAuth, isAdmin, signInAdminLocal, signOutAdmin } from "../auth.js";
import { setPageLang } from "../domI18n.js";
import { GLOBAL_ORDERS_KEY, loadOrders, saveOrders, pullAllOrdersAdmin } from "../orders.js";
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

const SITE = "./";

function AdminApp() {
  // Admin's own sign-in, kept apart from whichever account (if any) is signed in on the site's
  // own tabs in this browser — so you can order coins as one account on the site while admin.html
  // stays signed in as the admin account, and signing out of either never affects the other.
  const { user } = useAdminAuth();
  // Orders are global and account-independent (src/orders.js's global_orders_db) — never the
  // per-account `pp_store_v3::<uid>` wallet store the site itself now uses, so the Admin panel
  // always sees every order from every account regardless of who (if anyone) is signed in on
  // the site's own tabs, and signing in/out of an account here never touches this list.
  const [orders, setOrdersRaw] = useState(loadOrders);
  const [note, setNote] = useState(null);
  const s = { orders };
  const setS = f => setOrdersRaw(v => {
    const n = typeof f === "function" ? f({ orders: v }) : f;
    const list = n.orders || [];
    saveOrders(list);
    return list;
  });
  useEffect(() => { const on = e => { if (e.key === GLOBAL_ORDERS_KEY && e.newValue) { try { setOrdersRaw(JSON.parse(e.newValue)); } catch {} } }; window.addEventListener("storage", on); return () => window.removeEventListener("storage", on); }, []);
  // Pulls every order from Supabase every few seconds (via the Live Support operator key) and
  // merges it in — this is what makes an order placed in a different browser/device show up here,
  // since `storage` events above only ever fire for other tabs of this SAME browser. Silent no-op
  // if no operator key is saved yet or the network is unreachable: admin.html keeps showing
  // whatever it already has locally, same as before this existed.
  useEffect(() => { let on = true; const tick = () => pullAllOrdersAdmin().then(() => { if (on) setOrdersRaw(loadOrders()); }); tick(); const t = setInterval(tick, 5000); return () => { on = false; clearInterval(t); }; }, []);
  useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(null), 2600); return () => clearTimeout(t); }, [note]);

  if (!isAdmin(user)) return <Login user={user} />;
  return (
    <>
      <AdminPanel s={s} setS={setS} user={user} onExit={() => { location.href = SITE; }} onSignOut={signOutAdmin} onToast={setNote} />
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
      if (!isAdmin(r.user)) { signOutAdmin(); setErr("This account has no admin rights."); }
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
