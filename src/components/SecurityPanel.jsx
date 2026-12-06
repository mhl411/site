import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BadgeCheck, KeyRound, Mail, Send, Loader2, Eye, EyeOff, ShieldCheck, CalendarDays } from "lucide-react";
import { backend, strengthLevel, maskContact, REMOTE } from "../auth.js";
import { getLang } from "../i18n.js";


// Account security: verified contact, registration date, password change, 2FA by confirmation code.
export function SecurityPanel({ user, update }) {
  const [open, setOpen] = useState(false), [cur, setCur] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  const lv = strengthLevel(pw), ok = (!user.passwordHash || cur) && lv && lv !== "weak" && pw === pw2;
  const save = async e => {
    e.preventDefault(); if (!ok || busy) return; setBusy(true); setMsg(null);
    try { await backend.changePassword(cur, pw); setMsg({ ok: true, text: "Password changed." }); setCur(""); setPw(""); setPw2(""); setOpen(false); }
    catch (err) { setMsg({ ok: false, text: err.message }); } finally { setBusy(false); }
  };
  const [eOpen, setEOpen] = useState(false), [eCur, setECur] = useState(""), [eNew, setENew] = useState(""), [eBusy, setEBusy] = useState(false), [eMsg, setEMsg] = useState(null);
  const eOk = (!user.passwordHash || eCur) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eNew.trim());
  const saveEmail = async e => {
    e.preventDefault(); if (!eOk || eBusy) return; setEBusy(true); setEMsg(null);
    try { const r = await backend.changeEmail(eCur, eNew); setEMsg({ ok: true, text: r?.pending ? "Check the new address: click the confirmation link we just sent there to finish." : "Email changed." }); setECur(""); setENew(""); setEOpen(false); }
    catch (err) { setEMsg({ ok: false, text: err.message }); } finally { setEBusy(false); }
  };
  const tg = user.contact === "telegram" && user.telegram;
  const inp = "h-10 w-full rounded-lg border border-white/10 bg-black/40 px-3 text-sm outline-none focus:border-neon-mint/60";
  return (
    <div className="space-y-3">
      <div className="grid gap-2 rounded-2xl border border-white/10 bg-white/[.03] p-4 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-slate-400">{tg ? <Send className="h-4 w-4" /> : <Mail className="h-4 w-4" />}{tg ? "Telegram" : user.email ? "Email" : "Signed in with"}</span>
          <span className="flex min-w-0 items-center gap-1.5 font-semibold"><span className="truncate">{tg || user.email ? maskContact(user) : user.provider}</span>
            {user.verified !== false && <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-neon-mint/15 px-2 py-0.5 text-[11px] font-bold text-neon-mint"><BadgeCheck className="h-3.5 w-3.5" />Verified</span>}</span>
        </div>
        <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-slate-400"><CalendarDays className="h-4 w-4" />Registered</span><span className="font-semibold">{new Date(user.createdAt).toLocaleDateString(getLang(), { day: "numeric", month: "long", year: "numeric" })}</span></div>
        {user.verifiedAt && <div className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-slate-400"><BadgeCheck className="h-4 w-4" />Verified on</span><span className="font-semibold">{new Date(user.verifiedAt).toLocaleDateString(getLang(), { day: "numeric", month: "long", year: "numeric" })}</span></div>}
      </div>

      {user.passwordHash !== undefined && (
        <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
          <button onClick={() => setOpen(v => !v)} aria-expanded={open} className="flex w-full items-center gap-3 text-left">
            <KeyRound className="h-5 w-5 text-slate-300" /><span className="flex-1 font-semibold">Change password</span><span className="text-xs text-slate-500">{open ? "Close" : "Open"}</span>
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.form onSubmit={save} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="space-y-2 pt-3">
                  {user.passwordHash && <input type={show ? "text" : "password"} value={cur} onChange={e => setCur(e.target.value)} placeholder="Current password" autoComplete="current-password" className={inp} />}
                  <div className="relative"><input type={show ? "text" : "password"} value={pw} onChange={e => setPw(e.target.value)} placeholder="New password" autoComplete="new-password" className={inp} />
                    <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? "Hide passwords" : "Show passwords"} className="absolute right-3 top-3 text-slate-500">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div>
                  <div className="flex gap-1">{[1, 2, 3].map(i => <div key={i} className={`h-1 flex-1 rounded-full ${lv && i <= { weak: 1, medium: 2, strong: 3 }[lv] ? { weak: "bg-rose-500", medium: "bg-amber-400", strong: "bg-emerald-400" }[lv] : "bg-white/10"}`} />)}</div>
                  <input type={show ? "text" : "password"} value={pw2} onChange={e => setPw2(e.target.value)} placeholder="Repeat new password" autoComplete="new-password" className={inp} />
                  <button disabled={!ok || busy} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-neon-mint text-sm font-bold text-black disabled:opacity-40">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save new password"}</button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
          {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-neon-mint" : "text-rose-300"}`}>{msg.text}</p>}
        </div>
      )}

      {user.passwordHash !== undefined && (
        <div className="rounded-2xl border border-white/10 bg-white/[.03] p-4">
          <button onClick={() => setEOpen(v => !v)} aria-expanded={eOpen} className="flex w-full items-center gap-3 text-left">
            <Mail className="h-5 w-5 text-slate-300" /><span className="flex-1 font-semibold">Change email</span><span className="text-xs text-slate-500">{eOpen ? "Close" : "Open"}</span>
          </button>
          <AnimatePresence initial={false}>
            {eOpen && (
              <motion.form onSubmit={saveEmail} initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="space-y-2 pt-3">
                  {user.passwordHash && <input type="password" value={eCur} onChange={e => setECur(e.target.value)} placeholder="Current password" autoComplete="current-password" className={inp} />}
                  <input type="email" value={eNew} onChange={e => setENew(e.target.value)} placeholder="New email" autoComplete="email" className={inp} />
                  <button disabled={!eOk || eBusy} className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-neon-mint text-sm font-bold text-black disabled:opacity-40">{eBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save new email"}</button>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
          {eMsg && <p className={`mt-2 text-sm ${eMsg.ok ? "text-neon-mint" : "text-rose-300"}`}>{eMsg.text}</p>}
        </div>
      )}

      {!REMOTE && (
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4">
          <ShieldCheck className={`h-6 w-6 ${user.twoFA ? "text-neon-mint" : "text-slate-500"}`} />
          <div className="flex-1"><div className="font-semibold">Two-step sign-in (2FA)</div><div className="text-xs text-slate-400">{user.twoFA ? `On: every sign-in asks for a 6-digit code sent to ${maskContact(user) || "your contact"}.` : "Off. Turn it on to ask for a code at every sign-in."}</div></div>
          <button role="switch" aria-checked={!!user.twoFA} aria-label="Two-step sign-in" disabled={!user.passwordHash} onClick={() => update({ twoFA: !user.twoFA })} className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-40 ${user.twoFA ? "bg-neon-mint" : "bg-white/15"}`}>
            <motion.span layout className={`absolute top-1 h-5 w-5 rounded-full bg-white ${user.twoFA ? "right-1" : "left-1"}`} />
          </button>
        </div>
      )}
      {!user.passwordHash && <p className="text-[11px] text-slate-500">Password and 2FA are for accounts registered with email or Telegram on the portal.</p>}
    </div>
  );
}
