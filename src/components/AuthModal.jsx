import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Gamepad2, Globe, Mail, Lock, User, Gift, Loader2, ShieldCheck, Check, Eye, EyeOff, AtSign, Ticket, ChevronDown, BadgeCheck, KeyRound, RotateCcw, Pencil, X, ClipboardPaste } from "lucide-react";
import Modal from "./Modal.jsx";
import { backend, strengthLevel, WELCOME_BONUS, NICK_RE, EMAIL_RE, contactKind, nicknameTaken, nicknameTakenRemote, REMOTE, onCodeSent, RESEND_S, oauthUrl } from "../auth.js";
import { fmt } from "../data.js";

// Sign in / register for Z1's own portal accounts, with a 6-digit confirmation code.
//
// Screens: signin, signup -> code (verify), forgot -> code (reset) -> newpw, signin with 2FA -> code (login).
// Codes are delivered by a visual simulation: a message slides in at the top of the screen for
// 5 seconds with a "Paste code" button (auth.js onCodeSent). A real backend would email the code or
// send it through the Telegram bot instead.
// `real: true` providers go through actual Supabase OAuth once REMOTE is on (no password of
// theirs ever reaches this site); the rest stay the local demo sign-in until they're wired up.
const PROVIDERS = [
  { id: "telegram", label: "Telegram", icon: Send, bg: "#229ED9", fg: "#fff" },
  { id: "discord", label: "Discord", icon: Gamepad2, bg: "#5865F2", fg: "#fff", real: true },
  { id: "google", label: "Google", icon: Globe, bg: "#f8fafc", fg: "#111827", real: true },
];
const LEVEL = { weak: ["Weak", "bg-rose-500", 1], medium: ["Medium", "bg-amber-400", 2], strong: ["Strong", "bg-emerald-400", 3] };

function Field({ icon: I, label, right, children, hint, error }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between text-xs text-slate-400"><span>{label}</span>{right}</span>
      <div className={`flex items-center gap-2 rounded-xl border bg-ink-950 px-3 transition-colors focus-within:border-neon-mint/60 ${error ? "border-rose-400/60" : "border-white/10"}`}>
        <I className="h-4 w-4 shrink-0 text-slate-500" />{children}
      </div>
      {(hint || error) && <span className={`mt-1 block text-[11px] ${error ? "text-rose-300" : "text-slate-500"}`}>{error || hint}</span>}
    </label>
  );
}
const inputCls = "h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-slate-600";

