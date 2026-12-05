import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BadgeCheck, KeyRound, Mail, Send, Loader2, Eye, EyeOff, LayoutDashboard, ListOrdered, Users, Settings, Copy, Check, RotateCcw, ShieldCheck, Trophy, Gamepad2, Percent, Coins, CalendarDays, UserPlus, LogOut } from "lucide-react";
import Avatar, { AVATARS } from "./Avatars.jsx";
import LinkAccounts, { LINKS } from "./LinkAccounts.jsx";
import { tierOf, TIERS, backend, strengthLevel, maskContact } from "../auth.js";
import { isDone } from "../orders.js";
import { fmt } from "../data.js";
import { getLang } from "../i18n.js";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "My orders", icon: ListOrdered },
  { id: "referrals", label: "Referrals", icon: Users },
  { id: "settings", label: "Settings & security", icon: Settings },
];

function Stat({ icon: I, label, value, tint = "text-white" }) {
  return <div className="rounded-xl border border-white/[.07] bg-black/30 p-4"><div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[.18em] text-slate-400"><I className="h-3.5 w-3.5" />{label}</div><div className={`mt-1 font-display text-3xl font-bold ${tint}`}>{value}</div></div>;
}

// Account security: verified contact, registration date, password change, 2FA by confirmation code.
function SecurityPanel({ user, update }) {
  const [open, setOpen] = useState(false), [cur, setCur] = useState(""), [pw, setPw] = useState(""), [pw2, setPw2] = useState(""), [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  const lv = strengthLevel(pw), ok = (!user.passwordHash || cur) && lv && lv !== "weak" && pw === pw2;
  const save = async e => {
    e.preventDefault(); if (!ok || busy) return; setBusy(true); setMsg(null);
    try { await backend.changePassword(cur, pw); setMsg({ ok: true, text: "Password changed." }); setCur(""); setPw(""); setPw2(""); setOpen(false); }
    catch (err) { setMsg({ ok: false, text: err.message }); } finally { setBusy(false); }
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

      <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[.03] p-4">
        <ShieldCheck className={`h-6 w-6 ${user.twoFA ? "text-neon-mint" : "text-slate-500"}`} />
        <div className="flex-1"><div className="font-semibold">Two-step sign-in (2FA)</div><div className="text-xs text-slate-400">{user.twoFA ? `On: every sign-in asks for a 6-digit code sent to ${maskContact(user) || "your contact"}.` : "Off. Turn it on to ask for a code at every sign-in."}</div></div>
        <button role="switch" aria-checked={!!user.twoFA} aria-label="Two-step sign-in" disabled={!user.passwordHash} onClick={() => update({ twoFA: !user.twoFA })} className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-40 ${user.twoFA ? "bg-neon-mint" : "bg-white/15"}`}>
          <motion.span layout className={`absolute top-1 h-5 w-5 rounded-full bg-white ${user.twoFA ? "right-1" : "left-1"}`} />
        </button>
      </div>
      {!user.passwordHash && <p className="text-[11px] text-slate-500">Password and 2FA are for accounts registered with email or Telegram on the portal.</p>}
    </div>
  );
}

export default function Dashboard({ user, update, tab, setTab, orders, stats, volume, now, cupVip, onRepeat, onReferralDemo, onSignOut }) {
  const t = tierOf(volume, user.vipTier), personal = Math.max(t.discount, cupVip ? 15 : 0);
  const main = LINKS.find(l => l.platform === user.gaming.primary);
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?ref=${user.referral.code}`;
  const copy = async () => { try { await navigator.clipboard.writeText(link); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1600); };

  return (
    <div className="space-y-6">
      {/* header card */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full" style={{ background: `radial-gradient(circle, ${t.color}33, transparent 65%)` }} />
        <div className="relative flex flex-wrap items-center gap-5">
          <Avatar i={user.avatar} className="h-20 w-20" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-slate-400">Player card</div>
            <h1 className="truncate font-display text-4xl font-black uppercase italic leading-none">{user.nickname}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-md px-2 py-1 font-bold uppercase tracking-wider text-black" style={{ background: t.color }}>{t.name}</span>
              {cupVip && <span className="rounded-md bg-amber-300/15 px-2 py-1 font-bold uppercase tracking-wider text-amber-200">Cup VIP</span>}
              {main && <span className="flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-slate-200"><main.icon className="h-3.5 w-3.5" />{user.gaming[main.key]}</span>}
              <span className="text-slate-500">Member since {new Date(user.createdAt).toLocaleDateString(getLang())}</span>
            </div>
          </div>
          <div className="w-full max-w-xs">
            <div className="flex justify-between text-xs text-slate-400"><span>{t.name}</span><span>{t.next ? t.next.name : "Max"}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full" initial={{ width: 0 }} animate={{ width: `${Math.max(3, t.progress * 100)}%` }} style={{ background: t.color }} /></div>
            <div className="mt-1 text-[11px] text-slate-500">{t.next ? `${fmt(t.toNext)} more coins in completed orders to level up` : "Top tier reached"}</div>
          </div>
        </div>
        {/* tabs */}
        <div className="relative mt-6 flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-black/30 p-1">
          {TABS.map(x => (
            <button key={x.id} onClick={() => setTab(x.id)} className={`relative flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold ${tab === x.id ? "text-white" : "text-slate-400 hover:text-slate-200"}`}>
              {tab === x.id && <motion.span layoutId="dashTab" className="absolute inset-0 rounded-lg bg-white/10" />}<x.icon className="relative h-4 w-4" /><span className="relative">{x.label}</span>
            </button>
          ))}
        </div>
      </section>

      <AnimatePresence mode="wait">
        <motion.section key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .2 }}
          className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 sm:p-7">
          {tab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                <Stat icon={Percent} label="Personal discount" value={`${personal}%`} tint="text-neon-mint" />
                <Stat icon={Gamepad2} label="Arcade rounds" value={fmt(stats.rounds || 0)} />
                <Stat icon={Trophy} label="Arcade wins" value={fmt(stats.wins || 0)} tint="text-amber-200" />
                <Stat icon={Coins} label="Coins ordered" value={fmt(volume)} />
                <Stat icon={Trophy} label="Draft titles" value={fmt(stats.draftTrophies || 0)} tint="text-amber-200" />
              </div>
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-slate-400">VIP levels</div>
                <div className="grid gap-3 sm:grid-cols-3">
                  {TIERS.map(x => (
                    <div key={x.id} className={`rounded-xl border p-4 ${x.id === t.id ? "border-white/30 bg-white/[.06]" : "border-white/[.07]"}`}>
                      <div className="font-display text-xl font-bold uppercase" style={{ color: x.color }}>{x.name}</div>
                      <div className="text-sm text-slate-300">{x.discount}% off every order</div>
                      <div className="text-xs text-slate-500">from {fmt(x.from)} coins ordered</div>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-slate-500">Your discount is the higher of your VIP level and any Weekly Arcade Cup VIP status (15%). It is applied automatically in the Coin Shop.</p>
              </div>
            </div>
          )}

          {tab === "orders" && (
            orders.length ? (
              <div className="-mx-2 overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-left text-[11px] uppercase tracking-[.16em] text-slate-500">{["Order", "Date", "Platform", "Coins", "Status", ""].map(h => <th key={h} className="px-2 pb-2 font-semibold">{h}</th>)}</tr></thead>
                  <tbody>
                    {orders.slice(0, 3).map(o => {
                      const done = o.status !== "cancelled" && (o.credited || isDone(o, now));
                      return (
                        <tr key={o.id} className="border-t border-white/[.06]">
                          <td className="px-2 py-3 font-mono text-xs">{o.id}</td>
                          <td className="px-2 py-3 text-slate-400">{new Date(o.created).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</td>
                          <td className="px-2 py-3">{o.platform}</td>
                          <td className="px-2 py-3 font-semibold text-amber-200">{fmt(o.total)}</td>
                          <td className="px-2 py-3"><span className={`rounded-md px-2 py-1 text-xs font-bold ${o.status === "cancelled" ? "bg-rose-400/15 text-rose-300" : done ? "bg-emerald-400/15 text-emerald-300" : "bg-amber-300/15 text-amber-200"}`}>{o.status === "cancelled" ? "Cancelled" : done ? "Completed" : o.status === "pending" ? "Pending" : "Processing"}</span></td>
                          <td className="px-2 py-3 text-right"><button onClick={() => onRepeat(o)} className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/10"><RotateCcw className="h-3.5 w-3.5" />Repeat in 1 click</button></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-sm text-slate-400">No orders yet. Create one in the Coin Shop and it will show up here.</p>
          )}

          {tab === "referrals" && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div>
                <div className="text-sm text-slate-300">Share your link. When a friend signs up with it, you get <b className="text-neon-mint">+10% of every order they create</b> as bonus coins.</div>
                <div className="mt-4 flex gap-2">
                  <input readOnly value={link} className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-ink-950 px-3 font-mono text-xs text-slate-300" aria-label="Referral link" onFocus={e => e.target.select()} />
                  <button onClick={copy} className="flex items-center gap-1.5 rounded-xl bg-neon-mint px-4 text-sm font-bold text-black">{copied ? <><Check className="h-4 w-4" />Copied</> : <><Copy className="h-4 w-4" />Copy</>}</button>
                </div>
                <div className="mt-2 text-xs text-slate-500">Your code: <b className="font-mono text-slate-300">{user.referral.code}</b></div>
                <ol className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
                  {["Send your link", "Friend signs up", "You get 10% of each order"].map((x, i) => <li key={x} className="rounded-xl border border-white/[.07] bg-black/30 p-3"><div className="font-display text-2xl font-black text-neon-mint">0{i + 1}</div>{x}</li>)}
                </ol>
              </div>
              <div className="space-y-3">
                <Stat icon={UserPlus} label="Friends invited" value={fmt(user.referral.invited)} />
                <Stat icon={Coins} label="Bonus earned" value={fmt(user.referral.earned)} tint="text-amber-200" />
                <button onClick={onReferralDemo} className="w-full rounded-xl border border-dashed border-white/15 py-2.5 text-xs font-semibold text-slate-400 hover:bg-white/5">Simulate a friend's 1M order (demo)</button>
                <p className="text-[11px] text-slate-500">Z1-FUT has no server yet, so real invites can't be counted. The demo button shows how a referral bonus is credited.</p>
              </div>
            </div>
          )}

          {tab === "settings" && (
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="space-y-6">
                <div>
                  <div className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-slate-400">Avatar</div>
                  <div className="grid grid-cols-4 gap-3">
                    {AVATARS.map((a, i) => (
                      <button key={a.name} onClick={() => update({ avatar: i })} className={`group flex flex-col items-center gap-1 rounded-xl p-2 ${user.avatar === i ? "bg-neon-mint/10 ring-2 ring-neon-mint" : "hover:bg-white/5"}`} aria-pressed={user.avatar === i}>
                        <Avatar i={i} className="h-14 w-14" /><span className="text-[11px] text-slate-400">{a.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-slate-400">Account security</div>
                  <SecurityPanel user={user} update={update} />
                  <button onClick={onSignOut} className="mt-4 flex items-center gap-2 rounded-xl border border-rose-400/30 px-4 py-2 text-sm font-semibold text-rose-300 hover:bg-rose-500/10"><LogOut className="h-4 w-4" />Sign out</button>
                </div>
              </div>
              <div>
                <div className="mb-3 text-xs font-semibold uppercase tracking-[.2em] text-slate-400">Linked gaming platforms</div>
                <LinkAccounts user={user} update={update} />
              </div>
            </div>
          )}
        </motion.section>
      </AnimatePresence>
    </div>
  );
}
