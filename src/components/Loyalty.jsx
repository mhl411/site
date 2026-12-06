import { useState } from "react";
import { motion } from "framer-motion";
import { Crown, Percent, Coins, Zap, Headset, ChevronRight, Check, Copy, Send, MessageSquare, Share2, UserPlus, Wallet, Gift, ArrowDownLeft, ArrowUpRight, Lock, Sparkles } from "lucide-react";
import { TIERS, tierOf } from "../auth.js";
import { fmt, fmtShort } from "../data.js";
import { getLang } from "../i18n.js";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";

// Loyalty: VIP ranks by completed order volume, bonus (cashback) wallet and the referral
// programme. All amounts are Z1-FUT demo coins.
export const BONUS_SPEND_MAX = 0.3; // bonus coins can pay up to 30% of an order's coins
export const REF_PCT = 10;           // inviter gets 10% of a friend's credited order coins

const perkList = t => [
  t.discount ? { icon: Percent, text: `${t.discount}% off every order, forever` } : { icon: Coins, text: "Base rate" },
  ...(t.cashback ? [{ icon: Wallet, text: `${t.cashback}% cashback to your bonus balance` }] : []),
  ...(t.priority ? [{ icon: Zap, text: "Priority order queue" }] : []),
  ...(t.manager ? [{ icon: Headset, text: "Personal manager in support chat" }] : []),
];
const nextLine = t => (t.next ? `${t.next.discount}% off forever` : "");