function PasswordInput({ value, onChange, placeholder, autoComplete, show, setShow }) {
  return (
    <>
      <input type={show ? "text" : "password"} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className={inputCls} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? "Hide password" : "Show password"} className="text-slate-500 hover:text-slate-300">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </>
  );
}
function Meter({ pw }) {
  const lv = strengthLevel(pw), [label, color, n] = lv ? LEVEL[lv] : ["", "", 0];
  return (
    <div className="mt-2">
      <div className="flex gap-1">{[1, 2, 3].map(i => <div key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= n ? color : "bg-white/10"}`} />)}</div>
      <div className="mt-1 text-[11px] text-slate-500">{lv ? <>Strength: <b className="text-slate-300">{label}</b></> : "Use 8+ characters with upper and lower case, a digit and a symbol"}</div>
    </div>
  );
}

// six separate cells: auto-advance, backspace goes back, paste fills all
function CodeInput({ value, onChange, disabled, error }) {
  const refs = useRef([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");
  useEffect(() => { refs.current[Math.min(value.length, 5)]?.focus(); }, []);
  const set = (i, d) => { const a = [...digits]; a[i] = d; onChange(a.join("").replace(/\s/g, "")); };
  const paste = (i, text) => { const t = (text || "").replace(/\D/g, "").slice(0, 6 - i); if (!t) return; const a = [...digits]; [...t].forEach((c, k) => (a[i + k] = c)); onChange(a.join("")); refs.current[Math.min(5, i + t.length)]?.focus(); };
  return (
    <div className="flex justify-center gap-2" role="group" aria-label="Confirmation code">
      {digits.map((d, i) => (
        <motion.input key={i} ref={el => (refs.current[i] = el)} value={d} disabled={disabled} inputMode="numeric" autoComplete={i === 0 ? "one-time-code" : "off"} maxLength={1} aria-label={`Digit ${i + 1}`}
          animate={error ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }} transition={{ duration: .35 }}
          onChange={e => { const c = e.target.value.replace(/\D/g, ""); if (c.length > 1) return paste(i, c); set(i, c); if (c && i < 5) refs.current[i + 1]?.focus(); }}
          onKeyDown={e => { if (e.key === "Backspace" && !d && i > 0) { refs.current[i - 1]?.focus(); set(i - 1, ""); e.preventDefault(); } if (e.key === "ArrowLeft" && i > 0) refs.current[i - 1]?.focus(); if (e.key === "ArrowRight" && i < 5) refs.current[i + 1]?.focus(); }}
          onPaste={e => { e.preventDefault(); paste(i, e.clipboardData.getData("text")); }}
          onFocus={e => e.target.select()}
          className={`h-14 w-11 rounded-xl border bg-ink-950 text-center font-display text-2xl font-bold text-white outline-none transition-colors focus:border-neon-mint sm:w-12 ${error ? "border-rose-400/70" : d ? "border-neon-mint/50" : "border-white/10"}`} />
      ))}
    </div>
  );
}

// the simulated incoming message (email or Telegram bot) at the top of the screen
function IncomingCode({ msg, onPaste, onClose }) {
  useEffect(() => { if (!msg) return; const t = setTimeout(onClose, 5000); return () => clearTimeout(t); }, [msg]);
  const tg = msg?.channel === "telegram", pretty = msg ? `${msg.code.slice(0, 3)}-${msg.code.slice(3)}` : "";
  return createPortal(
    <AnimatePresence>
      {msg && (
        <motion.div key={msg.code + msg.at} role="status" aria-live="polite" initial={{ y: -90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -90, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="fixed inset-x-0 top-3 z-[200] mx-auto w-[min(26rem,calc(100vw-1.5rem))]">
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0f1520]/95 shadow-[0_20px_60px_-20px_rgba(0,0,0,.9)] backdrop-blur">
            <div className="flex items-start gap-3 p-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full" style={{ background: tg ? "#229ED9" : "#19f5a6" }}>{tg ? <Send className="h-5 w-5 text-white" /> : <Mail className="h-5 w-5 text-black" />}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400"><b className="text-slate-200">{tg ? "Z1 Bot · @Z1Bot" : "Z1 · no-reply"}</b><span>now · demo</span></div>
                <div className="mt-0.5 text-sm text-slate-200">Your portal {msg.purpose === "reset" ? "password reset" : msg.purpose === "login" ? "sign-in" : "verification"} code: <b className="num font-display text-lg tracking-wider text-white">{pretty}</b></div>
                <div className="mt-0.5 truncate text-[11px] text-slate-500">to {msg.to} · simulated, nothing was sent</div>
              </div>
              <button onClick={onClose} aria-label="Dismiss" className="text-slate-500 hover:text-white"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3.5 py-2">
              <span className="text-[11px] text-slate-500">Never share this code with anyone.</span>
              <button onClick={() => { onPaste(msg.code); onClose(); }} className="flex items-center gap-1.5 rounded-lg bg-neon-mint px-3 py-1.5 text-xs font-bold text-black"><ClipboardPaste className="h-3.5 w-3.5" />Paste code</button>
            </div>
            <motion.div className="h-0.5 origin-left bg-neon-mint" initial={{ scaleX: 1 }} animate={{ scaleX: 0 }} transition={{ duration: 5, ease: "linear" }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

// A referral link (?ref=CODE) fills the friend's code on sign-up.
const urlRef = () => { try { return (new URLSearchParams(location.search).get("ref") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12); } catch { return ""; } };

export default function AuthModal({ open, reason, onClose, onAuthed, mode }) {
  const [screen, setScreen] = useState("signup"); // signin | signup | code | forgot | newpw | done
  const [busy, setBusy] = useState(null), [err, setErr] = useState("");
  // sign-up
  const [nick, setNick] = useState(""), [contact, setContact] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [show, setShow] = useState(false);
  const [refOpen, setRefOpen] = useState(() => !!urlRef()), [ref, setRef] = useState(urlRef), [agree, setAgree] = useState(false);
  // sign-in / reset
  const [ident, setIdent] = useState(""), [lpw, setLpw] = useState(""), [remember, setRemember] = useState(true);
  // code step
  const [ch, setCh] = useState(null), [code, setCode] = useState(""), [codeErr, setCodeErr] = useState(""), [left, setLeft] = useState(0);
  const [editing, setEditing] = useState(false), [newContact, setNewContact] = useState("");
  const [resetToken, setResetToken] = useState(null), [done, setDone] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (open) {
      setErr(""); setBusy(null); setPw(""); setPw2(""); setLpw(""); setCode(""); setCodeErr(""); setDone(null);
      if (mode === "newpw") { setResetToken("remote"); setScreen("newpw"); }
      else setScreen(s => (mode === "signin" || s === "signin" ? "signin" : "signup"));
    } else setMsg(null);
  }, [open, mode]);
  useEffect(() => onCodeSent(m => { setMsg({ ...m, at: Date.now() }); }), []);
  useEffect(() => { if (screen !== "code") return; const t = setInterval(() => setLeft(Math.max(0, Math.ceil(((ch?.sentAt || 0) + RESEND_S * 1000 - Date.now()) / 1000))), 250); return () => clearInterval(t); }, [screen, ch?.sentAt]);

  const [takenRemote, setTakenRemote] = useState(false);
  const nickOk = NICK_RE.test(nick), kind = REMOTE ? (EMAIL_RE.test(contact.trim()) ? "email" : null) : contactKind(contact);
  const taken = nickOk && (REMOTE ? takenRemote : nicknameTaken(nick));
  useEffect(() => {
    if (!REMOTE || !nickOk) { setTakenRemote(false); return; }
    let alive = true; const t = setTimeout(() => { nicknameTakenRemote(nick).then(r => alive && setTakenRemote(r)); }, 350);
    return () => { alive = false; clearTimeout(t); };
  }, [nick, nickOk]);
  const lvl = strengthLevel(pw), match = pw2.length > 0 && pw === pw2;
  const signupOk = nickOk && !taken && kind && lvl && lvl !== "weak" && match && agree;

  const toCode = (r, purpose) => { setCh({ ...r, purpose, sentAt: Date.now() }); setCode(""); setCodeErr(""); setEditing(false); setScreen("code"); };
  const act = async (key, fn) => { setBusy(key); setErr(""); try { await fn(); } catch (e) { setErr(e.message || "Something went wrong"); } finally { setBusy(null); } };
  const finish = (r, label) => { setDone({ label, user: r.user }); setScreen("done"); setTimeout(() => { onAuthed?.(r); onClose(); }, 1300); };

  const signUp = e => { e.preventDefault(); if (!signupOk || busy) return; act("signup", async () => toCode(await backend.startSignUp({ nickname: nick, contact, password: pw, referral: refOpen ? ref : "" }), "verify")); };
  const signIn = e => { e.preventDefault(); if (!ident || !lpw || busy) return; act("signin", async () => { const r = await backend.signIn({ ident, password: lpw, remember }); if (r.needCode) toCode(r, r.purpose); else { onAuthed?.(r); onClose(); } }); };
  const forgot = e => { e.preventDefault(); if (!ident || busy) return; act("forgot", async () => toCode(await backend.startReset(ident), "reset")); };
  const submitCode = async c => {
    if (c.length !== 6 || busy) return;
    setBusy("code"); setCodeErr("");
    try {
      const r = await backend.verifyCode(ch.challengeId, c, { remember, purpose: ch.purpose, nickname: ch.pendingNick });
      if (r.resetToken) { setResetToken(r.resetToken); setPw(""); setPw2(""); setScreen("newpw"); }
      else finish(r, r.isNew ? "Account verified" : "Signed in");
    } catch (e2) { setCodeErr(e2.message); setCode(""); } finally { setBusy(null); }
  };
  useEffect(() => { if (screen === "code" && code.length === 6) submitCode(code); }, [code]);
  const resend = () => act("resend", async () => { const r = await backend.resendCode(ch.challengeId, ch.purpose); setCh({ ...r, purpose: ch.purpose, sentAt: Date.now(), userId: ch.userId, pendingNick: ch.pendingNick }); setCode(""); setCodeErr(""); });
  const saveContact = () => act("contact", async () => { const r = await backend.changeContact(ch.userId, newContact); setCh({ ...r, purpose: "verify", sentAt: Date.now(), userId: ch.userId }); setContact(newContact); setEditing(false); setCode(""); });
  const setNew = e => { e.preventDefault(); if (!lvl || lvl === "weak" || !match || busy) return; act("newpw", async () => finish(await backend.finishReset(resetToken, pw), "Password changed")); };

  // A back arrow shows only where the modal has an earlier step of its own to return to
  // (not for the two top-level tabs, or for a screen a link from email dropped you straight into).
  const backTo = { forgot: "signin", code: ch?.purpose === "verify" ? "signup" : ch?.purpose === "reset" ? "forgot" : "signin" }[screen];
  const goBack = backTo ? () => { setScreen(backTo); setErr(""); setCodeErr(""); } : undefined;

  const tab = screen === "signin" || screen === "forgot" ? "signin" : "signup";
  const title = { signin: "Sign in", signup: "Create your account", code: ch?.purpose === "reset" ? "Reset password" : ch?.purpose === "login" ? "Two-step sign-in" : "Confirm your account", forgot: "Forgot password", newpw: "New password", done: done?.label || "" }[screen];
  const slide = { initial: { opacity: 0, x: 14 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -14 }, transition: { duration: .22 } };

  return (
    <>
      <IncomingCode msg={open ? msg : null} onPaste={c => { if (screen === "code") setCode(c); }} onClose={() => setMsg(null)} />
      <Modal open={open} onClose={onClose} onBack={goBack} accent="#19f5a6" width={480} label="Sign in or register">
        <div className="p-6 sm:p-7">
          <div className={backTo ? "pl-9" : ""}>
            <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-neon-mint">Z1 portal account</div>
            <h3 className="font-display text-3xl font-black uppercase italic leading-tight">{title}</h3>
          </div>
          {reason && (screen === "signin" || screen === "signup") && <p className="mt-1 text-sm text-amber-200">{reason}</p>}

          {(screen === "signin" || screen === "signup") && (
            <div className="mt-4 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1 text-sm font-semibold">
              {[["signin", "Sign in"], ["signup", "Register"]].map(([id, l]) => (
                <button key={id} type="button" onClick={() => { setScreen(id); setErr(""); }} className={`relative rounded-lg py-2 ${tab === id ? "text-white" : "text-slate-400"}`}>
                  {tab === id && <motion.span layoutId="authTab" className="absolute inset-0 rounded-lg bg-white/10" />}<span className="relative">{l}</span>
                </button>
              ))}
            </div>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {screen === "signup" && (
              <motion.form key="signup" {...slide} onSubmit={signUp} className="mt-4 space-y-3">
                <Field icon={User} label="Portal nickname" right={<span className="flex items-center gap-1 rounded-md bg-amber-300/10 px-1.5 py-0.5 text-[10px] font-bold text-amber-200"><Gift className="h-3 w-3" />+{fmt(WELCOME_BONUS)} coins for a new account</span>}
                  error={nick && !nickOk ? "3–16 letters, digits, _ . -" : taken ? "This nickname is taken" : ""} hint={nickOk && !taken ? "Nickname is free" : ""}>
                  <input value={nick} onChange={e => setNick(e.target.value)} maxLength={16} placeholder="e.g. RabonaKing" className={inputCls} autoComplete="off" spellCheck={false} />
                  {nickOk && (taken ? <X className="h-4 w-4 text-rose-400" /> : <Check className="h-4 w-4 text-neon-mint" />)}
                </Field>
                <Field icon={kind === "telegram" ? AtSign : Mail} label={REMOTE ? "Email" : "Email or Telegram"} hint={REMOTE ? "A real confirmation code is emailed to you" : kind === "telegram" ? "The code comes from @Z1Bot (simulated)" : kind === "email" ? "The code comes by email (simulated)" : "you@example.com or @username"} error={contact && !kind && contact.length > 3 ? (REMOTE ? "Enter a valid email address" : "Enter an email or a Telegram @username") : ""}>
                  <input value={contact} onChange={e => setContact(e.target.value)} placeholder={REMOTE ? "you@example.com" : "you@example.com or @username"} className={inputCls} autoComplete="off" spellCheck={false} />
                </Field>
                <Field icon={Lock} label="Password (for Z1 only)">
                  <PasswordInput value={pw} onChange={setPw} placeholder="At least 8 characters" autoComplete="new-password" show={show} setShow={setShow} />
                </Field>
                <Meter pw={pw} />
                <Field icon={Lock} label="Repeat password" error={pw2 && !match ? "Passwords don't match" : ""}>
                  <PasswordInput value={pw2} onChange={setPw2} placeholder="Repeat the password" autoComplete="new-password" show={show} setShow={setShow} />
                  {match && <Check className="h-4 w-4 text-neon-mint" />}
                </Field>
                <div>
                  <button type="button" onClick={() => setRefOpen(v => !v)} aria-expanded={refOpen} className="flex items-center gap-1.5 text-[13px] font-semibold text-slate-300 hover:text-white"><Ticket className="h-4 w-4 text-amber-300" />I have a friend's code<ChevronDown className={`h-4 w-4 transition-transform ${refOpen ? "rotate-180" : ""}`} /></button>
                  <AnimatePresence initial={false}>
                    {refOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="pt-2"><Field icon={Ticket} label="Friend's code"><input value={ref} onChange={e => setRef(e.target.value.toUpperCase())} maxLength={12} placeholder="e.g. RABONA7QX" className={inputCls} autoComplete="off" spellCheck={false} /></Field></div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
                <label className="flex cursor-pointer items-start gap-2 text-[13px] text-slate-300">
                  <input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#19f5a6]" />
                  <span>I agree to the rules: Z1 uses demo currency only. This account is not linked to any game publisher's account.</span>
                </label>
                {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
                <button disabled={!signupOk || !!busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-mint font-display text-lg font-bold uppercase tracking-wider text-black disabled:opacity-40">
                  {busy === "signup" ? <Loader2 className="h-5 w-5 animate-spin" /> : "Create account & get code"}
                </button>
              </motion.form>
            )}

            {screen === "signin" && (
              <motion.form key="signin" {...slide} onSubmit={signIn} className="mt-4 space-y-3">
                <Field icon={User} label={REMOTE ? "Email" : "Nickname, email or @Telegram"}>
                  <input value={ident} onChange={e => setIdent(e.target.value)} placeholder={REMOTE ? "you@example.com" : "RabonaKing or you@example.com"} className={inputCls} autoComplete="off" spellCheck={false} />
                </Field>
                <Field icon={Lock} label="Password" right={<button type="button" onClick={() => { setScreen("forgot"); setErr(""); }} className="font-semibold text-neon-mint hover:underline">Forgot password?</button>}>
                  <PasswordInput value={lpw} onChange={setLpw} placeholder="Your Z1 password" autoComplete="current-password" show={show} setShow={setShow} />
                </Field>
                <label className="flex cursor-pointer items-center gap-2 text-[13px] text-slate-300"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} className="h-4 w-4 accent-[#19f5a6]" />Remember me on this device</label>
                {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
                <button disabled={!ident || !lpw || !!busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-mint font-display text-lg font-bold uppercase tracking-wider text-black disabled:opacity-40">
                  {busy === "signin" ? <Loader2 className="h-5 w-5 animate-spin" /> : "Sign in"}
                </button>
              </motion.form>
            )}

            {screen === "forgot" && (
              <motion.form key="forgot" {...slide} onSubmit={forgot} className="mt-4 space-y-3">
                <p className="text-sm text-slate-400">Enter your nickname, email or Telegram. We'll send a 6-digit code to the contact on your account.</p>
                <Field icon={User} label={REMOTE ? "Email" : "Nickname, email or @Telegram"}><input value={ident} onChange={e => setIdent(e.target.value)} placeholder={REMOTE ? "you@example.com" : ""} className={inputCls} autoComplete="off" spellCheck={false} /></Field>
                {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
                <button disabled={!ident || !!busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-mint font-display text-lg font-bold uppercase tracking-wider text-black disabled:opacity-40">{busy === "forgot" ? <Loader2 className="h-5 w-5 animate-spin" /> : "Send code"}</button>
              </motion.form>
            )}

            {screen === "code" && ch && (
              <motion.div key="code" {...slide} className="mt-4 space-y-4">
                {REMOTE ? (
                  <>
                    <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neon-mint/15"><Mail className="h-4 w-4 text-neon-mint" /></span>
                      <p className="text-sm text-slate-300">We emailed a confirmation link to <b className="text-white">{ch.to}</b>. Open it on this device — this screen updates on its own once you do.</p>
                    </div>
                    <div className="flex items-center justify-center gap-2 py-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />Waiting for confirmation…</div>
                    <div className="flex items-center justify-center gap-2 text-sm">
                      {left > 0 ? <span className="text-slate-500">Resend in <b className="num text-slate-300">{left}</b> s</span>
                        : <button onClick={resend} disabled={!!busy} className="flex items-center gap-1.5 font-semibold text-neon-mint hover:underline"><RotateCcw className="h-4 w-4" />Resend email</button>}
                    </div>
                    {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
                    <p className="text-center text-[11px] text-slate-500">Check your inbox (and spam folder).</p>
                  </>
                ) : (
                  <>
                    <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[.03] p-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-neon-mint/15"><KeyRound className="h-4 w-4 text-neon-mint" /></span>
                      <p className="text-sm text-slate-300">We sent a 6-digit code to <b className="text-white">{ch.to}</b>{ch.channel === "telegram" ? " via @Z1Bot" : ""}. It's valid for 10 minutes.</p>
                    </div>
                    <CodeInput value={code} onChange={setCode} disabled={busy === "code"} error={!!codeErr} />
                    <div className="h-5 text-center text-sm">{busy === "code" ? <span className="inline-flex items-center gap-1.5 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />Checking…</span> : codeErr ? <span className="text-rose-300">{codeErr}</span> : null}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      {left > 0 ? <span className="text-slate-500">Resend code in <b className="num text-slate-300">{left}</b> s</span>
                        : <button onClick={resend} disabled={!!busy} className="flex items-center gap-1.5 font-semibold text-neon-mint hover:underline"><RotateCcw className="h-4 w-4" />Resend code</button>}
                      {ch.purpose === "verify" &&
                        <button onClick={() => { setEditing(v => !v); setNewContact(contact); setErr(""); }} className="flex items-center gap-1.5 text-slate-400 hover:text-white"><Pencil className="h-4 w-4" />Change email/Telegram</button>}
                    </div>
                    <AnimatePresence initial={false}>
                      {editing && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="flex items-end gap-2 pt-1">
                            <div className="flex-1"><Field icon={contactKind(newContact) === "telegram" ? AtSign : Mail} label="New email or Telegram"><input value={newContact} onChange={e => setNewContact(e.target.value)} className={inputCls} autoComplete="off" spellCheck={false} /></Field></div>
                            <button onClick={saveContact} disabled={!contactKind(newContact) || !!busy} className="h-[46px] rounded-xl bg-white px-4 text-sm font-bold text-black disabled:opacity-40">{busy === "contact" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send"}</button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
                    <p className="text-center text-[11px] text-slate-500">Demo: the code arrives as a simulated message at the top of the screen.</p>
                  </>
                )}
              </motion.div>
            )}

            {screen === "newpw" && (
              <motion.form key="newpw" {...slide} onSubmit={setNew} className="mt-4 space-y-3">
                <Field icon={Lock} label="New password"><PasswordInput value={pw} onChange={setPw} placeholder="At least 8 characters" autoComplete="new-password" show={show} setShow={setShow} /></Field>
                <Meter pw={pw} />
                <Field icon={Lock} label="Repeat new password" error={pw2 && !match ? "Passwords don't match" : ""}><PasswordInput value={pw2} onChange={setPw2} placeholder="Repeat" autoComplete="new-password" show={show} setShow={setShow} /></Field>
                {err && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-sm text-rose-300">{err}</p>}
                <button disabled={!lvl || lvl === "weak" || !match || !!busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neon-mint font-display text-lg font-bold uppercase tracking-wider text-black disabled:opacity-40">{busy === "newpw" ? <Loader2 className="h-5 w-5 animate-spin" /> : "Save and sign in"}</button>
              </motion.form>
            )}

            {screen === "done" && done && (
              <motion.div key="done" initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} className="mt-6 flex flex-col items-center gap-3 py-4 text-center">
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 14 }} className="grid h-16 w-16 place-items-center rounded-full bg-neon-mint shadow-[0_0_40px_rgba(25,245,166,.6)]"><BadgeCheck className="h-9 w-9 text-black" /></motion.span>
                <div className="font-display text-2xl font-black uppercase">{done.user?.nickname}</div>
                <span className="flex items-center gap-1 rounded-full bg-neon-mint/15 px-3 py-1 text-sm font-bold text-neon-mint"><Check className="h-4 w-4" />Verified</span>
                {done.label === "Account verified" && <span className="flex items-center gap-1.5 text-sm text-amber-200"><Gift className="h-4 w-4" />+{fmt(WELCOME_BONUS)} welcome coins</span>}
              </motion.div>
            )}
          </AnimatePresence>

          {(screen === "signin" || screen === "signup") && (
            <div className="mt-5">
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-[.2em] text-slate-500"><span className="h-px flex-1 bg-white/10" />or continue with<span className="h-px flex-1 bg-white/10" /></div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {PROVIDERS.map(p => {
                  const soon = REMOTE && !p.real;
                  return (
                    <button key={p.id} type="button" disabled={!!busy || soon} title={soon ? "Coming soon" : undefined}
                      onClick={() => {
                        if (REMOTE && p.real) return location.assign(oauthUrl(p.id));
                        act(p.id, async () => { const r = await backend.signInWithProvider(p.id); onAuthed?.(r); onClose(); });
                      }}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-xl text-[13px] font-semibold transition hover:brightness-110 disabled:opacity-60" style={{ background: p.bg, color: p.fg }}>
                      {busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <p.icon className="h-4 w-4" />}{p.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0 text-neon-mint" />Z1 accounts are separate from PlayStation, Xbox or Steam. Never enter those passwords here. {REMOTE ? "Google and Discord sign you in for real — your password stays with them, Z1 never sees it." : "Demo: accounts live in this browser only (passwords are stored hashed)."}</p>
            </div>
          )}
        </div>
      </Modal>
    </>
  );
}
