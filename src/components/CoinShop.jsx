import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Disc3, Lock, Gamepad2, Gamepad, Monitor, Zap, Sparkles, TicketPercent, Clock, Check, ShieldCheck, Info } from "lucide-react";
import { GoldCoinIcon, CoinBundleVisual, bundleLevel } from "./CurrencyIcons.jsx";
import { Boot, Ball } from "./FootballArt.jsx";
import { PointsIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { WheelModal } from "./BonusWheel.jsx";

// Coin Shop: exchange demo points for demo coins inside the simulator. No real money anywhere.
const PLATFORMS = [
  { id: "ps", label: "PlayStation 4/5", icon: Gamepad2, rate: 100 },
  { id: "xbox", label: "Xbox One / Series X|S", icon: Gamepad, rate: 104 },
  { id: "pc", label: "PC", icon: Monitor, rate: 118 },
];
const MODES = [
  { id: "instant", label: "Instant credit", badge: "Fast", desc: "Fast tracked delivery, coins land in seconds.", icon: Zap, eta: "~2 sec", extra: 0 },
  { id: "boost", label: "Boosted delivery", badge: "+3% coins", desc: "Longer tracked delivery, 3% extra coins.", icon: Sparkles, eta: "~5 sec", extra: 3 },
];
const PRESETS = [
  { k: 300, art: <CoinBundleVisual level={1} className="h-20" /> },
  { k: 500, art: <CoinBundleVisual level={2} className="h-20" />, badge: "+2% BONUS" },
  { k: 1000, art: <CoinBundleVisual level={3} className="h-20" />, badge: "POPULAR", hot: true },
  { k: 2000, art: <CoinBundleVisual level={4} className="h-20" />, badge: "+7% BONUS" },
  { k: 5000, art: <CoinBundleVisual level={4} className="h-20" />, badge: "+10% BONUS" },
];
const MIN = 100, MAX = 10000, STEP = 50;
const PROMOS = { START: 5, LUCKY5: 5, SPIN10: 10, VIP20: 20, CUP10: 10 };
const LOCKED_CODES = ["CUP10"]; // only valid once earned in the Weekly Arcade Cup
const WHEEL_MIN = 1000;
export const volumeBonus = k => (k >= 5000 ? 10 : k >= 2000 ? 7 : k >= 1000 ? 5 : k >= 500 ? 2 : 0);
const snap = k => Math.min(MAX, Math.max(MIN, Math.round(k / STEP) * STEP));
const kLabel = k => (k >= 1000 ? `${+(k / 1000).toFixed(2)}M` : `${k}K`);

const card = "rounded-2xl border border-white/[.06] bg-[#151A23]";
const Step = ({ n, title, hint, children }) => (
  <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: n * .06, type: "spring", stiffness: 200, damping: 24 }} className={`${card} p-5 sm:p-6`}>
    <div className="mb-4 flex items-baseline gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#F59E0B]/15 font-display text-base font-bold text-[#F59E0B]">{n}</span>
      <h3 className="font-display text-2xl font-bold uppercase tracking-wide">{title}</h3>
      {hint && <span className="ml-auto text-xs text-slate-500">{hint}</span>}
    </div>
    {children}
  </motion.section>
);
const Num = ({ v, className = "" }) => (
  <AnimatePresence mode="popLayout" initial={false}>
    <motion.span key={v} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={{ duration: .18 }} className={`inline-block tabular-nums ${className}`}>{v}</motion.span>
  </AnimatePresence>
);

