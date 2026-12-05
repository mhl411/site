import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PackVisual from "../components/PackVisual.jsx";
import PlayerCard from "../components/PlayerCard.jsx";
import { Flag, Crest } from "../components/Emblems.jsx";
import Stadium from "./Stadium.jsx";
import PlayerAvatar, { looksFor } from "../components/PlayerAvatar.jsx";
import Sparks from "./Sparks.jsx";
import { Button, Badge, useFocusTrap, useScrollLock, useMedia } from "../ui/index.js";
import { ease, usePrefersReducedMotion } from "../motion.js";
import { RARITY, clubOf, nationLabel, clubLabel } from "../players.js";
import { cardKey, isWalkout, sellValue } from "../odds.js";
import BuyButtons from "../components/BuyButtons.jsx";
import { CoinIcon } from "../components/Icons.jsx";
import { fmt } from "../data.js";
import { Shirt, Archive } from "lucide-react";

// Timeline in ms from the moment the overlay opens.
export const T = { shake: 700, crack: 1100, burst: 2700, flag: 3500, rating: 4300, crest: 5100, reveal: 6400, cont: 7600 };
const ORDER = ["charge", "tunnel", "flag", "rating", "crest", "reveal", "items"];
const SPRING = { type: "spring", stiffness: 260, damping: 20 };
const SLAM = { type: "spring", stiffness: 420, damping: 22, mass: 0.9 };

// Shake keyframes that grow stronger (transform only).
const shakeX = Array.from({ length: 30 }, (_, i) => (i % 2 ? 1 : -1) * (0.4 + i * 0.16));
const shakeR = Array.from({ length: 30 }, (_, i) => (i % 2 ? -1 : 1) * (0.1 + i * 0.03));

