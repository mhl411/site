import { CoinShopScene } from "./Scenes.jsx";
import { useEffect, useId, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Disc3, Lock, Gamepad2, Gamepad, Monitor, Zap, Sparkles, TicketPercent, Clock, Check, ShieldCheck, Info, Gift, Wallet, CreditCard, Send, TriangleAlert, Vault, Crown, ArrowRight } from "lucide-react";
import { GoldCoinIcon, CoinBundleVisual, bundleLevel } from "./CurrencyIcons.jsx";
import { Boot, Ball } from "./FootballArt.jsx";
import { PointsIcon } from "./Icons.jsx";
import VipSavingsBanner from "./VipSavingsBanner.jsx";
import { Button, Card, Badge, Input } from "../ui/index.js";
import { useMedia } from "../ui/hooks.js";
import { ease, spring, staggerDelay, canHover } from "../motion.js";
import { fmt } from "../data.js";
import { WheelModal } from "./BonusWheel.jsx";
import { t, useLang } from "../i18n.js";
import { MilestoneHint } from "./Engage.jsx";
import { EVENT_PCT } from "../engage.js";
import { VipProgress, BONUS_SPEND_MAX } from "./Loyalty.jsx";
import { live, findPromo, BASE_PROMOS } from "../live.js";

// Coin Shop: exchange demo points for demo coins inside the simulator. No real money anywhere:
// no real currencies, no payment fields, no game-account details.
const PLATFORMS = [
  { id: "ps", label: "PlayStation 4/5", icon: Gamepad2, rate: 100 },
  { id: "xbox", label: "Xbox One / Series X|S", icon: Gamepad, rate: 104 },
  { id: "pc", label: "PC", icon: Monitor, rate: 118 },
];
const MODES = [
  { id: "instant", label: "Safe Trade", get badge() { return t("cs.fast"); }, get desc() { return t("cs.instantDesc"); }, icon: Zap, eta: "~2 sec", extra: 0 },
];
const PRESETS = [
  { k: 100, level: 1 },
  { k: 500, level: 2, badge: "+2% bonus" },
  { k: 1000, level: 3, badge: "Popular", hot: true },
  { k: 5000, level: 4, badge: "+10% bonus" },
];
const MIN = 100, MAX = 10000, STEP = 50;
// Built-in codes plus discount codes made in the Admin panel (live.js).
const promoPct = c => BASE_PROMOS[c] ?? (findPromo(c)?.type === "discount" ? +findPromo(c).value : 0);
const LOCKED_CODES = ["CUP10"]; // only valid once earned in the Weekly Arcade Cup
const wheelMin = () => live().wheelMin || 1000; // order size in K that unlocks a spin (Admin panel)
export const volumeBonus = k => (k >= 5000 ? 10 : k >= 2000 ? 7 : k >= 1000 ? 5 : k >= 500 ? 2 : 0);
const snap = k => Math.min(MAX, Math.max(MIN, Math.round(k / STEP) * STEP));
const kLabel = k => (k >= 1000 ? `${+(k / 1000).toFixed(2)}M` : `${k}K`);