export default function CoinShop({ points, onCreateOrder, onTopUp, orderCount = 0, discountPct = 0, discountLabel = "VIP", defaultPlatform = null, codes = [], freeSpins = 0, onUseFreeSpin }) {
  const [wheel, setWheel] = useState(null), [spinUsed, setSpinUsed] = useState(false), [wheelBonus, setWheelBonus] = useState(0);
  useEffect(() => { setSpinUsed(false); setWheelBonus(0); }, [orderCount]);
  useEffect(() => { if (defaultPlatform) setPlatform(defaultPlatform); }, [defaultPlatform]);
  const [platform, setPlatform] = useState(defaultPlatform || "ps"), [mode, setMode] = useState("instant"), [k, setK] = useState(1000);
  const [text, setText] = useState(fmt(1000 * 1000)), [promo, setPromo] = useState(""), [applied, setApplied] = useState(null), [promoErr, setPromoErr] = useState(false);
  useEffect(() => setText(fmt(k * 1000)), [k]);

  const P = PLATFORMS.find(p => p.id === platform), M = MODES.find(m => m.id === mode);
  const base = Math.ceil((P.rate * k) / 100), vipDisc = discountPct ? Math.round(base * discountPct / 100) : 0, disc = applied ? Math.round((base - vipDisc) * PROMOS[applied] / 100) : 0, price = base - vipDisc - disc;
  const bonusPct = volumeBonus(k) + M.extra, bonus = Math.round(k * 1000 * bonusPct / 100), total = k * 1000 + bonus + wheelBonus;
  const unlocked = k >= WHEEL_MIN;
  const applyPrize = pr => { if (pr.coins) setWheelBonus(pr.coins); if (pr.code) { setPromo(pr.code); setApplied(pr.code); setPromoErr(false); } };
  const enough = points >= price, pct = ((k - MIN) / (MAX - MIN)) * 100;

  const commitText = () => { const n = parseInt(text.replace(/\D/g, ""), 10); setK(snap(isNaN(n) ? MIN : n / 1000)); setText(fmt(snap(isNaN(n) ? MIN : n / 1000) * 1000)); };
  const applyPromo = () => { const c = promo.trim().toUpperCase(); if (PROMOS[c] && (!LOCKED_CODES.includes(c) || codes.includes(c))) { setApplied(c); setPromoErr(false); } else { setApplied(null); setPromoErr(!!c); } };
  const buy = () => {
    if (!enough) return onTopUp();
    onCreateOrder({ platform: P.label, platformId: P.id, mode: M.id, modeLabel: M.label, eta: M.eta, coins: k * 1000, bonus, bonusPct, total, promo: applied, discount: disc, vipDiscount: vipDisc, discountLabel, base, price, wheelBonus });
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* mobile: fixed bottom bar with the total */}
      <div className="glass fixed inset-x-0 z-[55] border-x-0 border-b-0 px-4 py-3 lg:hidden" style={{ bottom: "var(--bottom-nav)" }}>
        <div className="mx-auto flex max-w-xl items-center gap-3">
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex items-center gap-1.5 font-display text-xl font-black text-[#F59E0B]"><GoldCoinIcon className="h-5 w-5" /><Num v={fmt(total)} /></div>
            <div className="flex items-center gap-1 text-xs text-slate-400"><PointsIcon className="h-3.5 w-3.5" /><Num v={fmt(price)} /> pts{applied && <span className="ml-1 text-[#10B981]">−{PROMOS[applied]}%</span>}{bonusPct > 0 && <span className="ml-1 text-[#10B981]">+{bonusPct}% bonus</span>}</div>
          </div>
          <button onClick={() => setWheel(unlocked && !spinUsed ? "real" : "demo")} aria-label="Bonus wheel" className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl border ${unlocked && !spinUsed ? "animate-pulse border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]" : "border-white/10 text-slate-400"}`}><Disc3 className="h-5 w-5" /></button>
          <motion.button onClick={buy} whileTap={{ scale: .96 }} className={`h-12 shrink-0 rounded-xl px-5 font-display text-lg font-bold uppercase tracking-wider ${enough ? "bg-[#10B981] text-black shadow-[0_8px_24px_-8px_#10B981]" : "border border-dashed border-[#F59E0B]/50 text-[#F59E0B]"}`}>{enough ? "Create order" : "Top up"}</motion.button>
        </div>
      </div>
      {/* hero strip */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl border border-white/[.06] bg-[#0B0E14] p-6 sm:p-10">
        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#F59E0B]/20 blur-3xl" />
        <div className="absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-[#10B981]/10 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="mb-3 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-[.18em]">
              <span className="flex items-center gap-1.5 rounded-md bg-[#10B981]/15 px-2 py-1 text-[#10B981]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />Online</span>
              <span className="flex items-center gap-1.5 rounded-md bg-white/5 px-2 py-1 text-slate-300"><ShieldCheck className="h-3.5 w-3.5" />Demo currency only</span>
            </div>
            <h1 className="font-display text-[clamp(40px,5.4vw,72px)] font-black uppercase italic leading-[.9]">Coin <span className="bg-gradient-to-r from-[#fde68a] to-[#F59E0B] bg-clip-text text-transparent">Shop</span></h1>
            <p className="mt-3 text-[15px] leading-relaxed text-slate-400">Swap your demo points for coins to open more packs. Pick a platform, choose how much you want and watch the bonus grow with bigger orders.</p>
          </div>
          <div className="relative flex items-end gap-2">
            <Boot className="absolute -left-40 bottom-0 hidden w-44 -rotate-6 drop-shadow-[0_10px_16px_rgba(0,0,0,.6)] md:block" upper="#151A23" accent="#F59E0B" />
            <CoinBundleVisual level={3} className="h-28" /><CoinBundleVisual level={5} className="h-28" />
            <motion.div className="absolute -right-2 -top-10 w-14" animate={{ y: [0, -10, 0], rotate: [0, 20, 0] }} transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}><Ball className="w-full" /></motion.div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          <Step n={1} title="Platform" hint="Rate per 100K coins">
            <div className="grid gap-3 sm:grid-cols-3">
              {PLATFORMS.map(p => {
                const on = p.id === platform, Icon = p.icon;
                return (
                  <motion.button key={p.id} onClick={() => setPlatform(p.id)} whileTap={{ scale: .97 }}
                    className={`relative flex items-center gap-3 overflow-hidden rounded-xl border p-4 text-left transition-colors ${on ? "border-[#F59E0B]/70 bg-[#F59E0B]/[.08]" : "border-white/[.07] bg-[#0B0E14]/60 hover:border-white/20"}`}>
                    {on && <motion.span layoutId="platGlow" className="absolute inset-0 shadow-[inset_0_0_30px_rgba(245,158,11,.25)]" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-lg ${on ? "bg-[#F59E0B] text-black" : "bg-white/5 text-slate-300"}`}><Icon className="h-6 w-6" /></span>
                    <span className="relative min-w-0">
                      <span className="block truncate font-semibold">{p.label}</span>
                      <span className="flex items-center gap-1 text-xs text-slate-400"><PointsIcon className="h-3.5 w-3.5" />{p.rate} pts</span>
                    </span>
                    {on && <Check className="absolute right-3 top-3 h-4 w-4 text-[#F59E0B]" />}
                  </motion.button>
                );
              })}
            </div>
          </Step>

          <Step n={2} title="Delivery">
            <div className="relative grid gap-3 sm:grid-cols-2">
              {MODES.map(m => {
                const on = m.id === mode, Icon = m.icon;
                return (
                  <button key={m.id} onClick={() => setMode(m.id)} className={`relative flex gap-3 rounded-xl border p-4 text-left transition-colors ${on ? "border-[#10B981]/70 bg-[#10B981]/[.07]" : "border-white/[.07] bg-[#0B0E14]/60 hover:border-white/20"}`}>
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${on ? "bg-[#10B981] text-black" : "bg-white/5 text-slate-300"}`}><Icon className="h-5 w-5" /></span>
                    <span>
                      <span className="flex items-center gap-2 font-semibold">{m.label}<span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${on ? "bg-[#10B981] text-black" : "bg-white/10 text-slate-300"}`}>{m.badge}</span></span>
                      <span className="mt-0.5 block text-sm text-slate-400">{m.desc}</span>
                    </span>
                    <span className={`absolute right-4 top-4 h-4 w-4 rounded-full border-2 ${on ? "border-[#10B981] bg-[#10B981] shadow-[0_0_10px_#10B981]" : "border-slate-600"}`} />
                  </button>
                );
              })}
            </div>
          </Step>

          <Step n={3} title="Amount" hint="100K – 10M, step 50K">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0E14] px-3 py-2 focus-within:border-[#F59E0B]/70">
                <GoldCoinIcon className="h-6 w-6" />
                <input value={text} onChange={e => setText(e.target.value.replace(/[^\d,]/g, ""))} onBlur={commitText} onKeyDown={e => e.key === "Enter" && e.currentTarget.blur()}
                  inputMode="numeric" aria-label="Coins amount" className="w-40 bg-transparent font-display text-2xl font-bold tabular-nums outline-none" />
                <span className="text-sm text-slate-500">coins</span>
              </div>
              <div className="font-display text-4xl font-black text-[#F59E0B]"><Num v={kLabel(k)} /></div>
              {volumeBonus(k) > 0 && <motion.span key={volumeBonus(k)} initial={{ scale: .6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-md bg-[#10B981]/15 px-2 py-1 text-xs font-bold uppercase tracking-wider text-[#10B981]">+{volumeBonus(k)}% volume bonus</motion.span>}
            </div>
            <div className="mt-6">
              <input type="range" min={MIN} max={MAX} step={STEP} value={k} onChange={e => setK(+e.target.value)} aria-label="Coins slider" className="gold-range w-full"
                style={{ background: `linear-gradient(90deg, #F59E0B ${pct}%, rgba(255,255,255,.08) ${pct}%)` }} />
              <div className="mt-2 flex justify-between text-[11px] font-semibold text-slate-500">{["100K", "2.5M", "5M", "7.5M", "10M"].map(l => <span key={l}>{l}</span>)}</div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {PRESETS.map(p => {
                const on = p.k === k;
                return (
                  <motion.button key={p.k} onClick={() => setK(p.k)} whileHover={{ y: -4 }} whileTap={{ scale: .96 }}
                    className={`relative flex flex-col items-center rounded-xl border px-2 pb-3 pt-5 transition-colors ${on ? "border-[#F59E0B] bg-[#F59E0B]/[.08] shadow-[0_0_24px_-6px_rgba(245,158,11,.6)]" : "border-white/[.07] bg-[#0B0E14]/60 hover:border-white/20"}`}>
                    {p.badge && <span className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider ${p.hot ? "bg-[#10B981] text-black" : "bg-[#F59E0B] text-black"}`}>{p.badge}</span>}
                    {p.art}
                    <span className="mt-1 font-display text-2xl font-bold">{kLabel(p.k)}</span>
                    <span className="flex items-center gap-1 text-xs text-slate-400"><PointsIcon className="h-3.5 w-3.5" />{fmt(Math.ceil(P.rate * p.k / 100))}</span>
                  </motion.button>
                );
              })}
            </div>
          </Step>
        </div>

        {/* summary */}
        <motion.aside initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .15 }} className="lg:sticky lg:top-28 lg:self-start">
          <div className={`${card} relative overflow-hidden`}>
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#F59E0B] to-transparent" />
            <div className="p-6">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-2xl font-bold uppercase tracking-wide">Order summary</h3>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div key={bundleLevel(k)} initial={{ opacity: 0, scale: .8, y: 6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .9 }} transition={{ duration: .25 }}>
                    <CoinBundleVisual level={bundleLevel(k)} className="h-16" />
                  </motion.div>
                </AnimatePresence>
              </div>
              <dl className="mt-4 space-y-2.5 text-sm">
                {[["Platform", P.label], ["Delivery", M.label], ["Coins", fmt(k * 1000)]].map(([a, b]) => (
                  <div key={a} className="flex justify-between gap-3"><dt className="text-slate-400">{a}</dt><dd className="text-right font-semibold"><Num v={b} /></dd></div>
                ))}
                <div className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-slate-400"><Sparkles className="h-3.5 w-3.5 text-[#10B981]" />Bonus {bonusPct > 0 && `(+${bonusPct}%)`}</dt><dd className="font-semibold text-[#10B981]"><Num v={bonus ? `+${fmt(bonus)}` : "—"} /></dd></div>
                {wheelBonus > 0 && <div className="flex justify-between gap-3"><dt className="flex items-center gap-1.5 text-slate-400"><Disc3 className="h-3.5 w-3.5 text-[#F59E0B]" />Wheel bonus</dt><dd className="font-semibold text-[#F59E0B]">+{fmt(wheelBonus)}</dd></div>}
              </dl>
              <WheelBar k={k} unlocked={unlocked} used={spinUsed} free={freeSpins} onFree={() => setWheel("free")} onSpin={() => setWheel("real")} onDemo={() => setWheel("demo")} />
              <div className="my-4 h-px bg-white/[.07]" />
              <div className="flex items-end justify-between">
                <span className="text-sm text-slate-400">You get</span>
                <span className="flex items-center gap-2 font-display text-3xl font-black text-[#F59E0B]"><GoldCoinIcon className="h-7 w-7" /><Num v={fmt(total)} /></span>
              </div>

              <div className="mt-5">
                <div className={`flex items-center gap-2 rounded-xl border bg-[#0B0E14] px-3 py-1.5 ${applied ? "border-[#10B981]/60" : promoErr ? "border-rose-500/60" : "border-white/10"}`}>
                  <TicketPercent className="h-4 w-4 text-slate-400" />
                  <input value={promo} onChange={e => { setPromo(e.target.value); setPromoErr(false); }} onKeyDown={e => e.key === "Enter" && applyPromo()} placeholder="Promo code" aria-label="Promo code"
                    className="min-w-0 flex-1 bg-transparent py-1.5 text-sm uppercase outline-none placeholder:normal-case placeholder:text-slate-600" />
                  <button onClick={applyPromo} className="rounded-lg bg-white/5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider hover:bg-white/10">Apply</button>
                </div>
                <AnimatePresence>
                  {(applied || promoErr) && (
                    <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className={`mt-1.5 text-xs ${applied ? "text-[#10B981]" : "text-rose-400"}`}>
                      {applied ? `${applied} applied: −${PROMOS[applied]}% on the price` : "This code doesn't exist. Try START."}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-5 space-y-1.5 text-sm">
                {vipDisc > 0 && <div className="flex justify-between text-amber-300"><span>{discountLabel}</span><span>−{fmt(vipDisc)} pts ({discountPct}%)</span></div>}
                {(applied || vipDisc > 0) && <div className="flex justify-between text-slate-400"><span>Price</span><span className="line-through">{fmt(base)} pts</span></div>}
                {applied && <div className="flex justify-between text-[#10B981]"><span>Promo {applied}</span><span>−{fmt(disc)} pts</span></div>}
                <div className="flex items-end justify-between">
                  <span className="text-slate-400">Total</span>
                  <span className="flex items-center gap-2 font-display text-4xl font-black"><PointsIcon className="h-7 w-7" /><Num v={fmt(price)} /></span>
                </div>
                <div className="flex justify-between text-xs text-slate-500"><span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Delivery {M.eta}</span><span>Balance {fmt(points)} pts</span></div>
              </div>

              <motion.button onClick={buy} whileTap={{ scale: .97 }}
                className={`relative mt-5 flex h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-xl font-display text-xl font-bold uppercase tracking-[.14em] transition ${enough ? "bg-[#10B981] text-black shadow-[0_12px_36px_-12px_#10B981] hover:brightness-110" : "border border-dashed border-[#F59E0B]/50 bg-[#F59E0B]/[.06] text-[#F59E0B]"}`}>
                {enough && <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/50 to-transparent" />}
                <span className="relative">{enough ? "Create order" : "Not enough points · Top up"}</span>
              </motion.button>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />Simulator only. Points and coins are free demo currency with no real value and can't be bought or cashed out.</p>
            </div>
          </div>
        </motion.aside>
      </div>
      <WheelModal open={!!wheel} demo={wheel === "demo"} onClose={() => setWheel(null)}
        onSpun={() => { if (wheel === "real") setSpinUsed(true); if (wheel === "free") onUseFreeSpin?.(); }} onApply={applyPrize} />
    </div>
  );
}

function WheelBar({ k, unlocked, used, free = 0, onFree, onSpin, onDemo }) {
  const pct = Math.min(100, (k / WHEEL_MIN) * 100);
  return (
    <div className="mt-4 rounded-xl border border-[#F59E0B]/25 bg-gradient-to-br from-[#F59E0B]/[.08] to-transparent p-3">
      <div className="flex items-center gap-2 text-xs font-semibold">
        {unlocked ? <Disc3 className="h-4 w-4 animate-spin-slower text-[#F59E0B]" /> : <Lock className="h-3.5 w-3.5 text-slate-400" />}
        <span className={unlocked ? "text-[#fcd34d]" : "text-slate-300"}>{unlocked ? (used ? "Bonus wheel used for this order" : "Bonus wheel unlocked!") : `Add ${fmt(WHEEL_MIN - k)}K more coins to unlock the Bonus Wheel`}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[.07]">
        <motion.div className="h-full rounded-full bg-gradient-to-r from-[#b45309] via-[#F59E0B] to-[#fde68a]" animate={{ width: `${pct}%` }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
      </div>
      <div className="mt-3 flex gap-2">
        {unlocked && !used && <button onClick={onSpin} className="relative flex-1 rounded-lg bg-gradient-to-r from-[#fde68a] to-[#F59E0B] py-2 text-xs font-black uppercase tracking-wider text-black active:scale-[.97]">
          <motion.span className="pointer-events-none absolute inset-0 rounded-lg border-2 border-[#F59E0B]" style={{ willChange: "transform, opacity" }} animate={{ scale: [1, 1.12], opacity: [.8, 0] }} transition={{ repeat: Infinity, duration: 1.4, ease: "easeOut" }} />
          <span className="relative">Spin the bonus wheel</span></button>}
        {free > 0 && <button onClick={onFree} className="flex-1 rounded-lg bg-gradient-to-r from-violet-300 to-fuchsia-400 py-2 text-xs font-black uppercase tracking-wider text-black">Free spin · {free} left</button>}
        <button onClick={onDemo} className={`${unlocked && !used ? "" : "flex-1"} rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-white/5`}>Test spin (demo)</button>
      </div>
    </div>
  );
}