// Full-screen pack opening.
//
// 1. charge:  the pack rises, shakes harder and harder, light cracks through the seams
// 2. tunnel:  a white burst, then the night stadium; the player walks out as a back-lit silhouette
// 3. teaser:  nation flag, rating + position, club crest land one by one (0.8 s apart)
// 4. reveal:  the pack's own arch rises, the best card spins out of the light with a spark
//             burst; a big pull also gets fireworks (more of them the better the card)
//             Two big pulls in one pack make a double walkout: after the first card,
//             "Continue" brings the second one out from behind it.
// 5. items:   every card of the pack. Duplicates need a decision (club, storage or quick
//             sell; "Club only" packs can't be sold), any other card can be ticked for quick
//             sell, and one button confirms it all.
//             A preview shows the same screens, then offers to buy exactly these players.
//
// Accessibility: a modal dialog with a focus trap and scroll lock. Escape skips the
// teaser, then continues. The best pull is announced to screen readers. With "reduce
// motion" turned on, the overlay goes straight to the reveal.
// Performance: loops are CSS (tunnel, rays, float), the burst uses WAAPI, the charge glow
// is a scaled radial gradient instead of an animated box-shadow, and no filter is animated.
export default function PackOpening({ pack, players, clubKeys, onFinish, preview = null }) {
  // Cards that get their own walkout: up to two big pulls, else the best card.
  const walkouts = useMemo(() => { const w = players.filter(isWalkout).slice(0, 2); return w.length ? w : [players[0]]; }, [players]);
  const [ri, setRi] = useState(0);
  const best = walkouts[ri], rt = RARITY[best.tier];
  const c1 = rt.light, c2 = rt.glow;
  const reduced = usePrefersReducedMotion();
  const [step, setStep] = useState(reduced ? "reveal" : "charge");
  const [beat, setBeat] = useState(0);
  const [canGo, setCanGo] = useState(reduced);
  const timers = useRef([]);
  const root = useRef(null), contRef = useRef(null);
  const sm = useMedia("(min-width: 640px)");
  const cardW = sm ? 300 : 236;

  useScrollLock(true);
  useFocusTrap(root, true);

  const at = s => ORDER.indexOf(step) >= ORDER.indexOf(s);
  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const go = s => { setStep(s); setBeat(b => b + 1); };

  useEffect(() => {
    if (reduced) return undefined;
    later(T.burst, () => go("tunnel"));
    later(T.flag, () => go("flag"));
    later(T.rating, () => go("rating"));
    later(T.crest, () => go("crest"));
    later(T.reveal, () => go("reveal"));
    later(T.cont, () => setCanGo(true));
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const skip = useCallback(() => {
    timers.current.forEach(clearTimeout);
    go("reveal");
    later(700, () => setCanGo(true));
  }, []);

  const charging = step === "charge";
  const teaser = ["tunnel", "flag", "rating", "crest"].includes(step);
  const double = walkouts.length > 1;
  // Continue: the second walkout of a double, then the summary.
  const next = useCallback(() => {
    if (ri < walkouts.length - 1) { setRi(r => r + 1); setBeat(b => b + 1); setCanGo(false); later(1300, () => setCanGo(true)); }
    else setStep("items");
  }, [ri, walkouts.length]);

  // Escape: skip the teaser, then continue to the summary once that is allowed.
  useEffect(() => {
    const onKey = e => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (charging || teaser) skip();
      else if (step === "reveal" && canGo) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [charging, teaser, step, canGo, skip, next]);

  // Move focus to "Continue" as soon as it can be pressed.
  useEffect(() => { if (canGo && step === "reveal") contRef.current?.focus({ preventScroll: true }); }, [canGo, step, ri]);

  const sparkColors = useMemo(() => [c1, c2, "#ffffff", c1, "#fff6c8"], [c1, c2]);
  // Fireworks level: legend 3, Season Star or 90+ 2, 86+ 1, otherwise none.
  const fw = best.tier === "legend" ? 3 : best.tier === "star" || best.rating >= 90 ? 2 : best.rating >= 86 ? 1 : 0;
  const bigFlash = beat === 1 || step === "reveal";
  const bestLabel = `${best.rating} ${best.pos} ${best.first ? best.first + " " : ""}${best.name}, ${rt.label}${best.rare && !rt.neon ? ", rare" : ""}`;

  return (
    <motion.div ref={root} role="dialog" aria-modal="true" aria-label={`${preview ? "Previewing" : "Opening"} ${pack.name}`} tabIndex={-1}
      className="fixed inset-0 z-[100] select-none overflow-hidden outline-none"
      initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      {/* screen-reader status */}
      <p className="sr-only" aria-live="polite">
        {charging ? `Opening ${pack.name}.` : teaser ? "Revealing your best pull." : `Best pull: ${bestLabel}.`}
      </p>

      {/* night stadium behind everything: floodlights, crowd with camera flashes, haze, grain */}
      <Stadium accent={c1} dim={step === "items"} letterbox={step !== "items"} />

      {/* stage 1: the pack grows, shakes, light breaks through the seams */}
      <AnimatePresence>
        {charging && (
          <motion.div key="pack" aria-hidden="true" className="absolute inset-0 flex items-center justify-center"
            exit={{ scale: 1.9, opacity: 0, transition: { duration: 0.32, ease: ease.in } }}>
            <div className="absolute h-[70vmin] w-[70vmin] rounded-full"
              style={{ background: `radial-gradient(closest-side, rgba(255,255,255,.35), ${c1}33 45%, transparent 70%)`, animation: `charge-glow ${T.burst}ms cubic-bezier(.7,0,.84,0) both` }} />
            <motion.div style={{ perspective: 1000 }}
              initial={{ scale: 0.8, y: 60, opacity: 0, rotateY: -14 }} animate={{ scale: sm ? 1.2 : 1.02, y: 0, opacity: 1, rotateY: 0 }}
              transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}>
              <motion.div className="relative" animate={{ x: [0, ...shakeX, 0], rotate: [0, ...shakeR, 0] }}
                transition={{ delay: T.shake / 1000, duration: (T.burst - T.shake) / 1000, ease: "linear" }}>
                {/* light behind the pack, swells with the shake */}
                <div className="absolute -inset-[30%] rounded-full"
                  style={{ background: `radial-gradient(closest-side, rgba(255,255,255,.55), ${c1}44 50%, transparent)`, animation: `charge-glow ${T.burst}ms cubic-bezier(.7,0,.84,0) both` }} />
                <PackVisual pack={pack} w={180} rx={4} ry={-12} hovered />
                <Seams color={c1} />
              </motion.div>
            </motion.div>
            <motion.p className="absolute bottom-[12vh] text-[12px] font-medium uppercase tracking-[.6em] text-white/70"
              initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ delay: 0.6, duration: 1.6 }}>{pack.name}</motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* flash on every beat (opacity only) */}
      <AnimatePresence>
        {beat > 0 && (
          <motion.div key={beat} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30"
            style={{ background: bigFlash ? `radial-gradient(circle, #fff 0%, #f4f7ff 40%, ${c1}55 100%)` : "radial-gradient(circle, rgba(255,255,255,.35), transparent 70%)" }}
            initial={{ opacity: bigFlash ? 1 : 0.5 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: beat === 1 ? 0.9 : step === "reveal" ? 1.1 : 0.5, ease: ease.out }} />
        )}
      </AnimatePresence>

      {/* stage 2: teaser in the tunnel */}
      <AnimatePresence>
        {teaser && (
          <motion.div key="teaser" aria-hidden="true" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 px-4"
            exit={{ opacity: 0, transition: { duration: 0.45, ease: ease.in } }}>
            {/* the player walks out of the tunnel as a back-lit silhouette, slowly growing */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[7vh] flex justify-center">
              <motion.div className="w-[min(70vmin,560px)] origin-bottom"
                initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 0.9 }}
                transition={{ duration: (T.reveal - T.burst) / 1000, ease: [0.25, 0.1, 0.25, 1], opacity: { duration: 1.2 } }}
                style={{ maskImage: "linear-gradient(180deg, #000 55%, transparent 92%)", WebkitMaskImage: "linear-gradient(180deg, #000 55%, transparent 92%)" }}>
                <div className="walkout-step">
                  {best.cutout
                    ? <img src={best.cutout} alt="" draggable={false} className="w-full"
                        style={{ filter: `brightness(0) drop-shadow(0 0 1px rgba(255,255,255,.85)) drop-shadow(0 0 16px ${c1}88)` }} />
                    : <PlayerAvatar {...looksFor(best, clubOf(best.club))} pose="crossed" className="w-full"
                        style={{ filter: `brightness(0) drop-shadow(0 0 1px rgba(255,255,255,.85)) drop-shadow(0 0 16px ${c1}88)` }} />}
                </div>
              </motion.div>
            </div>
            <div className="relative flex -translate-y-[12vh] items-center gap-[4vmin]">
              {at("flag") && (
                <motion.div layout transition={SPRING} className="relative">
                  <motion.div initial={{ scale: 1.25, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                    <Flag id={best.nation} label={best.nationName} className="w-[22vmin] max-w-[180px]" style={{ filter: "drop-shadow(0 12px 30px rgba(0,0,0,.7))" }} />
                  </motion.div>
                </motion.div>
              )}
              {at("rating") && (
                <motion.div layout transition={SPRING} className="relative flex flex-col items-center">
                  <motion.div className="num font-display font-black leading-[.8] text-white" style={{ fontSize: "min(24vmin, 170px)", textShadow: "0 10px 40px rgba(0,0,0,.8)" }}
                    initial={{ scale: 1.3, opacity: 0, y: -10 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>{best.rating}</motion.div>
                  <motion.div className="mt-2 font-display font-semibold uppercase tracking-[.35em]" style={{ fontSize: "min(6vmin, 40px)", color: c1 }}
                    initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.15 }}>{best.pos}</motion.div>
                </motion.div>
              )}
              {at("crest") && (
                <motion.div layout transition={SPRING} className="relative">
                  <motion.div initial={{ scale: 1.25, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}>
                    <Crest id={best.club} src={best.badge} className="w-[18vmin] max-w-[150px]" style={{ filter: "drop-shadow(0 12px 30px rgba(0,0,0,.7))" }} />
                  </motion.div>
                </motion.div>
              )}
            </div>
            <div className="relative flex min-h-8 -translate-y-[12vh] flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[12px] font-medium uppercase tracking-[.5em] text-white/75 sm:text-[13px]">
              {at("flag") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{nationLabel(best)}</motion.span>}
              {at("crest") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ color: c1 }}>·</motion.span>}
              {at("crest") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{clubLabel(best)}</motion.span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* stage 3: the card flies out of the light */}
      {step === "reveal" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4">
          {/* one hard spotlight from above onto the card */}
          <motion.div aria-hidden="true" className="absolute left-1/2 top-0 h-full w-[70vmin] -translate-x-1/2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9 }}
            style={{ background: "linear-gradient(180deg, rgba(240,245,255,.28), rgba(240,245,255,.08) 55%, transparent 85%)", clipPath: "polygon(44% 0, 56% 0, 88% 100%, 12% 100%)" }} />
          <motion.div aria-hidden="true" className="absolute h-[60vmin] w-[60vmin]" initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: ease.out }}>
            <div className="reveal-glow decor-loop h-full w-full rounded-full" style={{ background: `radial-gradient(closest-side, rgba(255,255,255,.22), ${c1}2e 50%, transparent)` }} />
          </motion.div>
          {/* big pull: the crowd lights up with camera flashes */}
          {fw > 0 && <CameraFlashes key={`cf${ri}`} n={fw * 14} />}
          {fw > 1 && <Sparks key={`sp${ri}`} colors={sparkColors} />}

          {double && (
            <motion.div key={`dw${ri}`} className="relative z-10 mb-3" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.4 }}>
              <Badge variant="solid" tone="gold" size="md">{ri === 0 ? "Double walkout · 1 of 2" : "Double walkout · 2 of 2"}</Badge>
            </motion.div>
          )}

          <div className="relative">
            <AnimatePresence mode="popLayout" initial={true}>
              <motion.div key={`card${ri}`} className="relative" style={{ perspective: 1400 }}
                initial={ri === 0 ? { scale: 0.75, rotateY: -180, y: 40, opacity: 0 } : { scale: 0.85, y: -30, opacity: 0 }}
                animate={{ scale: 1, rotateY: 0, y: 0, opacity: 1 }}
                exit={{ x: sm ? -cardW * 0.9 : -cardW * 0.55, scale: 0.8, opacity: 0, rotate: -8, transition: { duration: 0.45, ease: ease.in } }}
                transition={ri === 0
                  ? { duration: 1.4, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.4 } }
                  : { type: "spring", stiffness: 140, damping: 16, opacity: { duration: 0.25 } }}>
                <div className="decor-loop animate-float [animation-delay:1.4s]">
                  <PlayerCard p={best} w={cardW} interactive />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <motion.div className="relative mt-6 flex flex-col items-center gap-4 sm:mt-8" initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: canGo ? 1 : 0, y: canGo ? 0 : 20 }} transition={SPRING}>
            <div className="text-[12px] font-medium uppercase tracking-[.55em]" style={{ color: c1 }}>{rt.label}{best.rare && !rt.neon ? " · Rare" : ""}</div>
            <Button ref={contRef} size="lg" disabled={!canGo} sheen onClick={next}
              className="min-w-[200px] uppercase tracking-[.16em] !text-bg-0"
              style={{ background: `linear-gradient(135deg, #fff, ${c1})`, boxShadow: `inset 0 1px 0 rgb(255 255 255 / .6), 0 12px 40px -10px ${c1}` }}>
              {double && ri === 0 ? "Next walkout" : "Continue"}
            </Button>
          </motion.div>
        </div>
      )}

      {/* stage 4: everything in the pack */}
      {step === "items" && <Summary players={players} pack={pack} clubKeys={clubKeys} onFinish={onFinish} preview={preview} />}

      {/* skip */}
      {(charging || teaser) && (
        <motion.div className="absolute bottom-[max(1.5rem,var(--safe-bottom))] right-4 z-40 sm:right-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
          <Button variant="outline" size="md" onClick={skip} className="!bg-bg-0/50 uppercase tracking-label"
            iconRight={<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 3.5 8.5 8 4 12.5M8.5 3.5 13 8l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" /></svg>}>
            Skip
          </Button>
        </motion.div>
      )}
    </motion.div>
  );
}