export function RankBadge({ tier, size = "md" }) {
  const big = size === "lg";
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md font-display font-black uppercase italic tracking-wide ${big ? "px-2.5 py-1 text-[15px]" : "px-2 py-0.5 text-[12px]"}`}
      style={{ background: `${tier.color}22`, color: tier.color, boxShadow: `inset 0 0 0 1px ${tier.color}55` }}>
      <Crown className={big ? "h-4 w-4" : "h-3.5 w-3.5"} />{tier.name}
    </span>
  );
}

// Compact rank + progress for the Coin Shop calculator. `adding` = coins of the order being set.
export function VipProgress({ user, volume, adding = 0, onSignIn }) {
  if (!user) {
    return (
      <button type="button" onClick={onSignIn} className="flex w-full items-center gap-3 rounded-[14px] border border-dashed border-gold/40 bg-gold/[.06] p-3 text-left transition-colors hover:bg-gold/10">
        <Crown className="h-5 w-5 shrink-0 text-gold" />
        <span className="flex-1 text-[13px] text-fg-2">Sign in to collect VIP rank, a permanent discount and cashback on every order.</span>
        <ChevronRight className="h-4 w-4 text-fg-3" />
      </button>
    );
  }
  const t = tierOf(volume, user.vipTier), after = tierOf(volume + adding, user.vipTier);
  const ups = !t.manual && after.id !== t.id;
  return (
    <div className="rounded-[14px] border border-line bg-bg-0/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RankBadge tier={t} />
        <span className="text-[12px] text-fg-3">{t.cashback ? `${t.discount}% off · ${t.cashback}% cashback` : "Base rate"}</span>
      </div>
      {t.next ? (
        <>
          <div className="relative mt-2.5 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div className="absolute inset-y-0 left-0 rounded-full opacity-40" style={{ background: t.next.color }} animate={{ width: `${Math.min(100, ((volume + adding - t.from) / (t.next.from - t.from)) * 100)}%` }} transition={{ duration: 0.4 }} />
            <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ background: t.color }} initial={{ width: 0 }} animate={{ width: `${Math.max(3, t.progress * 100)}%` }} transition={{ duration: 0.6 }} />
          </div>
          <p className="mt-2 text-[12.5px] text-fg-2">
            {ups ? <span className="font-semibold text-emerald">{`This order takes you to ${after.name} (${after.discount}% off forever).`}</span>
              : <>{`Only ${fmtShort(t.toNext)} left to ${t.next.name} (${nextLine(t)}).`}</>}
          </p>
        </>
      ) : <p className="mt-2 text-[12.5px] text-gold">Top rank reached: the best discount and cashback.</p>}
    </div>
  );
}

// Full VIP card for the club: rank, progress, perks and the rank ladder.
export function VipPanel({ user, volume, onSignIn }) {
  const t = tierOf(volume, user?.vipTier);
  return (
    <section className="overflow-hidden rounded-panel border border-line bg-bg-1/80 shadow-e2" aria-labelledby="vip-title">
      <div className="relative p-5 sm:p-6" style={{ background: `radial-gradient(80% 140% at 0% 0%, ${t.color}26, transparent 60%)` }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[.24em] text-fg-3">VIP status</div>
            <h2 id="vip-title" className="mt-1"><RankBadge tier={t} size="lg" /></h2>
          </div>
          <div className="text-right">
            <div className="text-[11px] font-bold uppercase tracking-[.18em] text-fg-3">Order volume</div>
            <div className="num font-display text-[1.6rem] font-black text-fg-1">{fmt(volume)}</div>
          </div>
        </div>
        {!user ? <p className="mt-3 text-small text-fg-2">Sign in to start collecting volume. <button type="button" onClick={onSignIn} className="font-semibold text-brand underline-offset-2 hover:underline">Sign in</button></p>
          : t.next ? (
            <div className="mt-4">
              <div className="h-2.5 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${t.color}, ${t.next.color})` }} initial={{ width: 0 }} animate={{ width: `${Math.max(3, t.progress * 100)}%` }} transition={{ duration: 0.8 }} /></div>
              <p className="mt-2 text-small text-fg-2">{`Only ${fmtShort(t.toNext)} left to ${t.next.name} (${nextLine(t)}).`}</p>
            </div>
          ) : <p className="mt-3 text-small text-gold">Top rank reached.</p>}
        {t.manual && <p className="mt-2 text-[12px] text-fg-3">Rank set by the Z1-FUT team.</p>}
      </div>
      <ol className="grid gap-px border-t border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
        {TIERS.map(x => {
          const on = x.id === t.id, got = volume >= x.from || TIERS.indexOf(x) <= TIERS.findIndex(y => y.id === t.id);
          return (
            <li key={x.id} className={`relative bg-bg-1 p-4 ${on ? "bg-[linear-gradient(180deg,rgb(255_255_255/.05),transparent)]" : ""}`}>
              {on && <span className="absolute inset-x-0 top-0 h-0.5" style={{ background: x.color }} />}
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[1.15rem] font-black uppercase italic" style={{ color: x.color }}>{x.name}</span>
                {on ? <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-bold uppercase text-fg-1">You</span> : !got && <Lock className="h-3.5 w-3.5 text-fg-3" />}
              </div>
              <div className="mt-0.5 text-[11.5px] text-fg-3">{x.from ? `from ${fmtShort(x.from)} in orders` : "from the first order"}</div>
              <ul className="mt-2.5 space-y-1.5">
                {perkList(x).map(p => <li key={p.text} className="flex items-start gap-2 text-[12.5px] text-fg-2"><p.icon className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: x.color }} />{p.text}</li>)}
              </ul>
            </li>
          );
        })}
      </ol>
      <p className="border-t border-line px-5 py-3 text-[11.5px] text-fg-3">Volume counts the coins of your completed Coin Shop orders. Discount, cashback and bonus coins are Z1-FUT demo currency.</p>
    </section>
  );
}

