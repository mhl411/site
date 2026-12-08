// Card Upgrader Lab: stake a club card and/or coins, pick a pricier target card, and spin a
// "Football Reactor" for it. Honest outcome-first round: the chance shown is the
// exact chance resolveGameRound uses, and the needle's stop angle is decided before it spins.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, animate as fmAnimate } from "framer-motion";
import { Wand2, Coins, Shirt, Search, X, ArrowLeftRight, ArrowRight, Sparkles, ShieldQuestion, Check, Zap, ShieldCheck } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { PlayButton, TopUpButton } from "./ArcadeButton.jsx";
import { CoinIcon } from "./Icons.jsx";
import { emitActivity } from "./Engage.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { RARITY } from "../players.js";
import { sellValue, livePool } from "../odds.js";
import { ARCADE_ECONOMY_CONFIG, resolveGameRound } from "../arcadeEconomy.js";
import { useMedia } from "../ui/hooks.js";
import DB from "../db/players.json";

// CS2-upgrader rules: a target must cost at least +15% over the stake (no downgrades), the
// shown chance is clamped to a sane 1-80% band, and a target whose true chance would fall below
// 1% is simply unreachable at this stake and dropped from the list rather than shown at a
// dishonest floor.
const MIN_UPGRADE_RATIO = 1.15;
const CHANCE_MIN = 0.01, CHANCE_MAX = 0.80;
const COIN_PRESETS = [10000, 25000, 50000, 100000, 250000];
const RARITY_FILTERS = [
  { id: "all", label: "All" },
  { id: "gold", label: "Gold", test: p => p.tier === "gold" },
  { id: "eliteGold", label: "Elite", test: p => p.tier === "eliteGold" },
  { id: "star", label: "Star of the Week", test: p => p.tier === "star" || p.tier === "weekly" },
  { id: "icon", label: "ICON", test: p => p.tier === "legend" || p.icon },
];
const MULT_FILTERS = [
  { id: "x1.5", label: "x1.5", lo: 1.3, hi: 1.8 },
  { id: "x2", label: "x2", lo: 1.8, hi: 2.5 },
  { id: "x5", label: "x5", lo: 4.5, hi: 6 },
  { id: "x10", label: "x10", lo: 9, hi: 12 },
  { id: "icon", label: "ICON", icon: true },
];
const short = n => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : `${n}`);
// cinematic slowdown: fast launch, long drifting stop over the last 2 of 5 laps
const SPIN_EASE = [0.12, 0.85, 0.22, 1];
const SPIN_LAPS = 1800; // 5 full rotations before the final resting angle

function targetCatalog() {
  const src = livePool() || DB;
  return src.map(p => ({ ...p, _price: sellValue(p) }));
}