// A burst of camera flashes across the stand for a big pull (CSS opacity / transform only).
function CameraFlashes({ n }) {
  const dots = useMemo(() => Array.from({ length: n }, () => ({ x: Math.random() * 100, y: 22 + Math.random() * 30, s: 2 + Math.random() * 4, d: 0.7 + Math.random() * 1.2, delay: Math.random() * 1.5 })), [n]);
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {dots.map((f, i) => <span key={i} className="stadium-flash stadium-flash--hot absolute rounded-full bg-white" style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.s, height: f.s, animationDuration: `${f.d}s`, animationDelay: `${f.delay}s`, boxShadow: "0 0 10px 4px rgba(255,255,255,.75)" }} />)}
    </div>
  );
}

// Glowing cracks drawn over the pack face (stroke drawing, one-shot).
function Seams({ color }) {
  const paths = ["M110 8 L98 70 L122 120 L96 182 L118 250 L104 312", "M8 120 L60 132 L98 118", "M212 196 L160 184 L120 200 L118 250", "M30 300 L80 262 L98 238"];
  return (
    <svg viewBox="0 0 220 319" className="pointer-events-none absolute left-1/2 top-1/2 h-[319px] w-[220px]"
      style={{ transform: "translate(-50%,-50%) translateZ(20px)", filter: `drop-shadow(0 0 4px rgba(255,255,255,.9)) drop-shadow(0 0 12px ${color}99)` }}>
      {paths.map((d, i) => (
        <g key={i}>
          <motion.path d={d} fill="none" stroke={color} strokeOpacity=".7" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: T.crack / 1000 + i * 0.28, duration: 0.9, ease: ease.out }} />
          <motion.path d={d} fill="none" stroke="#fff" strokeWidth="1.1" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: T.crack / 1000 + i * 0.28 + 0.1, duration: 0.9, ease: ease.out }} />
        </g>
      ))}
    </svg>
  );
}