// Bonus wallet: balance and the latest movements.
const LOG = { cashback: ["Cashback", ArrowDownLeft, "text-emerald"], referral: ["Friend's order", UserPlus, "text-emerald"], spent: ["Used on an order", ArrowUpRight, "text-gold"], refund: ["Returned (order cancelled)", ArrowDownLeft, "text-emerald"] };
export function BonusWallet({ bonus = 0, log = [] }) {
  return (
    <section className="rounded-panel border border-line bg-bg-1/80 p-5 shadow-e2" aria-labelledby="bw-title">
      <div className="flex items-center justify-between gap-3">
        <h2 id="bw-title" className="flex items-center gap-2 font-display text-[1.2rem] font-black uppercase italic text-fg-1"><Wallet className="h-5 w-5 text-emerald" />Bonus balance</h2>
        <span className="flex items-center gap-1.5 font-display text-[1.6rem] font-black text-emerald"><GoldCoinIcon className="h-6 w-6" glow={false} /><span className="num">{fmt(bonus)}</span></span>
      </div>
      <p className="mt-1 text-[12.5px] text-fg-3">Cashback from your orders and your friends' orders lands here. In the Coin Shop it can pay up to 30% of an order's coins.</p>
      {!log.length ? <p className="mt-4 text-small text-fg-3">No bonus movements yet.</p> : (
        <ul className="mt-4 max-h-[300px] space-y-1.5 overflow-y-auto pr-1">
          {log.map(e => { const [label, I, tone] = LOG[e.kind] || LOG.cashback, minus = e.kind === "spent"; return (
            <li key={e.id} className="flex items-center gap-2.5 rounded-[10px] border border-line/70 bg-bg-0/40 px-3 py-2 text-[13px]">
              <I className={`h-4 w-4 shrink-0 ${tone}`} />
              <span className="min-w-0 flex-1 truncate text-fg-2">{label}{e.ref ? <span className="font-mono text-[11.5px] text-fg-3"> · {e.ref}</span> : null}</span>
              <span className={`num font-semibold ${minus ? "text-gold" : "text-emerald"}`}>{minus ? "−" : "+"}{fmt(e.amount)}</span>
              <span className="hidden shrink-0 text-[11px] text-fg-3 sm:inline">{new Date(e.t).toLocaleDateString(getLang(), { day: "numeric", month: "short" })}</span>
            </li>
          ); })}
        </ul>
      )}
    </section>
  );
}