// The single most prominent VIP block on the whole site (user's explicit spec: "особенно
// отчётливо и крупно" in the Coin Shop specifically): the Bracket Predictions reward ladder,
// in large contrasting type, right at the top of the page before anything else. Every number
// here matches bracket.js's REWARD_LADDER / supabase/bracket.sql's settle_bracket_tournament()
// exactly — nothing invented.
function BracketTeaserBanner({ onOpenBracket, onOpenVip, vipActive }) {
  const rows = [
    { label: "0 mistakes", value: "1,000,000", hot: true },
    { label: "1 mistake", value: "500,000", hot: true },
    { label: "2–3 mistakes", value: "100,000", hot: false },
    { label: "4+ mistakes", value: "0", hot: false },
  ];
  return (
    <section aria-labelledby="bracket-teaser-title" className="relative overflow-hidden rounded-panel border-2 border-gold/60 bg-[#0e0b06] p-5 shadow-[0_0_0_1px_rgb(245_158_11/.25),0_20px_60px_-20px_rgb(245_158_11/.5)] sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(70% 120% at 85% 0%, rgb(245 158 11 / .22), transparent 60%)" }} />
      <div className="relative">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="gold" dot pulse className="!bg-gold/20 !text-[12px]">FC-ZONE VIP</Badge>
          <Badge tone="gold" className="!bg-gold/25 !text-[12px]"><Crown className="mr-1 inline h-3 w-3" />ONLY VIP</Badge>
        </div>
        <h2 id="bracket-teaser-title" className="mt-3 font-display text-[clamp(1.9rem,4.6vw,3.25rem)] font-black uppercase italic leading-[.92] text-fg-1">
          Build the bracket, start to final —<br /><span className="text-gold-grad">take up to 1,000,000 coins</span>
        </h2>
        <p className="mt-2 max-w-2xl text-body text-fg-2">Predict every stage of a Z1 tournament, from the group tables to the champion. Your reward depends on how many mistakes you make, across the whole bracket — only FC-ZONE VIP subscribers can enter.</p>
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {rows.map(r => (
            <div key={r.label} className={`rounded-field border p-3.5 text-center ${r.hot ? "border-gold/60 bg-gold/[.12]" : "border-line bg-bg-0/50"}`}>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-fg-3">{r.label}</div>
              <div className={`mt-1 font-display text-[22px] font-black leading-none sm:text-[26px] ${r.hot ? "text-gold-grad" : "text-fg-3"}`}>{r.value}</div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button variant="gold" size="lg" icon={<Crown className="h-4 w-4" />} onClick={onOpenBracket}>Open Bracket Predictions</Button>
          {!vipActive && <Button variant="outline" size="lg" onClick={onOpenVip}>Subscribe to FC-ZONE VIP</Button>}
        </div>
      </div>
    </section>
  );
}

// Eternal Club manifesto: what sets Z1 apart from a game's own, time-limited career mode —
// the club, the Vault and the Legacy Hall all carry over between in-site seasons instead of
// expiring. Demo-currency only (see "cs.demoOnly" badge above): no real season has ended
// yet, so this explains what the carry-over will do, not a result that already happened.
function EternalClubBanner({ carryover, onOpenVip }) {
  const cards = [
    { icon: Vault, title: "Season Vault", text: "Set coins aside instead of spending them. They carry over, recalculated, when the next Z1 season starts — with an early-reservation bonus." },
    { icon: Sparkles, title: "Legacy Hall of Fame", text: "Every 92+ rated or Icon card you've ever earned is kept forever in My Club, even after you sell it, and grows a permanent Coin Shop discount." },
    { icon: ShieldCheck, title: "A club that outlasts the season", text: "A game's own career mode resets. Your Z1 club, its Vault and its Hall of Fame don't — they're yours across every season." },
  ];
  return (
    <section aria-labelledby="eternal-club-title" className="relative overflow-hidden rounded-panel border border-gold/25 bg-gradient-to-br from-[#0a0a0c] via-[#111] to-[#0a0a0c] p-5 sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60" style={{ background: "radial-gradient(60% 80% at 15% 10%, rgb(var(--gold)/.12), transparent 60%)" }} />
      <div className="relative">
        <Badge tone="gold" icon={<Vault />}>Eternal Club</Badge>
        <h2 id="eternal-club-title" className="mt-3 max-w-2xl font-display text-[clamp(1.5rem,3.2vw,2.25rem)] font-black uppercase italic leading-[1.05] text-fg-1">
          A season in a game ends. <span className="text-gold-grad">Your Z1 club doesn't.</span>
        </h2>
        <p className="mt-2 max-w-2xl text-body text-fg-2">Your club carries over between Z1 seasons: a Vault for the coins you reserve, and a Hall of Fame that permanently remembers every legend you've pulled.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {cards.map(c => (
            <div key={c.title} className="rounded-card border border-line bg-bg-1/70 p-4">
              <c.icon className="h-5 w-5 text-gold" />
              <div className="mt-2 font-display text-[14px] font-bold uppercase italic tracking-wide text-fg-1">{c.title}</div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-fg-2">{c.text}</p>
            </div>
          ))}
        </div>
        {carryover && <p className="mt-4 text-[11.5px] text-fg-3">{`This season's Vault bonus: +${carryover.vaultBonus}% · recalculation rate ${Math.round(carryover.rate * 100)}% · Legacy discount up to ${carryover.legendDiscountMax}%.`}</p>}
        {onOpenVip && (
          <button type="button" onClick={onOpenVip}
            className="pressable group mt-5 flex w-full items-center gap-3 rounded-card border border-gold/40 bg-gold/[.08] px-4 py-3 text-left transition-colors hover:bg-gold/[.14] sm:w-auto">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/20 text-gold"><Crown className="h-4.5 w-4.5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-bold uppercase tracking-wide text-gold">Want your coins fully uncrashable? FC-ZONE VIP</span>
              <span className="block text-[12px] text-fg-3">Season Vault is protected 100% + weekly dividends + more — see the full subscription</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-gold transition-transform group-hover:translate-x-1" />
          </button>
        )}
      </div>
    </section>
  );
}

// Numbered step card.
function Step({ n, title, hint, children }) {
  return (
    <Card as="section" tone={1} pad="md" aria-labelledby={`step-${n}`}
      initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: staggerDelay(n), ease: ease.out }}>
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px] bg-gold/15 font-display text-[1rem] font-bold text-gold">{n}</span>
        <h2 id={`step-${n}`} className="font-display text-display-m uppercase text-fg-1">{title}</h2>
        {hint && <span className="ml-auto text-small text-fg-3">{hint}</span>}
      </div>
      {children}
    </Card>
  );
}