// Every card from the pack, best first.
//
// Duplicates (already in the club, or twice in this pack) get a three-way choice under the
// card: Club, Storage, Sell. Cards from "Club only" packs can't be sold. Any other card can
// be ticked for quick sell. One button at the bottom applies everything.
// In preview mode the screen offers to buy exactly these players instead.
const CHOICES = [["club", "Club"], ["storage", "Storage"], ["sell", "Sell"]];
const CHOICE_ON = {
  club: "bg-emerald/15 text-emerald ring-emerald/50",
  storage: "bg-[#38bdf8]/15 text-[#7dd3fc] ring-[#38bdf8]/55",
  sell: "bg-gold/15 text-gold ring-gold/55",
};
const CHOICE_TEXT = { club: "text-emerald", storage: "text-[#7dd3fc]", sell: "text-gold" };
function ChoiceIcon({ k }) {
  if (k === "club") return <Shirt className="h-4 w-4" strokeWidth={2.2} aria-hidden />;
  if (k === "storage") return <Archive className="h-4 w-4" strokeWidth={2.2} aria-hidden />;
  return <CoinIcon className="h-4 w-4" />;
}

function Summary({ players, pack, clubKeys, onFinish, preview }) {
  const dup = useMemo(() => {
    const seen = new Set(clubKeys);
    return players.map(p => { const k = cardKey(p), d = seen.has(k); seen.add(k); return d; });
  }, [players, clubKeys]);
  const sellable = !pack.clubOnly && !preview;
  const [choice, setChoice] = useState(() => Object.fromEntries(players.map((p, i) => [p.uid, dup[i] ? (sellable ? "sell" : "storage") : "club"])));
  const dupes = dup.filter(Boolean).length;
  const avg = Math.round(players.reduce((a, p) => a + p.rating, 0) / players.length);
  const rare = players.filter(p => p.rare).length;
  const sm = useMedia("(min-width: 640px)"), xl = useMedia("(min-width: 1100px)");
  const w = xl ? 160 : sm ? 146 : 140;
  const sendRef = useRef(null);
  useEffect(() => { const id = setTimeout(() => sendRef.current?.focus({ preventScroll: true }), 300); return () => clearTimeout(id); }, []);

  const sells = players.filter(p => choice[p.uid] === "sell");
  const stores = players.filter(p => choice[p.uid] === "storage");
  const gain = sells.reduce((a, p) => a + sellValue(p), 0);
  const toggleSell = p => setChoice(c => ({ ...c, [p.uid]: c[p.uid] === "sell" ? "club" : "sell" }));
  const allDupesSell = () => setChoice(c => ({ ...c, ...Object.fromEntries(players.filter((p, i) => dup[i]).map(p => [p.uid, "sell"])) }));
  const confirm = () => onFinish({
    keep: players.filter(p => choice[p.uid] === "club"),
    storage: stores, sell: sells,
  });
  const facts = [["Players", players.length], ["Rare", rare], ["Avg rating", avg], ...(dupes ? [["Duplicates", dupes, "text-danger"]] : [])];

  return (
    <motion.div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <div className="mx-auto flex min-h-full max-w-content flex-col items-center px-4 pt-10 sm:px-8">
        <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING} className="text-center">
          <div className="text-label font-semibold uppercase tracking-[.3em] text-fg-3">{preview ? "Preview · " : ""}{pack.name}</div>
          <h2 className="mt-1.5 font-display text-[clamp(2.25rem,6vw,3.25rem)] font-black uppercase leading-none tracking-wide text-fg-1">{preview ? "Pack preview" : "Pack summary"}</h2>
          <dl className="mt-4 flex flex-wrap justify-center gap-2">
            {facts.map(([k, v, cls]) => (
              <div key={k} className="flex items-baseline gap-2 rounded-field border border-line bg-bg-1/70 px-3 py-1.5">
                <dt className="text-label uppercase text-fg-3">{k}</dt>
                <dd className={`num font-display text-[1.25rem] font-bold leading-none ${cls || "text-fg-1"}`}>{v}</dd>
              </div>
            ))}
          </dl>
          {!preview && (
            <p className="mx-auto mt-3 max-w-prose text-small text-fg-3">
              {dupes ? "Choose what happens to each duplicate. " : ""}{sellable ? "Tap any card to mark it for quick sell." : "Club only: these players can't be quick-sold."}
            </p>
          )}
          {preview && <p className="mx-auto mt-3 max-w-prose text-small text-fg-2">This is your free preview. Buy now to get exactly these players, or come back for the next free preview in 24 hours.</p>}
        </motion.div>

        <ul className="mt-8 grid w-full max-w-[1100px] justify-center gap-x-3 gap-y-7 [perspective:1200px] sm:gap-x-4" style={{ gridTemplateColumns: `repeat(auto-fill, ${w}px)` }}>
          {players.map((p, i) => {
            const c = choice[p.uid], marked = c === "sell";
            return (
              <motion.li key={p.uid} className="relative"
                initial={{ rotateY: 100, opacity: 0, y: 40 }} animate={{ rotateY: 0, opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.2 + Math.min(i, 12) * 0.06 }}>
                {i === 0 && <Badge variant="solid" tone="neutral" size="sm" className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 !bg-fg-1 !text-bg-0">Best pull</Badge>}
                {dup[i] && <Badge variant="solid" tone="danger" size="sm" className={`absolute left-1/2 z-10 -translate-x-1/2 ${i === 0 ? "top-3" : "-top-2.5"}`}>Duplicate</Badge>}
                <button type="button" disabled={!sellable || dup[i]} onClick={() => toggleSell(p)} aria-pressed={sellable && !dup[i] ? marked : undefined}
                  aria-label={sellable && !dup[i] ? `${marked ? "Unmark" : "Mark"} ${p.name} for quick sell (${fmt(sellValue(p))} coins)` : `${p.rating} ${p.pos} ${p.name}`}
                  className={`relative block rounded-[14px] transition-[transform,opacity] duration-hover ease-out disabled:cursor-default ${marked ? "opacity-60" : ""}`}>
                  <PlayerCard p={p} w={w} glow={i === 0} />
                  {marked && (
                    <span className="absolute inset-x-3 bottom-3 flex h-8 items-center justify-center gap-1 rounded-field bg-bg-0/85 text-[12px] font-bold uppercase tracking-wider text-gold ring-1 ring-inset ring-gold/40">
                      Sell <CoinIcon className="h-3.5 w-3.5" />+{fmt(sellValue(p))}
                    </span>
                  )}
                </button>
                {dup[i] && !preview && (
                  <div className="mt-2 flex flex-col items-center gap-1">
                    <div role="radiogroup" aria-label={`What to do with duplicate ${p.name}`} className="flex gap-1.5">
                      {CHOICES.filter(([k]) => k !== "sell" || sellable).map(([k, label]) => (
                        <button key={k} type="button" role="radio" aria-checked={c === k} title={label} aria-label={label}
                          onClick={() => setChoice(v => ({ ...v, [p.uid]: k }))}
                          className={`pressable grid h-8 w-8 place-items-center rounded-full ring-1 ring-inset transition-colors duration-hover
                            ${c === k ? CHOICE_ON[k] : "bg-bg-1/70 text-fg-3 ring-line hover:text-fg-1 hover:ring-fg-3/40"}`}>
                          <ChoiceIcon k={k} />
                        </button>
                      ))}
                    </div>
                    <span className={`flex items-center gap-1 text-[11px] font-semibold ${CHOICE_TEXT[c]}`} aria-hidden>
                      {c === "club" ? "Keep in club" : c === "storage" ? "To SBC storage" : "Quick sell"}
                    </span>
                  </div>
                )}
              </motion.li>
            );
          })}
        </ul>

        {/* sticky actions with a fade so the cards scroll under them */}
        <motion.div className="sticky bottom-0 z-10 mt-8 w-full bg-[linear-gradient(to_top,rgb(var(--bg-0)/.97)_55%,transparent)] pb-[max(1.25rem,var(--safe-bottom))] pt-8"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.4 + Math.min(players.length, 12) * 0.06 }}>
          {preview ? (
            <div className="mx-auto flex max-w-md flex-col gap-2">
              <BuyButtons pack={pack} coins={preview.coins} points={preview.points} onBuy={(_, cur) => preview.onBuy(cur)} onTopUp={preview.onTopUp} big />
              <Button ref={sendRef} variant="ghost" size="md" block onClick={preview.onClose}>Not now</Button>
            </div>
          ) : (
            <div className="mx-auto flex max-w-xl flex-col items-stretch gap-2 sm:flex-row sm:justify-center">
              {sellable && dupes > 0 && (
                <Button variant="outline" size="lg" onClick={allDupesSell} className="!font-sans !text-[0.9375rem] !font-semibold !tracking-normal">Sell all duplicates</Button>
              )}
              <Button ref={sendRef} variant="gold" size="lg" magnetic sheen onClick={confirm} className="uppercase tracking-[.08em]">
                {sells.length ? <>Confirm · sell {sells.length} <span className="ml-1 inline-flex items-center gap-1 rounded-md bg-black/15 px-1.5 font-sans text-small font-bold normal-case tracking-normal"><CoinIcon className="h-4 w-4" />+{fmt(gain)}</span></> : "Send all to club"}
              </Button>
            </div>
          )}
          {!preview && stores.length > 0 && <p className="mt-2 text-center text-[12px] text-fg-3">{stores.length} to SBC storage (use them in Squad Challenges).</p>}
        </motion.div>
      </div>
    </motion.div>
  );
}