// ---- Reactor geometry helpers ----
const polar = (cx, cy, r, deg) => { const a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const arcPath = (cx, cy, r, start, end) => {
  const [x1, y1] = polar(cx, cy, r, start), [x2, y2] = polar(cx, cy, r, end);
  const large = (((end - start) % 360) + 360) % 360 > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
};
const pentagon = (cx, cy, r, rot) => Array.from({ length: 5 }, (_, i) => polar(cx, cy, r, rot + i * 72)).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

// ---- Football Reactor: carbon bezel + radar ticks + pitch geometry + glowing arc + laser needle ----
function Reactor({ chance, mult, rollMode, ready, outcome, rotTarget, rotDuration, onUpdate, onComplete, onFlashRef, compact }) {
  const pct = Math.round(chance * 1000) / 10;
  const arcDeg = ready ? chance * 360 : 0;
  const start = rollMode === "under" ? 0 : 360 - arcDeg;
  const end = rollMode === "under" ? arcDeg : 360;
  const d = ready ? arcPath(150, 150, 108, start, end) : null;
  const lowOdds = chance < 0.15;

  // Drive the pointer's rotation by writing the SVG `transform` attribute directly instead of a
  // CSS transform: Framer Motion's CSS path computes transform-origin from the rotating element's
  // own bounding box, which for an off-centre triangle pivots it around its own middle (spinning
  // in place) instead of around the drum's centre. The SVG attribute's `rotate(angle cx cy)` form
  // takes an explicit pivot point, so it's immune to that. fmAnimate still drives the tween/easing;
  // we just apply its output ourselves.
  const pointerRef = useRef(null);
  useEffect(() => {
    const controls = fmAnimate(0, rotTarget, {
      duration: rotDuration,
      ease: SPIN_EASE,
      onUpdate: v => {
        if (pointerRef.current) pointerRef.current.setAttribute("transform", `rotate(${v} 150 150)`);
        onUpdate?.({ rotate: v });
      },
      onComplete: () => onComplete?.(),
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rotTarget, rotDuration]);

  // Remember the last round's numbers so the dial can show them again once the WON/LOST flash
  // ends, even though the target (and so `ready`) is already cleared by then.
  const lastRef = useRef({ pct, mult });
  if (ready) lastRef.current = { pct, mult };
  const shownPct = ready ? pct : lastRef.current.pct;
  const shownMult = ready ? mult : lastRef.current.mult;

  // WON/LOST only flashes for 2s, then the dial goes back to showing the percentage/multiplier.
  const [flashing, setFlashing] = useState(false);
  useEffect(() => {
    if (!outcome) { setFlashing(false); return undefined; }
    setFlashing(true);
    const t = setTimeout(() => setFlashing(false), 2000);
    return () => clearTimeout(t);
  }, [outcome]);

  return (
    <div className={compact ? "relative mx-auto grid place-items-center" : "relative mx-auto grid h-[260px] w-[260px] place-items-center sm:h-[300px] sm:w-[300px]"}
      style={compact ? { width: 185, height: 185 } : undefined}>
      <div ref={onFlashRef} className="pointer-events-none absolute inset-0 rounded-full opacity-0" style={{ background: "radial-gradient(closest-side, rgba(255,255,255,.55), transparent 70%)" }} />
      <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <radialGradient id="cuBezel" cx="50%" cy="38%" r="65%">
            <stop offset="0" stopColor="#30333d" /><stop offset=".55" stopColor="#15171d" /><stop offset="1" stopColor="#07080b" />
          </radialGradient>
          <radialGradient id="cuCore" cx="50%" cy="46%" r="60%"><stop offset="0" stopColor="#1b2030" /><stop offset="1" stopColor="#05060a" /></radialGradient>
          <filter id="cuGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="cuGlowSoft" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="2.4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id="cuGlowWhite" x="-100%" y="-100%" width="300%" height="300%">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#ffffff" floodOpacity="0.95" />
          </filter>
        </defs>

        {/* carbon bezel */}
        <circle cx="150" cy="150" r="144" fill="none" stroke="url(#cuBezel)" strokeWidth="16" />
        <circle cx="150" cy="150" r="144" fill="none" stroke="#000" strokeOpacity=".5" strokeWidth="1.5" />
        <circle cx="150" cy="150" r="136" fill="none" stroke="#fff" strokeOpacity=".06" strokeWidth="1" />

        {/* 36 radar ticks, 12 pulsing mini-indicators, outside the progress track */}
        {Array.from({ length: 36 }, (_, i) => {
          const deg = i * 10, big = i % 3 === 0;
          const [x1, y1] = polar(150, 150, big ? 126 : 130, deg), [x2, y2] = polar(150, 150, 134, deg);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={big ? "#F59E0B" : "#4b5160"} strokeOpacity={big ? 0.85 : 0.5} strokeWidth={big ? 2 : 1} />;
        })}

        {/* pitch geometry inside the drum */}
        <circle cx="150" cy="150" r="95" fill="url(#cuCore)" />
        <circle cx="150" cy="150" r="66" fill="none" stroke="#fff" strokeOpacity=".09" strokeWidth="1.5" />
        <circle cx="150" cy="150" r="1.8" fill="#fff" opacity=".2" />
        {[0, 120, 240].map(rot0 => <polygon key={rot0} points={pentagon(150, 150, 42, rot0)} fill="none" stroke="#10B981" strokeOpacity=".16" strokeWidth="1" />)}

        {/* progress track: dark inactive ring, with the win-zone arc drawn bright over it */}
        <circle cx="150" cy="150" r="108" fill="none" stroke="#1E293B" strokeWidth="18" />
        {d && (<>
          <path id="cuArcPath" d={d} fill="none" stroke={lowOdds ? "#F59E0B" : "#10B981"} strokeWidth="18" strokeLinecap="round" filter="url(#cuGlow)" />
          <circle r="4.2" fill="#fff" filter="url(#cuGlowSoft)">
            <animateMotion dur="2.1s" repeatCount="indefinite"><mpath href="#cuArcPath" /></animateMotion>
          </circle>
        </>)}

        {/* outer-rail pointer: a bold neon-white triangle riding just outside the progress track,
            tip pointing straight in toward the centre so it reads exactly where it lands on the
            arc. One rotating group pivoting exactly on the drum's centre. */}
        <g ref={pointerRef}>
          <polygon points="139.6,18.4 160.4,18.4 150,37" fill="#ffffff" filter="url(#cuGlowWhite)" />
        </g>
      </svg>

      {/* fixed, never-rotating glass readout: chance + multiplier, with a brief WON/LOST flash */}
      <div className={compact ? "relative z-20 grid h-16 w-16 place-items-center rounded-full border border-white/10 bg-black/65 text-center shadow-[0_0_18px_rgba(0,0,0,.6)] backdrop-blur-sm" : "relative z-20 grid h-28 w-28 place-items-center rounded-full border border-white/10 bg-black/65 text-center shadow-[0_0_30px_rgba(0,0,0,.65)] backdrop-blur-sm sm:h-32 sm:w-32"}>
        <div>
          <div className={compact ? "font-display text-lg font-black italic leading-none text-white" : "font-display text-3xl font-black italic leading-none text-white sm:text-4xl"} style={{ color: flashing ? (outcome === "success" ? "#19f5a6" : "#f43f5e") : undefined, textShadow: flashing ? "0 0 22px currentColor" : "0 0 18px rgba(16,185,129,.35)" }}>
            {flashing ? (outcome === "success" ? "WON" : "LOST") : (ready || lastRef.current.mult) ? `${shownPct.toFixed(2)}%` : "—"}
          </div>
          {!flashing && <div className={compact ? "mt-0.5 text-[6.5px] font-semibold uppercase tracking-[.15em] text-slate-400" : "mt-0.5 text-[9px] font-semibold uppercase tracking-[.2em] text-slate-400"}>chance</div>}
          <div className={compact ? "mt-0.5 text-[10px] font-bold text-amber-200" : "mt-1 text-xs font-bold text-amber-200"}>x{shownMult ? shownMult.toFixed(2) : "—"}</div>
        </div>
      </div>
    </div>
  );
}

// ---- holographic pedestal for the left (input) / right (target) slot ----
function Pedestal({ label, tone, children, empty }) {
  const c = tone === "gold" ? "#F59E0B" : "#10B981";
  return (
    <div className="relative flex flex-col items-center">
      <div className="text-[10px] font-semibold uppercase tracking-[.25em] text-slate-500">{label}</div>
      <div className="relative mt-2 grid h-36 w-28 place-items-center">
        <div className="pointer-events-none absolute inset-0 rounded-full opacity-70 blur-xl" style={{ background: `radial-gradient(closest-side, ${c}55, transparent 70%)` }} />
        {children}
      </div>
      <div className="relative -mt-1 h-2 w-24 rounded-[50%] opacity-80" style={{ background: `radial-gradient(closest-side, ${c}aa, transparent 75%)` }} />
      <div className="h-[2px] w-16 rounded-full" style={{ background: `linear-gradient(90deg, transparent, ${c}, transparent)` }} />
      {empty && <div className="pointer-events-none absolute inset-0 grid place-items-center text-slate-600"><ShieldQuestion className="h-9 w-9" /></div>}
    </div>
  );
}

// energy particles flowing from a pedestal toward the reactor (or back out on success)
function EnergyFlow({ side, active }) {
  if (!active) return null;
  const x2 = side === "left" ? 92 : 8;
  return (
    <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="pointer-events-none absolute inset-y-1/2 h-6 w-full -translate-y-1/2 overflow-visible">
      <defs><linearGradient id={`efg-${side}`} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stopColor="#10B981" stopOpacity={side === "left" ? 0.1 : 0.9} />
        <stop offset="1" stopColor="#F59E0B" stopOpacity={side === "left" ? 0.9 : 0.1} />
      </linearGradient></defs>
      {[0, 1, 2].map(i => (
        <circle key={i} r="2.1" fill={`url(#efg-${side})`}>
          <animateMotion dur="1.1s" begin={`${i * 0.32}s`} repeatCount="indefinite" path={side === "left" ? "M8,12 L92,12" : "M92,12 L8,12"} />
        </circle>
      ))}
      <line x1={side === "left" ? 8 : 92} y1="12" x2={x2} y2="12" stroke={`url(#efg-${side})`} strokeWidth="1.2" opacity=".5" />
    </svg>
  );
}

// ---- full-card target tile for the showcase grid ----
function TargetTile({ p, chance, selected, onClick, w = 140 }) {
  const t = RARITY[p.icon ? "legend" : p.tier] || RARITY.gold;
  return (
    <button onClick={onClick} aria-pressed={selected}
      className="group relative flex flex-col items-center rounded-xl p-1.5 transition-transform hover:-translate-y-1"
      style={{ boxShadow: selected ? `0 0 0 2px ${t.light}, 0 10px 26px -10px ${t.light}` : undefined, background: selected ? `${t.light}14` : undefined }}>
      <div className="relative">
        <PlayerCard p={p} w={w} glow={false} />
        {selected && <div className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-white text-black shadow"><Check className="h-4 w-4" strokeWidth={3} /></div>}
      </div>
      <div className="mt-1 flex w-full items-center justify-between rounded-md bg-black/50 px-1.5 py-1 text-[10px]">
        <span className="font-bold text-amber-200">{short(p._price)}</span>
        {chance != null && <span className="font-bold" style={{ color: chance >= 0.5 ? "#19f5a6" : chance >= 0.25 ? "#fcd34d" : "#f43f5e" }}>{(chance * 100).toFixed(1)}%</span>}
      </div>
    </button>
  );
}

// ---- a handful of gold sparks bursting out from behind the won card, WAAPI-driven (no per-frame
// React state), matching the project's established compositor-friendly-animation rule ----
function Sparks({ color }) {
  const specs = useMemo(() => Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const d = 90 + Math.random() * 70;
    return { id: i, x: Math.cos(a) * d, y: Math.sin(a) * d, delay: Math.random() * 0.25, size: 3 + Math.random() * 3 };
  }), []);
  const ref = el => {
    if (!el || !el.animate) return;
    specs.forEach((s, i) => {
      const node = el.children[i]; if (!node) return;
      node.animate(
        [{ transform: "translate(0,0) scale(0)", opacity: 0 }, { transform: `translate(${s.x * 0.4}px,${s.y * 0.4}px) scale(1)`, opacity: 1, offset: .35 }, { transform: `translate(${s.x}px,${s.y}px) scale(.3)`, opacity: 0 }],
        { duration: 900, delay: s.delay * 1000, easing: "cubic-bezier(.2,.8,.3,1)", fill: "forwards" }
      );
    });
  };
  return (
    <div ref={ref} className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0">
      {specs.map(s => (
        <span key={s.id} className="absolute rounded-full" style={{ width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2, background: color, boxShadow: `0 0 6px ${color}` }} />
      ))}
    </div>
  );
}

// ---- reward modal: appears the instant the pointer lands in the green zone on a win. Closeable
// only via its own buttons (no backdrop click) so a winning card can never be lost by accident. ----
function UpgradeSuccessModal({ card, canContinue, sellPrice, onSendToClub, onContinue, onQuickSell }) {
  const t = RARITY[card.icon ? "legend" : card.tier] || RARITY.gold;
  // Lock page scroll while the reward is up, and render into document.body via a portal so a
  // `fixed` position is always relative to the viewport, never clipped or offset by an ancestor
  // with its own transform (several Framer Motion wrappers upstream have one).
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      <motion.div className="fixed inset-0 z-[90] flex items-center justify-center p-4 backdrop-blur-md"
        style={{ background: "rgba(0,0,0,.75)" }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div
          initial={{ opacity: 0, scale: .75, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .8, y: 20 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="relative flex w-full max-w-sm flex-col items-center rounded-2xl border p-5 text-center"
          style={{ borderColor: `${t.light}55`, background: "linear-gradient(180deg,#141821,#0a0c12)", boxShadow: `0 0 0 1px ${t.light}33, 0 0 60px -10px ${t.glow || t.light}` }}>
          <Sparks color={t.glow || t.light} />

          <div className="relative z-10 mb-3 flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-black uppercase tracking-[.15em]"
            style={{ borderColor: `${t.light}66`, background: `${t.light}1a`, color: t.light }}>
            <Check className="h-3.5 w-3.5" strokeWidth={3} /> Upgrade success!
          </div>

          <div className="relative z-10">
            <PlayerCard p={card} w={168} glow />
          </div>

          <div className="relative z-10 mt-4 flex w-full flex-col gap-2">
            <button onClick={onSendToClub}
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-black uppercase tracking-wide text-black shadow-[0_8px_24px_-8px_rgba(16,185,129,.7)] transition hover:bg-emerald-400">
              <ShieldCheck className="h-4 w-4" /> Send to My Club
            </button>
            <button onClick={onContinue} disabled={!canContinue}
              className="flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-black uppercase tracking-wide transition disabled:cursor-not-allowed disabled:opacity-35"
              style={{ borderColor: "#a855f766", background: "linear-gradient(90deg,#7c3aed33,#f59e0b26)", color: "#e9d5ff" }}>
              <Zap className="h-4 w-4 text-amber-300" /> Continue upgrading this card
            </button>
            <button onClick={onQuickSell}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm font-black uppercase tracking-wide text-slate-200 transition hover:bg-black/60">
              <CoinIcon className="h-4 w-4 text-amber-300" /> Quick sell for {short(sellPrice)} coins
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body,
  );
}

export default function CardUpgrader({ coins, history = [], players = [], protectedIds = [], excludeUids, onSpend, onTakeCard, onGiveCard, onWin, onRecord, onAddDemo, onBusy }) {
  const prot = useMemo(() => new Set(protectedIds), [protectedIds]);
  const excl = useMemo(() => new Set(excludeUids || []), [excludeUids]);
  const eligible = useMemo(() => players.filter(p => !prot.has(p.uid) && !excl.has(p.uid)).sort((a, b) => b.rating - a.rating), [players, prot, excl]);

  const [tab, setTab] = useState(eligible.length ? "card" : "coins");
  const [cardUid, setCardUid] = useState(null);
  const [coinSlider, setCoinSlider] = useState(0);
  const [rollMode, setRollMode] = useState("under");
  const [query, setQuery] = useState(""), [rarityF, setRarityF] = useState("all"), [multF, setMultF] = useState(null);
  const [targetPid, setTargetPid] = useState(null);
  const [spinning, setSpinning] = useState(false), [outcome, setOutcome] = useState(null);
  const [ripple, setRipple] = useState(0);
  // The dial must keep showing the exact chance/arc the round was actually decided on, even
  // though `start()` clears the input card/target right away (so inputValue/target, and so
  // chance/mult/ready, go to 0 immediately) — otherwise the arc vanishes the instant you press
  // Upgrade, before the pointer even starts moving.
  const [lockedRound, setLockedRound] = useState(null);
  const [rotTarget, setRotTarget] = useState(0), [rotDuration, setRotDuration] = useState(0);
  // A card just won, held here (not yet added to the club) while its reward modal is open, and a
  // card staged as this round's input by "Continue upgrading this card" — never actually owned,
  // so start() must not try to take it out of the club.
  const [wonCard, setWonCard] = useState(null);
  const [virtualCard, setVirtualCard] = useState(null);
  // Mobile-only "Single-Screen Cockpit" layout (<lg): which half of the segmented control is
  // showing, and whether the spin plays at its normal cinematic length or a quick one. Both are
  // no-ops on desktop, which keeps its own always-visible 3-column layout (see the render below).
  const [mobileStep, setMobileStep] = useState("stake");
  const [fastSpin, setFastSpin] = useState(false);
  const flashRef = useRef(null), flashRefMobile = useRef(null), edgeRef = useRef(0), crossRef = useRef(0), resettingRef = useRef(false), pendingRef = useRef(null);
  // Only the Reactor instance that's actually visible for the current viewport width is mounted
  // (see the two <Reactor> call sites below) — both the mobile cockpit and the desktop 3-column
  // layout exist in the DOM at the same breakpoint boundary, and running two full "Football
  // Reactor" tweens (each writing an SVG transform attribute every animation frame) at once was
  // real, measurable extra main-thread work on top of an already-heavy screen (60 target-card
  // tiles, large eligible-card grids) — on a slow device this could starve requestAnimationFrame
  // enough that the VISIBLE needle's updates get dropped, making the spin look frozen/instant
  // even though the round still resolves correctly on its own clock. Unmounting the invisible
  // one removes its tween entirely instead of just hiding it with CSS.
  const isDesktop = useMedia("(min-width: 1024px)");

  const inputCard = virtualCard || (cardUid ? eligible.find(p => p.uid === cardUid) : null);
  const inputCardValue = inputCard ? sellValue(inputCard) : 0;
  const coinPart = coinSlider;
  const inputValue = inputCardValue + coinPart;

  const catalog = useMemo(() => targetCatalog(), []);
  const maxCatalogPrice = useMemo(() => catalog.reduce((a, p) => Math.max(a, p._price), 0), [catalog]);
  const target = targetPid ? catalog.find(p => p.pid === targetPid) : null;
  const targetValue = target ? target._price : 0;

  // A target is only reachable when it costs at least +15% over the stake (no downgrades) and
  // its true, unclamped chance is still at least 1% — below that it's just not a real option.
  const rawChanceFor = (price, value = inputValue) => value > 0 && price > 0 ? (value / price) * ARCADE_ECONOMY_CONFIG.targetRtp : 0;
  const isReachable = (price, value = inputValue) => value > 0 && price >= value * MIN_UPGRADE_RATIO && rawChanceFor(price, value) >= CHANCE_MIN;

  // Auto-drop the selected target the instant it stops being a valid upgrade for the current
  // stake (e.g. the player just swapped in a pricier input card) — never let a stale downgrade
  // keep showing in the Reactor.
  useEffect(() => {
    if (target && inputValue > 0 && !isReachable(targetValue)) setTargetPid(null);
  }, [inputValue, target, targetValue]);

  const rawChance = rawChanceFor(targetValue);
  const chance = Math.max(CHANCE_MIN, Math.min(CHANCE_MAX, rawChance || 0));
  const mult = inputValue > 0 ? targetValue / inputValue : 0;
  const ready = !!target && inputValue > 0;

  // No real target exists at all for this stake (it's already at or above the most expensive
  // card in the game) — a maxed-out input, not just an empty filter result.
  const maxedOut = inputValue > 0 && inputValue * MIN_UPGRADE_RATIO > maxCatalogPrice;

  const filtered = useMemo(() => {
    let list = inputValue > 0 ? catalog.filter(p => isReachable(p._price)) : [];
    if (query.trim()) { const q = query.trim().toLowerCase(); list = list.filter(p => p.name.toLowerCase().includes(q)); }
    const rf = RARITY_FILTERS.find(r => r.id === rarityF);
    if (rf?.test) list = list.filter(rf.test);
    if (multF) {
      const mf = MULT_FILTERS.find(m => m.id === multF);
      if (mf?.icon) list = list.filter(p => p.tier === "legend" || p.icon);
      else if (mf) list = list.filter(p => p._price >= inputValue * mf.lo && p._price <= inputValue * mf.hi);
    }
    return list.sort((a, b) => a._price - b._price).slice(0, 60);
  }, [catalog, query, rarityF, multF, inputValue]);

  // A quick-filter button is only usable when the current stake actually reaches that band.
  const multDisabled = useMemo(() => {
    const out = {};
    for (const mf of MULT_FILTERS) {
      out[mf.id] = inputValue <= 0 || !catalog.some(p => mf.icon
        ? (p.tier === "legend" || p.icon) && isReachable(p._price)
        : isReachable(p._price) && p._price >= inputValue * mf.lo && p._price <= inputValue * mf.hi);
    }
    return out;
  }, [catalog, inputValue]);

  const canStart = !spinning && target && inputValue > 0 && coinPart <= coins && !(tab === "card" && !inputCard);
  // While a round is spinning, or its WON/LOST flash is still showing, the dial shows the locked
  // numbers the outcome was actually decided on instead of the live (now-cleared) input/target.
  const showLocked = (spinning || outcome !== null) && lockedRound;
  const reactorChance = showLocked ? lockedRound.chance : chance;
  const reactorMult = showLocked ? lockedRound.mult : mult;
  const reactorRollMode = showLocked ? lockedRound.rollMode : rollMode;
  const reactorReady = showLocked ? true : ready;
  const recent = history.filter(h => h.game === "upgrade").slice(0, 6);

  // Flashes whichever Reactor(s) are actually mounted — the desktop and mobile layouts each render
  // their own Reactor instance (only one is ever visible at a time via CSS), so both refs are kept
  // in sync and need their own flash.
  const flash = () => {
    [flashRef, flashRefMobile].forEach(r => { if (r.current && r.current.animate) r.current.animate([{ opacity: 0 }, { opacity: .85 }, { opacity: 0 }], { duration: 260, easing: "ease-out" }); });
  };

  // called on every frame of the real spin only (the instant reset-to-0 jump is skipped via resettingRef)
  const handleUpdate = latest => {
    if (resettingRef.current) return;
    const v = latest.rotate ?? 0;
    const n = Math.floor((v - edgeRef.current) / 360);
    if (n !== crossRef.current) { crossRef.current = n; flash(); }
  };
  // fires once per animate() cycle — including the instant snap back to 0deg, which we ignore
  const handleComplete = () => {
    if (resettingRef.current) return;
    const p = pendingRef.current; if (!p) return;
    pendingRef.current = null;
    startingRef.current = false;
    setSpinning(false);
    onBusy?.(false);
    setOutcome(p.res.success ? "success" : "fail");
    if (p.res.success) {
      // hold the win here instead of handing it to the club right away — the reward modal lets
      // the player send it to the club, stake it again, or quick-sell it instead
      setWonCard(p.target);
      sfx.crowd(); sfx.fanfare(p.mult >= 5);
    } else sfx.lose();
    onRecord({ game: "upgrade", stake: Math.round(p.inputValue), score: `${p.target.rating} ${p.target.name} · ${(p.chance * 100).toFixed(1)}% · ${p.res.success ? "SUCCESS" : "FAIL"}`, mult: p.res.success ? p.mult : 0, payout: p.res.success ? Math.round(p.targetValue) : 0, at: Date.now() });
    setTargetPid(null);
  };

  // Guards against a fast double-tap/double-click firing start() twice in the same React batch,
  // before `spinning` state (and so `canStart`) has actually updated — without this, the second
  // call would re-reset the needle to 0deg mid-spin (resettingRef flips back to true) and relaunch
  // its own reset-then-spin sequence on top of the first, which can leave the needle looking stuck
  // or jump straight to the result with no visible spin.
  const startingRef = useRef(false);
  const start = async () => {
    if (!canStart || startingRef.current) return;
    startingRef.current = true;
    setOutcome(null);
    setLockedRound({ chance, mult, rollMode });
    setRipple(r => r + 1);
    const card = inputCard, coinSpend = coinPart;
    if (card && !virtualCard) onTakeCard(card.uid);
    if (coinSpend > 0) onSpend(coinSpend);
    setCardUid(null);
    setVirtualCard(null);
    onBusy?.(true);
    sfx.whistle();
    const res = await resolveGameRound("upgrade", 0, { chance });
    const arc = chance * 360;
    // the final resting angle, inside the honest zone on a win and outside it on a loss
    const angle = rollMode === "under"
      ? (res.success ? Math.random() * arc : arc + Math.random() * (360 - arc))
      : (res.success ? (360 - arc) + Math.random() * arc : Math.random() * (360 - arc));
    edgeRef.current = rollMode === "under" ? arc : 360 - arc;
    crossRef.current = 0;
    pendingRef.current = { res, target, mult, inputValue, targetValue, chance };
    setSpinning(true);
    // snap the needle back to 0deg with no transition, then — once that paints — launch the real
    // 5-lap cinematic spin, so the player always sees the whole orbit from a clean start
    resettingRef.current = true;
    setRotDuration(0);
    setRotTarget(0);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      resettingRef.current = false;
      setRotDuration(fastSpin ? 1.6 : 4.5);
      setRotTarget(SPIN_LAPS + angle);
    }));
  };

  // the cheapest reachable card still above the given card's own value — null once it's already
  // the priciest thing in the whole catalog, which disables "Continue upgrading this card"
  const nextTargetFor = card => {
    const val = sellValue(card);
    return catalog.filter(p => p.pid !== card.pid && p._price >= val * MIN_UPGRADE_RATIO && rawChanceFor(p._price, val) >= CHANCE_MIN)
      .sort((a, b) => a._price - b._price)[0] || null;
  };

  const sendWonToClub = () => {
    if (!wonCard) return;
    const { _price, ...tCard } = wonCard;
    onGiveCard({ ...tCard, uid: `upg${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, clubOnly: true, upgraded: true });
    setWonCard(null);
  };

  const continueWithWon = () => {
    if (!wonCard) return;
    const next = nextTargetFor(wonCard);
    if (!next) return;
    const { _price, ...card } = wonCard;
    setVirtualCard(card);
    setTab("card");
    setCoinSlider(0);
    setTargetPid(next.pid);
    setWonCard(null);
  };

  const quickSellWon = () => {
    if (!wonCard) return;
    const price = Math.round(wonCard._price ?? sellValue(wonCard));
    onWin?.(price);
    emitActivity({ kind: "arcade", text: `Quick-sold ${wonCard.rating} ${wonCard.name} for ${fmt(price)} coins.` });
    sfx.coin();
    setWonCard(null);
  };

  return (
    <>
    {/* ======================================================================================
        Mobile Single-Screen Cockpit (<lg): the whole round fits on one screen, no long scroll —
        a duel row up top, a compact wheel + the main action in the middle, and a 2-tab segmented
        control below switching between picking the stake and picking the target instead of
        stacking two long card lists one under the other. Desktop keeps its own always-visible
        3-column layout further down, completely separate markup (two Reactor instances exist in
        the DOM at once; only one is ever visible, see the `compact`/flashRefMobile wiring above). */}
    <section className="lg:hidden">
      {/* 1. duel row: stake vs target, one row, a multiplier badge where they meet */}
      <div className="relative mb-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setMobileStep("stake")}
          className="flex h-28 items-center gap-2 rounded-xl border border-emerald-400/25 bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-2 text-left">
          {inputCard || coinPart > 0 ? (
            <>
              {inputCard ? <PlayerCard p={inputCard} w={44} glow={false} /> : <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-black/40"><CoinIcon className="h-6 w-6 text-amber-300" /></div>}
              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Your stake</div>
                <div className="truncate text-[11px] font-bold text-white">{inputCard ? inputCard.name : "Coins"}</div>
                <div className="text-[11px] font-bold text-amber-200">{short(inputValue)}</div>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-col items-center justify-center gap-1 text-slate-500">
              <Shirt className="h-5 w-5" /><span className="text-[11px] font-bold">Pick stake</span>
            </div>
          )}
        </button>
        <button type="button" onClick={() => setMobileStep("target")}
          className="flex h-28 items-center gap-2 rounded-xl border border-amber-400/25 bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-2 text-left">
          {target ? (
            <>
              <PlayerCard p={target} w={44} glow={false} />
              <div className="min-w-0 flex-1">
                <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Target</div>
                <div className="truncate text-[11px] font-bold text-white">{target.name}</div>
                <div className="text-[11px] font-bold text-amber-200">{short(targetValue)}</div>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-col items-center justify-center gap-1 text-slate-500">
              <ShieldQuestion className="h-5 w-5" /><span className="text-[11px] font-bold">Pick target</span>
            </div>
          )}
        </button>
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
          <div className="flex items-center gap-1 rounded-full border border-white/15 bg-black/85 px-2 py-1 text-[11px] font-black text-emerald-300 shadow-[0_0_14px_rgba(0,0,0,.6)]">
            <ArrowLeftRight className="h-3 w-3" />{mult > 0 ? `x${mult.toFixed(2)}` : "—"}
          </div>
        </div>
      </div>

      {/* 2. compact wheel + the main action, both in the first screen */}
      <div className="mb-3 flex flex-col items-center gap-3 rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#07080c] p-3">
        {!isDesktop && <Reactor compact chance={reactorChance} mult={reactorMult} rollMode={reactorRollMode} ready={reactorReady} outcome={outcome}
          rotTarget={rotTarget} rotDuration={rotDuration} onUpdate={handleUpdate} onComplete={handleComplete} onFlashRef={flashRefMobile} />}
        <div className="flex w-full items-center gap-2">
          {spinning ? (
            <button disabled className="h-12 flex-1 rounded-xl bg-white/5 text-xs font-black uppercase tracking-wide text-slate-500">Spinning…</button>
          ) : !target || inputValue <= 0 ? (
            <button disabled className="h-12 flex-1 rounded-xl border border-dashed border-white/15 text-[11px] font-black uppercase tracking-wide text-slate-500">Pick a stake &amp; target</button>
          ) : coins < coinPart ? (
            <button onClick={onAddDemo} className="h-12 flex-1 rounded-xl bg-amber-400 text-xs font-black uppercase tracking-wide text-black">Top up</button>
          ) : (
            <button onClick={start} disabled={!canStart} className="h-12 flex-1 rounded-xl bg-emerald-400 text-sm font-black uppercase tracking-wide text-black disabled:opacity-40">Upgrade card</button>
          )}
          <button type="button" onClick={() => setFastSpin(f => !f)} aria-pressed={fastSpin}
            className={`flex h-12 shrink-0 items-center gap-1 rounded-xl border px-3 text-[11px] font-black uppercase tracking-wide ${fastSpin ? "border-amber-400 bg-amber-400/20 text-amber-200" : "border-white/15 bg-black/30 text-slate-400"}`}>
            <Zap className="h-3.5 w-3.5" />Fast
          </button>
        </div>
      </div>

      {/* 3. segmented control: stake picker / target picker, never both lists at once */}
      <div role="tablist" className="mb-2 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-black/30 p-1">
        <button role="tab" aria-selected={mobileStep === "stake"} onClick={() => setMobileStep("stake")}
          className={`rounded-lg py-2 text-[11px] font-bold transition-colors ${mobileStep === "stake" ? "bg-white text-black" : "text-slate-300"}`}>1. Your stake</button>
        <button role="tab" aria-selected={mobileStep === "target"} onClick={() => setMobileStep("target")}
          className={`rounded-lg py-2 text-[11px] font-bold transition-colors ${mobileStep === "target" ? "bg-white text-black" : "text-slate-300"}`}>2. Pick target</button>
      </div>

      {mobileStep === "stake" ? (
        <div className="rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-3">
          <div role="radiogroup" aria-label="Input type" className="mb-3 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
            {[["card", "Club card", Shirt], ["coins", "Coins", Coins]].map(([k, l, I]) => (
              <button key={k} role="radio" aria-checked={tab === k} onClick={() => setTab(k)}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${tab === k ? "bg-white text-black" : "text-slate-300 hover:text-white"}`}><I className="h-3.5 w-3.5" />{l}</button>
            ))}
          </div>
          {tab === "card" && (
            eligible.length ? (
              <div className="mb-3 max-h-[42vh] overflow-y-auto pr-1">
                <div className="grid grid-cols-3 gap-2">
                  {eligible.slice(0, 48).map(p => (
                    <TargetTile key={p.uid} p={{ ...p, _price: sellValue(p) }} w={96} selected={!virtualCard && cardUid === p.uid}
                      onClick={() => { setVirtualCard(null); const next = cardUid === p.uid ? null : p.uid; setCardUid(next); if (next) setMobileStep("target"); }} />
                  ))}
                </div>
              </div>
            ) : <div className="mb-3 rounded-lg border border-dashed border-white/15 px-3 py-3 text-center text-xs text-slate-500">No free club cards (not in an SBC).</div>
          )}
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[.15em] text-slate-400">
              <span>{tab === "card" ? "Add coins on top" : "Coins"}</span>
              <span className="flex items-center gap-1 text-amber-200"><CoinIcon className="h-3.5 w-3.5" />{fmt(coinSlider)}</span>
            </div>
            <input type="range" min={0} max={Math.min(coins, 2000000)} step={1000} value={coinSlider} onChange={e => setCoinSlider(+e.target.value)}
              className="w-full accent-emerald-400" />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {COIN_PRESETS.map(v => (
                <button key={v} onClick={() => setCoinSlider(Math.min(v, coins))} disabled={v > coins}
                  className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white disabled:opacity-30">{short(v)}</button>
              ))}
              <button onClick={() => setCoinSlider(0)} className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] font-semibold text-slate-400 hover:text-white">Clear</button>
            </div>
          </div>
          {inputValue > 0 && (
            <button onClick={() => setMobileStep("target")}
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-400/10 py-2.5 text-xs font-black uppercase tracking-wide text-emerald-300">
              Next: pick target <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-3">
          <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-500" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name…" className="w-full bg-transparent text-xs text-white placeholder:text-slate-600 focus:outline-none" />
          </div>
          <div className="mb-2 flex flex-wrap gap-1">
            {MULT_FILTERS.map(m => (
              <button key={m.id} disabled={multDisabled[m.id]} onClick={() => setMultF(multF === m.id ? null : m.id)} aria-pressed={multF === m.id}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-bold disabled:cursor-not-allowed disabled:opacity-30 ${multF === m.id ? "border-amber-400 bg-amber-400/20 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>{m.label}</button>
            ))}
          </div>
          <div className="mb-2 flex flex-wrap gap-1">
            {RARITY_FILTERS.map(r => (
              <button key={r.id} onClick={() => setRarityF(r.id)} aria-pressed={rarityF === r.id}
                className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${rarityF === r.id ? "border-white/40 bg-white/10 text-white" : "border-white/10 text-slate-500 hover:text-white"}`}>{r.label}</button>
            ))}
          </div>
          <div className="max-h-[42vh] overflow-y-auto pr-1">
            {maxedOut ? (
              <div className="mx-1 mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-4 text-center">
                <div className="font-display text-xs font-black uppercase tracking-wide text-amber-200">This card is already max level!</div>
                <div className="mt-1 text-[11px] text-slate-400">Pick a cheaper card to upgrade.</div>
              </div>
            ) : filtered.length === 0 && (
              <div className="px-2 py-4 text-center text-xs text-slate-500">{inputValue > 0 ? "No cards match." : "Stake something to see prices."}</div>
            )}
            {!maxedOut && (
              <div className="grid grid-cols-3 gap-2">
                {filtered.map(p => {
                  const c = Math.max(CHANCE_MIN, Math.min(CHANCE_MAX, rawChanceFor(p._price)));
                  return <TargetTile key={p.pid} p={p} w={96} chance={c} selected={targetPid === p.pid} onClick={() => setTargetPid(p.pid)} />;
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {recent.length > 0 && (
        <div className="mt-3 rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-3">
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500"><Sparkles className="h-3 w-3" />Last attempts</div>
          <ul className="space-y-1">
            {recent.map((h, i) => (
              <li key={h.at ?? i} className={`truncate rounded-md px-2 py-1 text-[11px] ${h.payout > 0 ? "bg-neon-mint/10 text-neon-mint" : "bg-rose-500/10 text-rose-300"}`}>{h.score}</li>
            ))}
          </ul>
        </div>
      )}
    </section>

    {/* ====================================================================================== */}
    <section className="mx-auto hidden w-full max-w-[1440px] gap-6 lg:grid lg:items-start lg:grid-cols-[1.35fr_0.9fr_1.35fr]">
      {/* left: what you're putting in */}
      <div className="order-1 min-w-0 rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-4">
        <div className="mb-3 font-display text-lg font-black uppercase italic text-white">Your input</div>
        <div role="radiogroup" aria-label="Input type" className="mb-3 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
          {[["card", "Club card", Shirt], ["coins", "Coins", Coins]].map(([k, l, I]) => (
            <button key={k} role="radio" aria-checked={tab === k} onClick={() => setTab(k)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${tab === k ? "bg-white text-black" : "text-slate-300 hover:text-white"}`}><I className="h-3.5 w-3.5" />{l}</button>
          ))}
        </div>

        <Pedestal label="Stake" tone="emerald" empty={!inputCard && coinPart <= 0}>
          {inputCard ? <PlayerCard p={inputCard} w={72} glow /> : coinPart > 0 ? (
            <div className="flex flex-col items-center gap-1 text-amber-200"><CoinIcon className="h-10 w-10" /><span className="font-display text-sm font-bold">{short(coinPart)}</span></div>
          ) : null}
        </Pedestal>

        {tab === "card" && (
          eligible.length ? (
            <div className="mt-3 h-[420px] max-h-[480px] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-3.5 p-3">
                {eligible.slice(0, 48).map(p => (
                  <button key={p.uid} onClick={() => { setVirtualCard(null); setCardUid(cardUid === p.uid ? null : p.uid); }} aria-pressed={!virtualCard && cardUid === p.uid}
                    className={`rounded-lg p-1 transition ${cardUid === p.uid ? "bg-emerald-400/20 ring-2 ring-emerald-400" : "hover:bg-white/5"}`}>
                    <PlayerCard p={p} w={140} glow={false} />
                    <div className="text-center text-[11px] font-bold text-amber-200">{short(sellValue(p))}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : <div className="mt-3 rounded-lg border border-dashed border-white/15 px-3 py-3 text-center text-xs text-slate-500">No free club cards (not in an SBC).</div>
        )}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[.15em] text-slate-400">
            <span>{tab === "card" ? "Add coins on top" : "Coins"}</span>
            <span className="flex items-center gap-1 text-amber-200"><CoinIcon className="h-3.5 w-3.5" />{fmt(coinSlider)}</span>
          </div>
          <input type="range" min={0} max={Math.min(coins, 2000000)} step={1000} value={coinSlider} onChange={e => setCoinSlider(+e.target.value)}
            className="w-full accent-emerald-400" />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {COIN_PRESETS.map(v => (
              <button key={v} onClick={() => setCoinSlider(Math.min(v, coins))} disabled={v > coins}
                className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white disabled:opacity-30">{short(v)}</button>
            ))}
            <button onClick={() => setCoinSlider(0)} className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] font-semibold text-slate-400 hover:text-white">Clear</button>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Total staked</div>
          <div className="font-display text-xl font-bold text-white">{short(inputValue)}</div>
        </div>
      </div>

      {/* center: the Football Reactor */}
      <div className="order-2 relative flex min-w-0 flex-col items-center gap-4 overflow-hidden rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#07080c] p-4 sm:p-6">
        <EnergyFlow side="left" active={spinning} />
        <EnergyFlow side="right" active={spinning} />
        <button onClick={() => setRollMode(m => m === "under" ? "over" : "under")} disabled={spinning}
          className="relative z-10 flex items-center gap-1.5 self-center rounded-full border border-white/15 bg-black/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:text-white disabled:opacity-40">
          <ArrowLeftRight className="h-3 w-3" />Roll {rollMode === "under" ? "Under" : "Over"}
        </button>
        <div className="relative z-10">
          {isDesktop && <Reactor chance={reactorChance} mult={reactorMult} rollMode={reactorRollMode} ready={reactorReady} outcome={outcome} rotTarget={rotTarget} rotDuration={rotDuration} onUpdate={handleUpdate} onComplete={handleComplete} onFlashRef={flashRef} />}
          <AnimatePresence>
            {ripple > 0 && (
              <motion.div key={ripple} className="pointer-events-none absolute inset-0 m-auto h-24 w-24 rounded-full border-2 border-emerald-300/70"
                initial={{ scale: 0.3, opacity: .8 }} animate={{ scale: 3.6, opacity: 0 }} transition={{ duration: .8, ease: "easeOut" }} />
            )}
          </AnimatePresence>
        </div>
        {spinning ? (
          <PlayButton size="md" tone="mint" icon={Wand2} disabled label="Spinning…" hint="Deciding the result" />
        ) : !target || inputValue <= 0 ? (
          <div className="relative z-10 flex items-center gap-2 rounded-lg border border-dashed border-white/15 px-3 py-2 text-xs text-slate-500"><ShieldQuestion className="h-4 w-4" />Pick an input and a target card</div>
        ) : coins < coinPart ? <TopUpButton onClick={onAddDemo} size="md" /> : (
          <PlayButton size="md" tone="mint" icon={Wand2} onClick={start} disabled={!canStart} label="UPGRADE CARD" hint={outcome ? "Spin again" : "Deducts input now"} />
        )}
        {recent.length > 0 && (
          <div className="relative z-10 w-full">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500"><Sparkles className="h-3 w-3" />Last attempts</div>
            <ul className="space-y-1">
              {recent.map((h, i) => (
                <li key={h.at ?? i} className={`truncate rounded-md px-2 py-1 text-[11px] ${h.payout > 0 ? "bg-neon-mint/10 text-neon-mint" : "bg-rose-500/10 text-rose-300"}`}>{h.score}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* right: target showcase */}
      <div className="order-3 min-w-0 rounded-2xl border border-white/[.08] bg-gradient-to-b from-[#11151f] to-[#0a0c12] p-4">
        <div className="mb-3 font-display text-lg font-black uppercase italic text-white">Target card</div>
        <Pedestal label="Target" tone="gold" empty={!target}>
          {target && (
            <div className="relative">
              <PlayerCard p={target} w={84} glow />
              <button onClick={() => setTargetPid(null)} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-black/80 text-slate-300 hover:text-white"><X className="h-3.5 w-3.5" /></button>
            </div>
          )}
        </Pedestal>
        <div className="mt-3 mb-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-slate-500" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name…" className="w-full bg-transparent text-xs text-white placeholder:text-slate-600 focus:outline-none" />
        </div>
        <div className="mb-2 flex flex-wrap gap-1">
          {MULT_FILTERS.map(m => (
            <button key={m.id} disabled={multDisabled[m.id]} onClick={() => setMultF(multF === m.id ? null : m.id)} aria-pressed={multF === m.id}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold disabled:cursor-not-allowed disabled:opacity-30 ${multF === m.id ? "border-amber-400 bg-amber-400/20 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>{m.label}</button>
          ))}
        </div>
        <div className="mb-2 flex flex-wrap gap-1">
          {RARITY_FILTERS.map(r => (
            <button key={r.id} onClick={() => setRarityF(r.id)} aria-pressed={rarityF === r.id}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${rarityF === r.id ? "border-white/40 bg-white/10 text-white" : "border-white/10 text-slate-500 hover:text-white"}`}>{r.label}</button>
          ))}
        </div>
        <div className="h-[420px] max-h-[480px] overflow-y-auto pr-1">
          {maxedOut ? (
            <div className="mx-2 mt-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-5 text-center">
              <div className="font-display text-sm font-black uppercase tracking-wide text-amber-200">This card is already max level!</div>
              <div className="mt-1 text-xs text-slate-400">Pick a cheaper card to upgrade.</div>
            </div>
          ) : filtered.length === 0 && (
            <div className="px-2 py-4 text-center text-xs text-slate-500">{inputValue > 0 ? "No cards match." : "Stake something to see prices."}</div>
          )}
          {!maxedOut && (
            <div className="grid grid-cols-2 gap-3.5 p-3">
              {filtered.map(p => {
                const c = Math.max(CHANCE_MIN, Math.min(CHANCE_MAX, rawChanceFor(p._price)));
                return <TargetTile key={p.pid} p={p} chance={c} selected={targetPid === p.pid} onClick={() => setTargetPid(p.pid)} />;
              })}
            </div>
          )}
        </div>
      </div>

    </section>

    {wonCard && (
      <UpgradeSuccessModal card={wonCard} canContinue={!!nextTargetFor(wonCard)} sellPrice={wonCard._price ?? sellValue(wonCard)}
        onSendToClub={sendWonToClub} onContinue={continueWithWon} onQuickSell={quickSellWon} />
    )}
    </>
  );
}