// A value that rolls in when it changes (transform + opacity only).
function Num({ v, className = "" }) {
  return (
    <span className="relative inline-flex overflow-hidden align-bottom">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={v} initial={{ y: "-60%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "60%", opacity: 0 }}
          transition={{ duration: 0.18, ease: ease.out }} className={`num inline-block ${className}`}>{v}</motion.span>
      </AnimatePresence>
    </span>
  );
}

// Selectable option tile used for platforms and delivery modes (WAI-ARIA radio).
// compact: a vertical one-thumb tile (icon over short label) for a tight 3-up grid on phones.
function Option({ on, onSelect, onKeyDown, tone = "gold", icon: Icon, title, meta, desc, badge, tabIndex, compact }) {
  const c = tone === "gold"
    ? { ring: "border-gold/60 bg-gold/[.07] shadow-[inset_0_0_24px_rgb(var(--gold)/.12)]", chip: "bg-gold text-[#3b2300]", dot: "border-gold bg-gold" }
    : { ring: "border-emerald/60 bg-emerald/[.07] shadow-[inset_0_0_24px_rgb(var(--emerald)/.12)]", chip: "bg-emerald text-[#022c22]", dot: "border-emerald bg-emerald" };
  if (compact) {
    return (
      <button type="button" role="radio" aria-checked={on} tabIndex={tabIndex} onClick={onSelect} onKeyDown={onKeyDown}
        className={`pressable relative flex w-full min-h-[72px] min-w-0 flex-col items-center gap-1.5 rounded-card border px-1 py-3 text-center transition-[border-color,background-color,box-shadow] duration-hover ease-out
          ${on ? c.ring : "border-line bg-bg-2/40 hover:border-line-strong hover:bg-bg-2/70"}`}>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-field transition-colors duration-hover ${on ? c.chip : "bg-white/[.05] text-fg-2"}`}><Icon className="h-4 w-4" /></span>
        <span className="w-full min-w-0 truncate text-[11.5px] font-semibold leading-tight text-fg-1">{title}</span>
        {meta && <span className="flex items-center gap-1 text-[10.5px] text-fg-3">{meta}</span>}
        <span aria-hidden="true" className={`absolute right-1.5 top-1.5 grid h-4 w-4 place-items-center rounded-full border-2 transition-colors duration-hover ${on ? c.dot : "border-fg-3/50"}`}>
          {on && <Check className="h-2.5 w-2.5 text-bg-0" strokeWidth={3.5} />}
        </span>
      </button>
    );
  }
  return (
    <button type="button" role="radio" aria-checked={on} tabIndex={tabIndex} onClick={onSelect} onKeyDown={onKeyDown}
      className={`pressable relative flex min-w-0 items-start gap-3 rounded-card border p-4 text-left transition-[border-color,background-color,box-shadow] duration-hover ease-out
        ${on ? c.ring : "border-line bg-bg-2/40 hover:border-line-strong hover:bg-bg-2/70"}`}>
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-field transition-colors duration-hover ${on ? c.chip : "bg-white/[.05] text-fg-2"}`}><Icon className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1 pr-5">
        <span className="flex flex-wrap items-center gap-2 font-semibold text-fg-1">
          <span className="min-w-0 break-words">{title}</span>
          {badge && <span className={`rounded-[6px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${on ? c.chip : "bg-white/[.08] text-fg-2"}`}>{badge}</span>}
        </span>
        {meta && <span className="mt-0.5 flex items-center gap-1 text-small text-fg-3">{meta}</span>}
        {desc && <span className="mt-0.5 block text-small text-fg-2">{desc}</span>}
      </span>
      <span aria-hidden="true" className={`absolute right-3.5 top-3.5 grid h-5 w-5 place-items-center rounded-full border-2 transition-colors duration-hover ${on ? c.dot : "border-fg-3/50"}`}>
        {on && <Check className="h-3 w-3 text-bg-0" strokeWidth={3.5} />}
      </span>
    </button>
  );
}

// Arrow-key handling for a row of radio options.
const radioKeys = (items, value, set) => (e, i) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const next = items[(i + d + items.length) % items.length];
  set(next.id);
  e.currentTarget.parentElement.children[(i + d + items.length) % items.length]?.focus();
};

// Coin Shop page: steps on the left, a sticky order summary on the right (desktop), a fixed
// total bar above the bottom navigation (phones and tablets).
export default function CoinShop({ points, coins = 0, onCreateOrder, onTopUp, orderCount = 0, discountPct = 0, discountLabel = "VIP", defaultPlatform = null, codes = [], freeSpins = 0, onUseFreeSpin, eventOn = false, onRedeem, user = null, volume = 0, bonusBalance = 0, cashbackPct = 0, onSignIn, carryover, onOpenVip, vipSub, vipSupplierPct = 0, onOpenBracket }) {
  const [useBonus, setUseBonus] = useState(false);
  const [toVault, setToVault] = useState(false);
  const [paySource, setPaySource] = useState("points");
  const [wheel, setWheel] = useState(null), [spinUsed, setSpinUsed] = useState(false), [wheelBonus, setWheelBonus] = useState(0);
  const [platform, setPlatform] = useState(defaultPlatform || "ps"), [mode, setMode] = useState("instant"), [k, setK] = useState(1000);
  const [text, setText] = useState(fmt(1000 * 1000)), [promo, setPromo] = useState(""), [applied, setApplied] = useState(null), [promoErr, setPromoErr] = useState(false), [redeemed, setRedeemed] = useState("");
  const sliderId = useId();
  const phone = useMedia("(max-width: 639px)");
  useEffect(() => { setSpinUsed(false); setWheelBonus(0); }, [orderCount]);
  useEffect(() => { if (defaultPlatform) setPlatform(defaultPlatform); }, [defaultPlatform]);
  useEffect(() => setText(fmt(k * 1000)), [k]);
  // The fixed total bar (below lg) is 76 px tall: toasts sit above it while this page is open.
  useEffect(() => {
    const root = document.documentElement, m = window.matchMedia("(max-width: 1023px)");
    const set = () => root.style.setProperty("--page-bar", m.matches ? "76px" : "0px");
    set(); m.addEventListener("change", set);
    return () => { m.removeEventListener("change", set); root.style.removeProperty("--page-bar"); };
  }, []);

  const rates = live().rates, PL = PLATFORMS.map(p => ({ ...p, rate: rates[p.id] ?? p.rate })), P = PL.find(p => p.id === platform), M = MODES.find(m => m.id === mode);
  const base = Math.ceil((P.rate * k) / 100);
  const vipDisc = discountPct ? Math.round(base * discountPct / 100) : 0;
  // What this exact order would cost with FC-ZONE VIP's supplier discount added on top of
  // whatever discount the player already gets — a real, derived number from live.js's
  // supplier_discount_pct, not an invented figure. Only meaningful (and only shown) for a
  // non-subscriber, since an active subscriber's vipDisc above already includes it.
  const vipOnlyDisc = (!vipSub?.active && vipSupplierPct > 0) ? Math.round(base * vipSupplierPct / 100) : 0;
  const regularOrderPrice = base - vipDisc, vipOrderPrice = Math.max(0, regularOrderPrice - vipOnlyDisc);
  const disc = applied ? Math.round((base - vipDisc) * promoPct(applied) / 100) : 0;
  // bonus wallet: up to 30% of the order's coins, valued at this order's points-per-coin rate
  const bonusUsed = useBonus ? Math.min(bonusBalance, Math.floor(k * 1000 * BONUS_SPEND_MAX)) : 0;
  const bonusOff = Math.min(base - vipDisc - disc, Math.round(bonusUsed * base / (k * 1000)));
  const price = base - vipDisc - disc - bonusOff;
  const cashback = Math.round(k * 1000 * cashbackPct / 100);
  const bonusPct = volumeBonus(k) + M.extra, bonus = Math.round(k * 1000 * bonusPct / 100);
  const milestoneBonus = k >= 500 ? 50000 : 0, eventBonus = eventOn ? Math.round(k * 1000 * EVENT_PCT / 100) : 0;
  const total = k * 1000 + bonus + wheelBonus + milestoneBonus + eventBonus;
  const unlocked = k >= wheelMin();
  const enough = points >= price, pct = ((k - MIN) / (MAX - MIN)) * 100;
  const fromBalance = paySource === "balance";
  const missingCoins = Math.max(0, k * 1000 - coins), enoughCoins = missingCoins === 0;
  const selectAllBalance = () => setK(snap(Math.max(MIN, Math.floor(coins / 1000))));
  const dispTotal = fromBalance ? k * 1000 : total, dispPrice = fromBalance ? 0 : price;

  const applyPrize = pr => { if (pr.coins) setWheelBonus(pr.coins); if (pr.code) { setPromo(pr.code); setApplied(pr.code); setPromoErr(false); } };
  const commitText = () => { const n = parseInt(text.replace(/\D/g, ""), 10), v = snap(isNaN(n) ? MIN : n / 1000); setK(v); setText(fmt(v * 1000)); };
  const applyPromo = () => {
    const c = promo.trim().toUpperCase();
    if (BASE_PROMOS[c] && (!LOCKED_CODES.includes(c) || codes.includes(c))) { setApplied(c); setPromoErr(false); setRedeemed(""); return; }
    const lp = findPromo(c);
    if (lp && !lp.ok) { setApplied(null); setPromoErr(lp.why); return; }
    if (lp?.type === "discount") { setApplied(c); setPromoErr(false); setRedeemed(""); return; }
    if (lp) { const r = onRedeem?.(lp); setApplied(null); if (r?.error) setPromoErr(r.error); else { setPromoErr(false); setRedeemed(r?.text || "Code redeemed."); setPromo(""); } return; }
    setApplied(null); setPromoErr(!!c);
  };
  const buy = () => {
    if (fromBalance) {
      if (!enoughCoins) return;
      onCreateOrder({ platform: P.label, platformId: P.id, mode: M.id, modeLabel: M.label, eta: M.eta, coins: k * 1000, bonus: 0, bonusPct: 0, total: k * 1000, promo: null, discount: 0, vipDiscount: 0, discountLabel, base: k * 1000, price: 0, wheelBonus: 0, milestoneBonus: 0, eventBonus: 0, bonusUsed: 0, bonusOff: 0, paySource: "balance" });
      return;
    }
    if (!enough) return onTopUp();
    onCreateOrder({ platform: P.label, platformId: P.id, mode: M.id, modeLabel: M.label, eta: M.eta, coins: k * 1000, bonus, bonusPct, total, promo: applied, discount: disc, vipDiscount: vipDisc, discountLabel, base, price, wheelBonus, milestoneBonus, eventBonus, bonusUsed: bonusOff ? bonusUsed : 0, bonusOff, paySource: "points", toVault });
    setUseBonus(false); setToVault(false);
  };
  const platKeys = radioKeys(PL, platform, setPlatform), modeKeys = radioKeys(MODES, mode, setMode);
  const wheelReady = unlocked && !spinUsed;

  return (
    <div className="space-y-6 pb-24 lg:pb-0">
      {/* phones and tablets: fixed total bar above the bottom navigation */}
      <div className="glass fixed inset-x-0 z-[55] border-x-0 border-b-0 px-4 py-3 lg:hidden" style={{ bottom: "var(--bottom-nav)" }}>
        <div className="mx-auto flex max-w-xl items-center gap-2.5">
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1.5 font-display text-[1.25rem] font-black text-gold"><GoldCoinIcon className="h-5 w-5 shrink-0" /><Num v={fmt(dispTotal)} /></div>
            {fromBalance ? (
              <div className="flex min-w-0 items-center gap-1 truncate text-[12px] text-fg-3"><Wallet className="h-3.5 w-3.5 shrink-0" />from site balance</div>
            ) : (
              <div className="flex min-w-0 items-center gap-1 truncate text-[12px] text-fg-3">
                <PointsIcon className="h-3.5 w-3.5 shrink-0" /><Num v={fmt(price)} /> pts
                {bonusPct > 0 && <span className="ml-1 text-emerald">+{bonusPct}%</span>}
                {applied && <span className="ml-1 text-emerald">−{promoPct(applied)}%</span>}
              </div>
            )}
          </div>
          {!fromBalance && (
            <button type="button" onClick={() => setWheel(wheelReady ? "real" : "demo")} aria-label={wheelReady ? "Spin the bonus wheel" : "Test spin the bonus wheel (demo)"}
              className={`pressable relative grid h-12 w-12 shrink-0 place-items-center rounded-[12px] border transition-colors duration-hover ${wheelReady ? "border-gold bg-gold/15 text-gold" : "border-line text-fg-3"}`}>
              {wheelReady && <span aria-hidden="true" className="ping-ring decor-loop absolute inset-0 rounded-[12px] border-2 border-gold" />}
              <Disc3 className="h-5 w-5" />
            </button>
          )}
          <Button variant={(fromBalance ? enoughCoins : enough) ? (fromBalance ? "gold" : "emerald") : "outline"} size="lg" onClick={buy} disabled={fromBalance && !enoughCoins}
            className={`shrink-0 !px-4 uppercase tracking-wider ${(fromBalance ? enoughCoins : enough) ? "" : "border-dashed !border-gold/50 text-gold"}`}>
            {fromBalance ? (enoughCoins ? "Withdraw" : "Not enough") : (enough ? "Order" : "Top up")}
          </Button>
        </div>
      </div>

      {/* hero */}
      <Card as="section" tone={1} pad="none" radius="panel" className="overflow-hidden" aria-labelledby="coinshop-title"
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: ease.out }}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-full opacity-45 [mask-image:linear-gradient(90deg,transparent,#000_45%)] md:w-[72%] md:opacity-100 md:[mask-image:linear-gradient(90deg,transparent,#000_30%)]">
          <CoinShopScene className="h-full w-full" />
        </div>
        <div className="relative flex min-h-[230px] flex-col gap-6 p-5 sm:min-h-[300px] sm:p-10 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 max-w-xl">
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge tone="emerald" dot pulse>{t("cs.online")}</Badge>
              <Badge tone="neutral" icon={<ShieldCheck />}>{t("cs.demoOnly")}</Badge>
            </div>
            <h1 id="coinshop-title" className="font-display text-[clamp(2.75rem,5.4vw,4.5rem)] font-black uppercase italic leading-[.9] text-fg-1">
              {t("cs.title1")} <span className="text-gold-grad pr-1">{t("cs.title2")}</span>
            </h1>
            <p className="mt-3 max-w-prose text-body text-fg-2">{t("cs.intro")}</p>
          </div>

        </div>
      </Card>

      <BracketTeaserBanner onOpenBracket={onOpenBracket} onOpenVip={onOpenVip} vipActive={vipSub?.active} />

      <EternalClubBanner carryover={carryover} onOpenVip={onOpenVip} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Step n={1} title={t("cs.platform")} hint={t("cs.rateHint")}>
            <div role="radiogroup" aria-label={t("cs.platform")} className="grid grid-cols-3 gap-2 sm:gap-3">
              {PL.map((p, i) => (
                <Option key={p.id} compact={phone} on={p.id === platform} tabIndex={p.id === platform ? 0 : -1} onSelect={() => setPlatform(p.id)} onKeyDown={e => platKeys(e, i)}
                  icon={p.icon} title={p.label} meta={<><PointsIcon className="h-3.5 w-3.5" />{p.rate} pts</>} />
              ))}
            </div>
          </Step>

          <Step n={2} title={t("cs.delivery")}>
            <div role="radiogroup" aria-label={t("cs.delivery")} className="grid gap-3">
              {MODES.map((m, i) => (
                <Option key={m.id} tone="emerald" on={m.id === mode} tabIndex={m.id === mode ? 0 : -1} onSelect={() => setMode(m.id)} onKeyDown={e => modeKeys(e, i)}
                  icon={m.icon} title={m.label} badge={m.badge} desc={m.desc} />
              ))}
            </div>
          </Step>

          <Step n={3} title={t("cs.amount")} hint={t("cs.amountHint")}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Input size="lg" label={t("cs.coins")} value={text} inputMode="numeric" className="sm:w-72"
                prefix={<GoldCoinIcon />} suffix={<span className="text-small text-fg-3">coins</span>}
                inputClassName="font-display text-[1.5rem] font-bold"
                onChange={e => setText(e.target.value.replace(/[^\d,]/g, ""))} onBlur={commitText}
                onKeyDown={e => e.key === "Enter" && e.currentTarget.blur()} />
              <div className="flex items-center gap-3">
                <div className="font-display text-[2.25rem] font-black leading-none text-gold"><Num v={kLabel(k)} /></div>
                <AnimatePresence mode="wait" initial={false}>
                  {!fromBalance && volumeBonus(k) > 0 && (
                    <motion.span key={volumeBonus(k)} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} transition={spring.pop}>
                      <Badge tone="emerald">+{volumeBonus(k)}% volume bonus</Badge>
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="mt-6">
              <label htmlFor={sliderId} className="sr-only">Coins amount slider</label>
              <input id={sliderId} type="range" min={MIN} max={MAX} step={STEP} value={k} onChange={e => setK(+e.target.value)}
                aria-valuetext={`${kLabel(k)} coins`} className="gold-range w-full"
                style={{ background: `linear-gradient(90deg, rgb(var(--gold)) ${pct}%, rgb(255 255 255 / .08) ${pct}%)` }} />
              <div aria-hidden="true" className="mt-2 flex justify-between text-[11px] font-semibold text-fg-3">{["100K", "2.5M", "5M", "7.5M", "10M"].map(l => <span key={l}>{l}</span>)}</div>
            </div>

            <div role="group" aria-label="Quick amounts" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PRESETS.map(p => {
                const on = p.k === k;
                return (
                  <motion.button key={p.k} type="button" onClick={() => setK(p.k)} aria-pressed={on}
                    {...(canHover() ? { whileHover: { y: -4 } } : {})} whileTap={{ scale: 0.97 }} transition={spring.snappy}
                    className={`relative flex min-w-0 flex-col items-center rounded-card border px-2 pb-3 pt-5 transition-[border-color,background-color,box-shadow] duration-hover ease-out
                      ${on ? "border-gold bg-gold/[.08] shadow-glow-gold" : "border-line bg-bg-2/40 hover:border-line-strong"}`}>
                    {p.badge && !fromBalance && (
                      <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[6px] px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${p.hot ? "bg-emerald text-[#022c22]" : "bg-gold text-[#3b2300]"}`}>{p.badge}</span>
                    )}
                    <CoinBundleVisual level={p.level} className="h-16 sm:h-20" />
                    <span className="mt-1 font-display text-[1.5rem] font-bold leading-none text-fg-1">{kLabel(p.k)}</span>
                    <span className="mt-1 flex items-center gap-1 text-[12px] text-fg-3"><PointsIcon className="h-3.5 w-3.5" />{fmt(Math.ceil(P.rate * p.k / 100))}</span>
                  </motion.button>
                );
              })}
            </div>
            {!fromBalance && <MilestoneHint k={k} fmtK={kLabel} onAdd={n => setK(snap(k + n))} />}
            {!fromBalance && (
              <label className={`mt-4 flex cursor-pointer items-start gap-3 rounded-card border px-3.5 py-3 transition-colors ${toVault ? "border-gold/50 bg-gold/[.07]" : "border-line hover:bg-white/5"}`}>
                <input type="checkbox" checked={toVault} onChange={e => setToVault(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[rgb(var(--gold))]" />
                <span className="flex-1 text-[13px] leading-snug text-fg-2">
                  <span className="flex items-center gap-1.5 font-semibold text-fg-1"><Vault className="h-4 w-4 text-gold" />Send straight to Future Season Vault (+{carryover?.vaultBonus ?? 25}%)</span>
                  <span className="mt-0.5 block text-[12px] text-fg-3">Instead of your spendable balance, these coins go into your Season Vault and carry over when the next Z1 season starts.</span>
                </span>
              </label>
            )}
          </Step>
        </div>

        {/* order summary */}
        <motion.aside aria-label={t("cs.summary")} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15, ease: ease.out }}
          className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <Card tone={1} pad="none" accent spot="var(--gold)" className="overflow-hidden">
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-display-m uppercase text-fg-1">{t("cs.summary")}</h2>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={bundleLevel(k)} initial={{ opacity: 0, scale: 0.8, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.25, ease: ease.out }}>
                    <CoinBundleVisual level={bundleLevel(k)} className="h-14" />
                  </motion.div>
                </AnimatePresence>
              </div>

              <dl className="mt-4 space-y-2.5 text-small">
                {[[t("cs.platform"), P.label], [t("cs.delivery"), M.label], [t("cs.coins"), fmt(k * 1000)]].map(([a, b]) => (
                  <div key={a} className="flex justify-between gap-3"><dt className="text-fg-3">{a}</dt><dd className="min-w-0 text-right font-semibold text-fg-1"><Num v={b} /></dd></div>
                ))}
                {!fromBalance && (
                  <div className="flex justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-fg-3"><Sparkles className="h-3.5 w-3.5 text-emerald" />{t("cs.bonus")} {bonusPct > 0 && `(+${bonusPct}%)`}</dt>
                    <dd className="font-semibold text-emerald"><Num v={bonus ? `+${fmt(bonus)}` : "—"} /></dd>
                  </div>
                )}
                {!fromBalance && milestoneBonus > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-fg-3"><Gift className="h-3.5 w-3.5 text-emerald" />{t("cs.milestone")}</dt>
                    <dd className="font-semibold text-emerald">+{fmt(milestoneBonus)}</dd>
                  </div>
                )}
                {!fromBalance && eventBonus > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-fg-3"><Zap className="h-3.5 w-3.5 text-gold" />{t("cs.event")} (+{EVENT_PCT}%)</dt>
                    <dd className="font-semibold text-gold"><Num v={`+${fmt(eventBonus)}`} /></dd>
                  </div>
                )}
                {!fromBalance && wheelBonus > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="flex items-center gap-1.5 text-fg-3"><Disc3 className="h-3.5 w-3.5 text-gold" />{t("cs.wheel")}</dt>
                    <dd className="font-semibold text-gold">+{fmt(wheelBonus)}</dd>
                  </div>
                )}
              </dl>

              {!fromBalance && <div className="mt-4"><VipProgress user={user} volume={volume} adding={k * 1000} onSignIn={onSignIn} /></div>}

              {!fromBalance && <WheelBar k={k} unlocked={unlocked} used={spinUsed} free={freeSpins} onFree={() => setWheel("free")} onSpin={() => setWheel("real")} onDemo={() => setWheel("demo")} />}

              <div className="my-4 h-px bg-line" />
              <div className="flex items-end justify-between gap-3">
                <span className="text-small text-fg-3">{t("cs.youGet")}</span>
                <span className="flex items-center gap-2 font-display text-[1.875rem] font-black leading-none text-gold"><GoldCoinIcon className="h-7 w-7" /><Num v={fmt(dispTotal)} /></span>
              </div>

              {/* payment source */}
              <div className="mt-5">
                <span className="mb-2 block text-[12px] font-semibold text-fg-2">Payment method</span>
                <div role="radiogroup" aria-label="Payment method" className="grid gap-2 sm:grid-cols-2">
                  {[["points", "Pay with points", CreditCard], ["balance", "Pay from site balance", Wallet]].map(([k2, label, I]) => (
                    <button key={k2} type="button" role="radio" aria-checked={paySource === k2} onClick={() => setPaySource(k2)}
                      className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[13px] font-semibold transition ${paySource === k2 ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-fg-2 hover:bg-white/5"}`}>
                      <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border ${paySource === k2 ? "border-gold bg-gold text-bg-0" : "border-line"}`}>{paySource === k2 && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span>
                      <I className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {fromBalance ? (
                <div className="mt-4 space-y-2.5 rounded-card border border-gold/25 bg-gold/[.05] p-3.5 text-small">
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-1.5 text-fg-3"><Wallet className="h-4 w-4 text-gold" />Available on balance</span>
                    <span className="flex items-center gap-1.5 font-semibold text-fg-1"><GoldCoinIcon className="h-4 w-4" />{fmt(coins)} coins</span>
                  </div>
                  <button type="button" onClick={selectAllBalance} className="w-full rounded-field border border-line py-1.5 text-[12px] font-semibold text-fg-2 hover:bg-white/5">Select all</button>
                  {!enoughCoins && (
                    <div className="space-y-2 rounded-field border border-rose-400/40 bg-rose-400/[.08] p-2.5">
                      <div className="flex items-start gap-1.5 text-[12px] font-semibold text-rose-300"><TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" />Not enough balance (missing {kLabel(Math.ceil(missingCoins / 1000))})</div>
                      <div className="flex gap-2">
                        <button type="button" onClick={selectAllBalance} className="flex-1 rounded-field border border-line py-1.5 text-[11.5px] font-semibold text-fg-2 hover:bg-white/5">Fit to my balance</button>
                        <button type="button" onClick={() => setPaySource("points")} className="flex-1 rounded-field border border-line py-1.5 text-[11.5px] font-semibold text-fg-2 hover:bg-white/5">Pay with points instead</button>
                      </div>
                    </div>
                  )}
                  <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-fg-3"><Info className="mt-px h-3 w-3 shrink-0" />This moves coins you already have on the site. Nothing new is bought, and the order follows the destination you pick next (game account recorded until the game's server is connected).</p>
                </div>
              ) : (
                <>
                  <div className="mt-5">
                    <Input label={t("cs.promo")} value={promo} className="[&_input]:uppercase" prefix={<TicketPercent />}
                      error={promoErr ? (typeof promoErr === "string" ? promoErr : "This code doesn't exist. Try START.") : undefined}
                      hint={redeemed ? redeemed : applied ? `${applied} applied: −${promoPct(applied)}% on the price` : undefined}
                      onChange={e => { setPromo(e.target.value); setPromoErr(false); }} onKeyDown={e => e.key === "Enter" && applyPromo()}
                      suffix={<Button size="sm" variant="outline" onClick={applyPromo} className="uppercase tracking-wider">{t("cs.apply")}</Button>} />
                  </div>

                  {vipOnlyDisc > 0 && (
                    <VipSavingsBanner className="mt-5" vipSub={vipSub} onOpenVip={onOpenVip}
                      headline="Savings with VIP on this order" regularPrice={regularOrderPrice} vipPrice={vipOrderPrice} unitLabel="pts"
                      note="Plus priority order processing, a protected balance & Vault, and 2× turnover toward your Status ladder (10K → 50K → 150K → 500K → 1.5M → 5M)." />
                  )}

                  <div className="mt-5 space-y-1.5 text-small">
                    {vipDisc > 0 && <div className="flex justify-between gap-3 text-gold"><span>{discountLabel}</span><span className="num">−{fmt(vipDisc)} pts ({discountPct}%)</span></div>}
                    {(applied || vipDisc > 0) && <div className="flex justify-between gap-3 text-fg-3"><span>{t("cs.price")}</span><span className="num line-through">{fmt(base)} pts</span></div>}
                    {applied && <div className="flex justify-between gap-3 text-emerald"><span>Promo {applied}</span><span className="num">−{fmt(disc)} pts</span></div>}
                    {user && (
                      <label className={`flex cursor-pointer items-center gap-3 rounded-[12px] border p-2.5 transition-colors ${useBonus ? "border-emerald/50 bg-emerald/[.07]" : "border-line hover:border-line-strong"} ${bonusBalance ? "" : "cursor-not-allowed opacity-60"}`}>
                        <input type="checkbox" className="peer sr-only" checked={useBonus} disabled={!bonusBalance} onChange={e => setUseBonus(e.target.checked)} />
                        <span aria-hidden="true" className={`relative h-6 w-10 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand ${useBonus ? "bg-emerald" : "bg-white/15"}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-[left] ${useBonus ? "left-5" : "left-1"}`} /></span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <span className="block text-[13px] font-semibold text-fg-1">Use bonus coins (up to 30% of the volume)</span>
                          <span className="block text-[11.5px] text-fg-3">{bonusBalance ? `Bonus balance: ${fmt(bonusBalance)}` : "No bonus coins yet: cashback arrives after your orders."}</span>
                        </span>
                        {bonusOff > 0 && <span className="num shrink-0 font-semibold text-emerald">−{fmt(bonusOff)} pts</span>}
                      </label>
                    )}
                    {bonusOff > 0 && <div className="flex justify-between gap-3 text-[12px] text-fg-3"><span>{`Bonus coins used: ${fmt(bonusUsed)}`}</span><span className="num">{`max ${fmt(Math.floor(k * 1000 * BONUS_SPEND_MAX))}`}</span></div>}
                    <div className="flex items-end justify-between gap-3">
                      <span className="text-fg-3">{t("cs.total")}</span>
                      <span className="flex items-center gap-2 font-display text-[2.25rem] font-black leading-none text-fg-1"><PointsIcon className="h-7 w-7" /><Num v={fmt(dispPrice)} /></span>
                    </div>
                    {cashback > 0 && <div className="flex justify-between gap-3 text-[12px] text-emerald"><span>{`Cashback ${cashbackPct}% after credit`}</span><span className="num">+{fmt(cashback)} bonus</span></div>}
                    <div className="flex justify-between gap-3 text-[12px] text-fg-3">
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{t("cs.delivery")} <span>{M.eta}</span></span>
                      <span className="num">{t("cs.balance", { n: fmt(points) })}</span>
                    </div>
                  </div>
                </>
              )}

              {fromBalance ? (
                <Button variant={enoughCoins ? "gold" : "outline"} size="lg" block magnetic={enoughCoins} sheen={enoughCoins} disabled={!enoughCoins} onClick={buy}
                  className={`mt-5 !text-[1.05rem] uppercase tracking-[.04em] ${enoughCoins ? "" : "border-dashed !border-gold/50 text-gold opacity-60"}`} icon={<Send />}>
                  {enoughCoins ? `Withdraw ${kLabel(k)} to the game` : `Not enough balance (missing ${kLabel(Math.ceil(missingCoins / 1000))})`}
                </Button>
              ) : (
                <Button variant={enough ? "emerald" : "outline"} size="lg" block magnetic={enough} sheen={enough} onClick={buy}
                  className={`mt-5 uppercase tracking-[.12em] ${enough ? "" : "border-dashed !border-gold/50 text-gold"}`}>
                  {enough ? t("cs.create") : t("cs.notEnough")}
                </Button>
              )}
              <ul aria-label="What you get" className="mt-3 grid grid-cols-3 gap-1.5">
                {[fromBalance ? ["No new coins", "just your balance"] : [t("cs.b1a"), t("cs.b1b")], [t("cs.b2a"), t("cs.b2b")], [t("cs.b3a"), t("cs.b3b")]].map(([a, b]) => (
                  <li key={a} className="flex min-w-0 flex-col items-center gap-1 rounded-[10px] border border-line bg-bg-2/40 px-1.5 py-2 text-center">
                    <ShieldCheck className="h-4 w-4 text-emerald" aria-hidden="true" />
                    <span className="text-[11px] font-semibold leading-tight text-fg-1">{a}</span>
                    <span className="text-[10px] leading-tight text-fg-3">{b}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-start gap-1.5 text-[12px] leading-relaxed text-fg-3">
                <Info className="mt-px h-3.5 w-3.5 shrink-0" />Points and coins are free demo currency with no real value and can't be bought or cashed out.
              </p>
            </div>
          </Card>
        </motion.aside>
      </div>

      <WheelModal open={!!wheel} demo={wheel === "demo"} onClose={() => setWheel(null)}
        onSpun={() => { if (wheel === "real") setSpinUsed(true); if (wheel === "free") onUseFreeSpin?.(); }} onApply={applyPrize} />
    </div>
  );
}

// Progress toward the bonus wheel, and the buttons to spin it.
function WheelBar({ k, unlocked, used, free = 0, onFree, onSpin, onDemo }) {
  const pct = Math.min(1, k / wheelMin());
  return (
    <div className="mt-4 rounded-card border border-gold/25 bg-[linear-gradient(135deg,rgb(var(--gold)/.08),transparent)] p-3">
      <div className="flex items-center gap-2 text-small font-semibold">
        {unlocked ? <Disc3 className="decor-loop h-4 w-4 shrink-0 animate-spin-slow text-gold" /> : <Lock className="h-3.5 w-3.5 shrink-0 text-fg-3" />}
        <span className={unlocked ? "text-gold" : "text-fg-2"}>
          {unlocked ? (used ? "Bonus wheel used for this order" : "Bonus wheel unlocked!") : `Add ${fmt(wheelMin() - k)}K more coins to unlock the Bonus Wheel`}
        </span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.07]" role="progressbar" aria-label="Bonus wheel progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct * 100)}>
        <div className="h-full origin-left rounded-full bg-gold-fill transition-transform duration-page ease-out" style={{ transform: `scaleX(${pct})` }} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {unlocked && !used && (
          <Button variant="gold" size="sm" className="relative min-w-0 flex-1 uppercase tracking-wider" icon={<Disc3 />} onClick={onSpin}>
            Spin the wheel
          </Button>
        )}
        {free > 0 && (
          <Button variant="outline" size="sm" className="min-w-0 flex-1 !border-[rgb(196_181_253/.5)] text-[rgb(221_214_254)]" icon={<Gift />} onClick={onFree}>
            Free spin · {free} left
          </Button>
        )}
        <Button variant="ghost" size="sm" className={`border border-line ${unlocked && !used ? "" : "flex-1"}`} onClick={onDemo}>Test spin (demo)</Button>
      </div>
    </div>
  );
}