// Referral programme: code, link, counters and share buttons.
export function ReferralPanel({ user, onSignIn, onDemo }) {
  const [copied, setCopied] = useState(null);
  if (!user) {
    return (
      <section className="rounded-panel border border-line bg-bg-1/80 p-8 text-center shadow-e2">
        <UserPlus className="mx-auto h-10 w-10 text-brand" />
        <h2 className="mt-3 font-display text-[1.6rem] font-black uppercase italic text-fg-1">Invite a friend</h2>
        <p className="mx-auto mt-2 max-w-md text-small text-fg-2">{`Sign in to get your personal code. You earn ${REF_PCT}% of every order your friends complete, as bonus coins.`}</p>
        <button type="button" onClick={onSignIn} className="mt-4 rounded-[10px] bg-brand px-5 py-2.5 text-[14px] font-bold text-bg-0">Sign in</button>
      </section>
    );
  }
  const r = user.referral || {}, link = `${location.origin}${location.pathname}?ref=${r.code}`;
  const msg = `Join me on Z1-FUT, the fan pack simulator. Sign up with my code ${r.code}: ${link}`;
  const copy = async (what, text) => { try { await navigator.clipboard.writeText(text); } catch {} setCopied(what); setTimeout(() => setCopied(null), 1800); };
  const tg = `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(`Join me on Z1-FUT, the fan pack simulator. My code: ${r.code}`)}`;
  const native = typeof navigator !== "undefined" && navigator.share;
  const steps = ["Share your link or code", "Your friend signs up with it", `You get ${REF_PCT}% of each of their orders`];
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <section className="relative overflow-hidden rounded-panel border border-line bg-bg-1/80 p-5 shadow-e2 sm:p-7" aria-labelledby="ref-title">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgb(var(--brand)/.18),transparent_65%)]" />
        <div className="relative">
          <div className="text-[11px] font-bold uppercase tracking-[.24em] text-fg-3">Partner programme</div>
          <h2 id="ref-title" className="mt-1 font-display text-[clamp(1.6rem,4vw,2.4rem)] font-black uppercase italic leading-none text-fg-1">Invite a friend</h2>
          <p className="mt-2 max-w-xl text-small text-fg-2">{`Every friend who signs up with your code brings you ${REF_PCT}% of the coins of each order they complete, straight to your bonus balance. No limit on friends.`}</p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="rounded-[14px] border border-brand/40 bg-brand/[.08] px-4 py-2.5">
              <div className="text-[10.5px] font-bold uppercase tracking-[.2em] text-fg-3">Your code</div>
              <div className="font-mono text-[1.6rem] font-black tracking-[.12em] text-brand" data-no-i18n>{r.code}</div>
            </div>
            <button type="button" onClick={() => copy("code", r.code)} className="flex h-11 items-center gap-2 rounded-[12px] border border-line px-4 text-[13.5px] font-semibold text-fg-1 hover:bg-white/5">
              {copied === "code" ? <Check className="h-4 w-4 text-brand" /> : <Copy className="h-4 w-4" />}{copied === "code" ? "Copied" : "Copy code"}
            </button>
          </div>

          <div className="mt-4 flex gap-2">
            <input readOnly value={link} aria-label="Referral link" onFocus={e => e.target.select()} className="h-11 min-w-0 flex-1 rounded-[12px] border border-line bg-bg-0/60 px-3 font-mono text-[12px] text-fg-2" />
            <button type="button" onClick={() => copy("link", link)} className="flex h-11 shrink-0 items-center gap-2 rounded-[12px] bg-brand px-4 text-[13.5px] font-bold text-bg-0">
              {copied === "link" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied === "link" ? "Copied" : "Copy link"}
            </button>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <a href={tg} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-[#229ED9] text-[14px] font-bold text-white transition-[filter] hover:brightness-110"><Send className="h-4 w-4" />Telegram</a>
            <button type="button" onClick={() => copy("discord", msg)} className="flex h-11 items-center justify-center gap-2 rounded-[12px] bg-[#5865F2] text-[14px] font-bold text-white transition-[filter] hover:brightness-110">
              {copied === "discord" ? <Check className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}{copied === "discord" ? "Copied: paste in Discord" : "Discord"}
            </button>
            {native ? (
              <button type="button" onClick={() => navigator.share({ title: "Z1-FUT", text: msg, url: link }).catch(() => {})} className="flex h-11 items-center justify-center gap-2 rounded-[12px] border border-line text-[14px] font-bold text-fg-1 hover:bg-white/5"><Share2 className="h-4 w-4" />More…</button>
            ) : (
              <button type="button" onClick={() => copy("msg", msg)} className="flex h-11 items-center justify-center gap-2 rounded-[12px] border border-line text-[14px] font-bold text-fg-1 hover:bg-white/5">{copied === "msg" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied === "msg" ? "Copied" : "Copy message"}</button>
            )}
          </div>
          <p className="mt-2 text-[11.5px] text-fg-3">Discord has no share link: the button copies a ready message for you to paste in any chat.</p>

          <ol className="mt-6 grid gap-3 sm:grid-cols-3">
            {steps.map((x, i) => <li key={x} className="rounded-[12px] border border-line bg-bg-0/40 p-3 text-[13px] text-fg-2"><div className="font-display text-[1.6rem] font-black text-brand">0{i + 1}</div>{x}</li>)}
          </ol>
        </div>
      </section>

      <div className="space-y-3">
        <div className="rounded-[14px] border border-line bg-bg-1/80 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-fg-3"><UserPlus className="h-3.5 w-3.5" />Friends invited</div>
          <div className="mt-1 font-display text-[2.2rem] font-black leading-none text-fg-1">{fmt(r.invited || 0)}</div>
        </div>
        <div className="rounded-[14px] border border-line bg-bg-1/80 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.18em] text-fg-3"><Gift className="h-3.5 w-3.5" />Bonus coins earned</div>
          <div className="mt-1 flex items-center gap-2 font-display text-[2.2rem] font-black leading-none text-emerald"><GoldCoinIcon className="h-7 w-7" glow={false} /><span className="num">{fmt(r.earned || 0)}</span></div>
          {r.pending > 0 && <div className="mt-1 text-[12px] text-fg-3">{`${fmt(r.pending)} waiting to be added`}</div>}
        </div>
        <button type="button" onClick={onDemo} className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-line-strong py-2.5 text-[12.5px] font-semibold text-fg-3 hover:bg-white/5"><Sparkles className="h-4 w-4" />Simulate a friend's 1M order (demo)</button>
        <p className="text-[11.5px] leading-snug text-fg-3">Demo: accounts live in this browser, so only friends who sign up here are counted. The demo button shows how a reward is paid.</p>
      </div>
    </div>
  );
}
