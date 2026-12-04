import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Gamepad2, Globe, Mail, Lock, User, Gift, Loader2, ShieldCheck, Check, Eye, EyeOff } from "lucide-react";
import Modal from "./Modal.jsx";
import { backend, passwordStrength, WELCOME_BONUS } from "../auth.js";
import { fmt } from "../data.js";

const PROVIDERS = [
  { id: "telegram", label: "Continue with Telegram", icon: Send, bg: "#229ED9", fg: "#fff" },
  { id: "discord", label: "Continue with Discord", icon: Gamepad2, bg: "#5865F2", fg: "#fff" },
  { id: "google", label: "Continue with Google", icon: Globe, bg: "#f8fafc", fg: "#111827" },
];
const STRENGTH = [["Too weak", "bg-rose-500"], ["Weak", "bg-orange-500"], ["Fair", "bg-amber-400"], ["Good", "bg-lime-400"], ["Strong", "bg-emerald-400"]];

export default function AuthModal({ open, reason, onClose, onAuthed }) {
  const [tab, setTab] = useState("quick"), [mode, setMode] = useState("signup");
  const [busy, setBusy] = useState(null), [err, setErr] = useState("");
  const [nick, setNick] = useState(""), [email, setEmail] = useState(""), [pw, setPw] = useState(""), [agree, setAgree] = useState(false), [show, setShow] = useState(false);
  useEffect(() => { if (open) { setErr(""); setBusy(null); setPw(""); } }, [open]);
  const st = passwordStrength(pw);
  const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email), nickOk = /^[A-Za-z0-9_.-]{3,16}$/.test(nick);
  const canSubmit = mode === "signup" ? nickOk && emailOk && st >= 2 && agree : emailOk && pw.length > 0;

  const run = async (key, fn) => {
    setBusy(key); setErr("");
    try { const r = await fn(); onAuthed?.(r); onClose(); } catch (e) { setErr(e.message || "Something went wrong"); } finally { setBusy(null); }
  };
  const submit = e => { e.preventDefault(); if (!canSubmit || busy) return; run("email", () => mode === "signup" ? backend.signUpEmail({ nickname: nick, email, password: pw }) : backend.signInEmail({ email, password: pw })); };

  return (
    <Modal open={open} onClose={onClose} accent="#19f5a6" width={480} label="Sign in or register">
      <div className="p-6 sm:p-7">
        <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-neon-mint">PITCHPULL account</div>
        <h3 className="font-display text-3xl font-black uppercase italic leading-tight">{mode === "signup" && tab === "email" ? "Create your account" : "Sign in"}</h3>
        {reason && <p className="mt-1 text-sm text-amber-200">{reason}</p>}
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-300/25 bg-amber-300/[.07] px-3 py-2 text-sm text-amber-100"><Gift className="h-4 w-4 shrink-0 text-amber-300" />New accounts get <b className="text-amber-200">+{fmt(WELCOME_BONUS)} coins</b> welcome bonus.</div>

        <div className="mt-5 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1 text-sm font-semibold">
          {[["quick", "Quick sign-in"], ["email", "Email"]].map(([id, l]) => (
            <button key={id} onClick={() => { setTab(id); setErr(""); }} className={`relative rounded-lg py-2 ${tab === id ? "text-white" : "text-slate-400"}`}>
              {tab === id && <motion.span layoutId="authTab" className="absolute inset-0 rounded-lg bg-white/10" />}<span className="relative">{l}</span>
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {tab === "quick" ? (
            <motion.div key="q" initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="mt-5 space-y-2.5">
              {PROVIDERS.map(p => (
                <button key={p.id} disabled={!!busy} onClick={() => run(p.id, () => backend.signInWithProvider(p.id))}
                  className="relative flex h-12 w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl font-semibold transition hover:brightness-110 disabled:opacity-70" style={{ background: p.bg, color: p.fg }}>
                  {busy === p.id ? <><Loader2 className="h-5 w-5 animate-spin" />Signing in…</> : <><p.icon className="h-5 w-5" />{p.label}</>}
                  {busy === p.id && <motion.span className="absolute bottom-0 left-0 h-1 bg-black/30" initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1, ease: "linear" }} />}
                </button>
              ))}
              <p className="pt-1 text-center text-[11px] leading-relaxed text-slate-500">Demo sign-in: no data goes to Telegram, Discord or Google. A profile is created in this browser only.</p>
            </motion.div>
          ) : (
            <motion.form key="e" onSubmit={submit} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -10 }} className="mt-5 space-y-3">
              {mode === "signup" && (
                <label className="block"><span className="mb-1 block text-xs text-slate-400">Nickname</span>
                  <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-950 px-3 focus-within:border-neon-mint/60"><User className="h-4 w-4 text-slate-500" />
                    <input value={nick} onChange={e => setNick(e.target.value)} maxLength={16} placeholder="3–16 letters, digits, _ . -" className="h-11 flex-1 bg-transparent text-sm outline-none" autoComplete="nickname" />{nickOk && <Check className="h-4 w-4 text-neon-mint" />}</div>
                </label>
              )}
              <label className="block"><span className="mb-1 block text-xs text-slate-400">Email</span>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-950 px-3 focus-within:border-neon-mint/60"><Mail className="h-4 w-4 text-slate-500" />
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="h-11 flex-1 bg-transparent text-sm outline-none" autoComplete="email" /></div>
              </label>
              <label className="block"><span className="mb-1 block text-xs text-slate-400">PITCHPULL password</span>
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-950 px-3 focus-within:border-neon-mint/60"><Lock className="h-4 w-4 text-slate-500" />
                  <input type={show ? "text" : "password"} value={pw} onChange={e => setPw(e.target.value)} placeholder={mode === "signup" ? "At least 8 characters" : "Your password"} className="h-11 flex-1 bg-transparent text-sm outline-none" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
                  <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? "Hide password" : "Show password"} className="text-slate-500 hover:text-slate-300">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                {mode === "signup" && (
                  <div className="mt-2">
                    <div className="flex gap-1">{[0, 1, 2, 3].map(i => <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${pw && i < Math.max(1, st) ? STRENGTH[st][1] : "bg-white/10"}`} />)}</div>
                    <div className="mt-1 flex justify-between text-[11px] text-slate-500"><span>{pw ? STRENGTH[st][0] : "Use 8+ characters with upper and lower case, a digit and a symbol"}</span></div>
                  </div>
                )}
              </label>
              <p className="flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-neon-mint" />This is a password for PITCHPULL only. Never enter your PlayStation, Xbox, EA or Steam password here. It is stored as a SHA-256 hash in this browser.</p>
              {mode === "signup" && (
                <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-300">
                  <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#19f5a6]" />
                  <span>I agree to the platform rules: PITCHPULL is a fan simulator with demo currency only, no real money and no real game items.</span>
                </label>
              )}
              {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
              <button disabled={!canSubmit || !!busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-mint font-display text-lg font-bold uppercase tracking-wider text-black disabled:opacity-40">
                {busy === "email" ? <Loader2 className="h-5 w-5 animate-spin" /> : mode === "signup" ? `Create account · +${fmt(WELCOME_BONUS)}` : "Sign in"}
              </button>
              <p className="text-center text-sm text-slate-400">{mode === "signup" ? "Already have an account?" : "New here?"} <button type="button" onClick={() => { setMode(m => (m === "signup" ? "signin" : "signup")); setErr(""); }} className="font-semibold text-neon-mint hover:underline">{mode === "signup" ? "Sign in" : "Create one"}</button></p>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </Modal>
  );
}
