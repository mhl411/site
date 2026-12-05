import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PackVisual from "../components/PackVisual.jsx";
import PlayerCard from "../components/PlayerCard.jsx";
import { Flag, Crest } from "../components/Emblems.jsx";
import Tunnel from "./Tunnel.jsx";
import Sparks from "./Sparks.jsx";
import Arch from "./Arch.jsx";
import Fireworks from "./Fireworks.jsx";
import { Button, Badge, useFocusTrap, useScrollLock, useMedia } from "../ui/index.js";
import { ease, usePrefersReducedMotion } from "../motion.js";
import { RARITY, nationOf, clubOf } from "../players.js";
import { cardKey } from "../odds.js";

// Timeline in ms from the moment the overlay opens.
export const T = { shake: 700, crack: 1100, burst: 2700, flag: 3500, rating: 4300, crest: 5100, reveal: 6400, cont: 7600 };
const ORDER = ["charge", "tunnel", "flag", "rating", "crest", "reveal", "items"];
const SPRING = { type: "spring", stiffness: 260, damping: 20 };
const SLAM = { type: "spring", stiffness: 420, damping: 22, mass: 0.9 };

// Shake keyframes that grow stronger (transform only).
const shakeX = Array.from({ length: 30 }, (_, i) => (i % 2 ? 1 : -1) * (1 + i * 0.45));
const shakeR = Array.from({ length: 30 }, (_, i) => (i % 2 ? -1 : 1) * (0.3 + i * 0.09));

// Full-screen pack opening.
//
// 1. charge:  the pack rises, shakes harder and harder, light cracks through the seams
// 2. tunnel:  a white burst, then the walkout tunnel
// 3. teaser:  nation flag, rating + position, club crest land one by one (0.8 s apart)
// 4. reveal:  the pack's own arch rises, the best card spins out of the light with a spark
//             burst; a big pull also gets fireworks (more of them the better the card)
// 5. items:   every card of the pack, then "Send all to club"
//
// Accessibility: a modal dialog with a focus trap and scroll lock. Escape skips the
// teaser, then continues. The best pull is announced to screen readers. With "reduce
// motion" turned on, the overlay goes straight to the reveal.
// Performance: loops are CSS (tunnel, rays, float), the burst uses WAAPI, the charge glow
// is a scaled radial gradient instead of an animated box-shadow, and no filter is animated.
export default function PackOpening({ pack, players, clubKeys, onFinish }) {
  const best = players[0], rt = RARITY[best.tier];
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

  // Escape: skip the teaser, then continue to the summary once that is allowed.
  useEffect(() => {
    const onKey = e => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (charging || teaser) skip();
      else if (step === "reveal" && canGo) setStep("items");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [charging, teaser, step, canGo, skip]);

  // Move focus to "Continue" as soon as it can be pressed.
  useEffect(() => { if (canGo && step === "reveal") contRef.current?.focus({ preventScroll: true }); }, [canGo, step]);

  const sparkColors = useMemo(() => [c1, c2, "#ffffff", c1, "#fff6c8"], [c1, c2]);
  // Fireworks level: legend 3, Season Star or 90+ 2, 86+ 1, otherwise none.
  const fw = best.tier === "legend" ? 3 : best.tier === "star" || best.rating >= 90 ? 2 : best.rating >= 86 ? 1 : 0;
  const fwColors = useMemo(() => [c1, c2, "#ffffff", "#fde68a", c1], [c1, c2]);
  const bigFlash = beat === 1 || step === "reveal";
  const bestLabel = `${best.rating} ${best.pos} ${best.first ? best.first + " " : ""}${best.name}, ${rt.label}${best.rare && !rt.neon ? ", rare" : ""}`;

  return (
    <motion.div ref={root} role="dialog" aria-modal="true" aria-label={`Opening ${pack.name}`} tabIndex={-1}
      className="fixed inset-0 z-[100] select-none overflow-hidden outline-none"
      initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      {/* screen-reader status */}
      <p className="sr-only" aria-live="polite">
        {charging ? `Opening ${pack.name}.` : teaser ? "Revealing your best pull." : `Best pull: ${bestLabel}.`}
      </p>

      {/* darken the page */}
      <motion.div aria-hidden="true" className="absolute inset-0 bg-bg-0" initial={{ opacity: 0 }} animate={{ opacity: 0.96 }} transition={{ duration: 0.5 }} />

      {/* tunnel behind everything after the burst */}
      {!charging && <Tunnel c1={c1} c2={c2} dim={step === "items"} />}

      {/* stage 1: the pack grows, shakes, light breaks through the seams */}
      <AnimatePresence>
        {charging && (
          <motion.div key="pack" aria-hidden="true" className="absolute inset-0 flex items-center justify-center"
            exit={{ scale: 1.9, opacity: 0, transition: { duration: 0.32, ease: ease.in } }}>
            <div className="absolute h-[70vmin] w-[70vmin] rounded-full"
              style={{ background: `radial-gradient(closest-side, ${c1}, ${c2}55 45%, transparent 70%)`, animation: `charge-glow ${T.burst}ms cubic-bezier(.7,0,.84,0) both` }} />
            <motion.div className="absolute h-[120vmin] w-[120vmin]"
              style={{ background: `repeating-conic-gradient(from 0deg, ${c1}66 0 4deg, transparent 4deg 14deg)`, maskImage: "radial-gradient(closest-side, #000 20%, transparent)", WebkitMaskImage: "radial-gradient(closest-side, #000 20%, transparent)" }}
              initial={{ opacity: 0, rotate: 0, scale: 0.5 }} animate={{ opacity: [0, 0, 0.9], rotate: 60, scale: 1.1 }} transition={{ duration: T.burst / 1000, ease: ease.in }} />
            <motion.div style={{ perspective: 1000 }}
              initial={{ scale: 0.45, y: 160, opacity: 0, rotateY: -30 }} animate={{ scale: sm ? 1.25 : 1.05, y: 0, opacity: 1, rotateY: 0 }}
              transition={{ type: "spring", stiffness: 90, damping: 14 }}>
              <motion.div className="relative" animate={{ x: [0, ...shakeX, 0], rotate: [0, ...shakeR, 0] }}
                transition={{ delay: T.shake / 1000, duration: (T.burst - T.shake) / 1000, ease: "linear" }}>
                {/* light behind the pack, swells with the shake */}
                <div className="absolute -inset-[30%] rounded-full"
                  style={{ background: `radial-gradient(closest-side, ${c1}, transparent)`, animation: `charge-glow ${T.burst}ms cubic-bezier(.7,0,.84,0) both` }} />
                <PackVisual pack={pack} w={220} rx={4} ry={-12} hovered />
                <Seams color={c1} />
              </motion.div>
            </motion.div>
            <motion.p className="absolute bottom-[12vh] font-display text-small font-bold uppercase tracking-[.5em] text-fg-2"
              initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.4, 1] }} transition={{ delay: 0.6, duration: 1.6 }}>{pack.name}</motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* flash on every beat (opacity only) */}
      <AnimatePresence>
        {beat > 0 && (
          <motion.div key={beat} aria-hidden="true" className="pointer-events-none absolute inset-0 z-30"
            style={{ background: bigFlash ? `radial-gradient(circle, #fff 0%, ${c1} 45%, ${c2} 100%)` : `radial-gradient(circle, ${c1}66, transparent 70%)` }}
            initial={{ opacity: bigFlash ? 1 : 0.8 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }}
            transition={{ duration: beat === 1 ? 0.9 : step === "reveal" ? 1.1 : 0.5, ease: ease.out }} />
        )}
      </AnimatePresence>

      {/* stage 2: teaser in the tunnel */}
      <AnimatePresence>
        {teaser && (
          <motion.div key="teaser" aria-hidden="true" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6 px-4"
            exit={{ scale: 1.5, opacity: 0, transition: { duration: 0.35, ease: ease.in } }}>
            <div className="flex items-center gap-[4vmin]">
              {at("flag") && (
                <motion.div layout transition={SPRING} className="relative">
                  <Shock color={c1} />
                  <motion.div initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={SLAM}>
                    <Flag id={best.nation} className="w-[26vmin] max-w-[220px]" style={{ filter: `drop-shadow(0 0 24px ${c1})` }} />
                  </motion.div>
                </motion.div>
              )}
              {at("rating") && (
                <motion.div layout transition={SPRING} className="relative flex flex-col items-center">
                  <Shock color={c2} />
                  <motion.div className="num font-display font-black leading-[.8] text-fg-1" style={{ fontSize: "min(26vmin, 190px)", textShadow: `0 0 30px ${c1}, 0 0 80px ${c2}` }}
                    initial={{ scale: 2.6, opacity: 0, y: -20 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={SLAM}>{best.rating}</motion.div>
                  <motion.div className="mt-2 font-display font-bold uppercase tracking-[.2em]" style={{ fontSize: "min(8vmin, 56px)", color: c1 }}
                    initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ ...SPRING, delay: 0.15 }}>{best.pos}</motion.div>
                </motion.div>
              )}
              {at("crest") && (
                <motion.div layout transition={SPRING} className="relative">
                  <Shock color={c1} />
                  <motion.div initial={{ scale: 0, rotate: -200, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15 }}>
                    <Crest id={best.club} className="w-[22vmin] max-w-[170px]" style={{ filter: `drop-shadow(0 0 22px ${c1})` }} />
                  </motion.div>
                </motion.div>
              )}
            </div>
            <div className="flex min-h-8 flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center font-display text-[1rem] font-semibold uppercase tracking-[.3em] text-fg-1/80 sm:text-[1.125rem]">
              {at("flag") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{nationOf(best.nation)?.name}</motion.span>}
              {at("crest") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ color: c1 }}>·</motion.span>}
              {at("crest") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{clubOf(best.club)?.name}</motion.span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* stage 3: the card flies out of the light */}
      {step === "reveal" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4">
          <motion.div aria-hidden="true" className="absolute h-[110vmin] w-[110vmin]" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ scale: { type: "spring", stiffness: 60, damping: 14 }, opacity: { duration: 0.4 } }}>
            <div className="decor-loop h-full w-full animate-spin-slower"
              style={{ background: `repeating-conic-gradient(from 0deg, ${c1}55 0 5deg, transparent 5deg 16deg)`, maskImage: "radial-gradient(closest-side, #000 15%, transparent 75%)", WebkitMaskImage: "radial-gradient(closest-side, #000 15%, transparent 75%)" }} />
          </motion.div>
          <motion.div aria-hidden="true" className="absolute h-[60vmin] w-[60vmin]" initial={{ scale: 3, opacity: 1 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.9, ease: ease.out }}>
            <div className="reveal-glow decor-loop h-full w-full rounded-full" style={{ background: `radial-gradient(closest-side, ${c1}cc, ${c2}44 50%, transparent)` }} />
          </motion.div>
          {fw > 0 && <Fireworks colors={fwColors} level={fw} delay={reduced ? 0 : 700} />}
          <Sparks colors={sparkColors} />

          <div className="relative">
            <Arch packId={pack.id} width={cardW * (sm ? 1.85 : 1.6)} offsetY={-cardW * 1.2} />
            <motion.div className="relative" style={{ perspective: 1400 }}
              initial={{ scale: 0.1, rotateY: -540, y: 80, opacity: 0 }}
              animate={{ scale: 1, rotateY: 0, y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 55, damping: 12, mass: 1.1, opacity: { duration: 0.25 } }}>
              <div className="decor-loop animate-float [animation-delay:1.4s]">
                <PlayerCard p={best} w={cardW} interactive />
              </div>
            </motion.div>
          </div>

          <motion.div className="relative mt-6 flex flex-col items-center gap-4 sm:mt-8" initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: canGo ? 1 : 0, y: canGo ? 0 : 20 }} transition={SPRING}>
            <div className="font-display text-small font-bold uppercase tracking-[.45em]" style={{ color: c1 }}>{rt.label}{best.rare && !rt.neon ? " · Rare" : ""}</div>
            <Button ref={contRef} size="xl" disabled={!canGo} sheen onClick={() => setStep("items")}
              className="min-w-[220px] uppercase tracking-[.16em] !text-bg-0"
              style={{ background: `linear-gradient(135deg, #fff, ${c1})`, boxShadow: `inset 0 1px 0 rgb(255 255 255 / .6), 0 12px 40px -10px ${c1}` }}>
              Continue
            </Button>
          </motion.div>
        </div>
      )}

      {/* stage 4: everything in the pack */}
      {step === "items" && <Summary players={players} pack={pack} clubKeys={clubKeys} onFinish={onFinish} />}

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

// Glowing cracks drawn over the pack face (stroke drawing, one-shot).
function Seams({ color }) {
  const paths = ["M110 8 L98 70 L122 120 L96 182 L118 250 L104 312", "M8 120 L60 132 L98 118", "M212 196 L160 184 L120 200 L118 250", "M30 300 L80 262 L98 238"];
  return (
    <svg viewBox="0 0 220 319" className="pointer-events-none absolute left-1/2 top-1/2 h-[319px] w-[220px]"
      style={{ transform: "translate(-50%,-50%) translateZ(20px)", filter: `drop-shadow(0 0 6px ${color}) drop-shadow(0 0 16px ${color})` }}>
      {paths.map((d, i) => (
        <g key={i}>
          <motion.path d={d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: T.crack / 1000 + i * 0.28, duration: 0.9, ease: ease.out }} />
          <motion.path d={d} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: T.crack / 1000 + i * 0.28 + 0.1, duration: 0.9, ease: ease.out }} />
        </g>
      ))}
    </svg>
  );
}

// Expanding ring behind a teaser element as it lands. The glow is drawn once; only scale
// and opacity change.
const Shock = ({ color }) => (
  <motion.div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -ml-20 -mt-20 h-40 w-40 rounded-full border-2"
    style={{ borderColor: color, boxShadow: `0 0 30px ${color}, inset 0 0 30px ${color}` }}
    initial={{ scale: 0.3, opacity: 1 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: 0.8, ease: ease.out }} />
);

// Every card from the pack, best first, with duplicates marked.
function Summary({ players, pack, clubKeys, onFinish }) {
  const seen = new Set(clubKeys);
  const dup = players.map(p => { const k = cardKey(p), d = seen.has(k); seen.add(k); return d; });
  const dupes = dup.filter(Boolean).length;
  const avg = Math.round(players.reduce((a, p) => a + p.rating, 0) / players.length);
  const rare = players.filter(p => p.rare).length;
  const sm = useMedia("(min-width: 640px)"), xl = useMedia("(min-width: 1100px)");
  const w = xl ? 168 : sm ? 150 : 140;
  const sendRef = useRef(null);
  useEffect(() => { const id = setTimeout(() => sendRef.current?.focus({ preventScroll: true }), 300); return () => clearTimeout(id); }, []);
  const facts = [["Items", players.length], ["Rare", rare], ["Avg rating", avg], ...(dupes ? [["Duplicates", dupes, "text-danger"]] : [])];

  return (
    <motion.div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <div className="mx-auto flex min-h-full max-w-content flex-col items-center px-4 pt-10 sm:px-8">
        <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING} className="text-center">
          <div className="text-label font-semibold uppercase tracking-[.3em] text-fg-3">{pack.name}</div>
          <h2 className="mt-1.5 font-display text-[clamp(2.25rem,6vw,3.25rem)] font-black uppercase leading-none tracking-wide text-fg-1">Pack summary</h2>
          <dl className="mt-4 flex flex-wrap justify-center gap-2">
            {facts.map(([k, v, cls]) => (
              <div key={k} className="flex items-baseline gap-2 rounded-field border border-line bg-bg-1/70 px-3 py-1.5">
                <dt className="text-label uppercase text-fg-3">{k}</dt>
                <dd className={`num font-display text-[1.25rem] font-bold leading-none ${cls || "text-fg-1"}`}>{v}</dd>
              </div>
            ))}
          </dl>
        </motion.div>

        <ul className="mt-8 grid w-full max-w-[1100px] justify-center gap-x-3 gap-y-6 [perspective:1200px] sm:gap-x-4" style={{ gridTemplateColumns: `repeat(auto-fill, ${w}px)` }}>
          {players.map((p, i) => (
            <motion.li key={p.uid} className="relative"
              initial={{ rotateY: 100, opacity: 0, y: 40 }} animate={{ rotateY: 0, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.2 + Math.min(i, 12) * 0.06 }}>
              {i === 0 && <Badge variant="solid" tone="neutral" size="sm" className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 !bg-fg-1 !text-bg-0">Best pull</Badge>}
              {dup[i] && <Badge variant="solid" tone="danger" size="sm" className="absolute -bottom-2.5 left-1/2 z-10 -translate-x-1/2">Duplicate</Badge>}
              <PlayerCard p={p} w={w} glow={i === 0} interactive />
            </motion.li>
          ))}
        </ul>

        {/* sticky action with a fade so the cards scroll under it */}
        <motion.div className="sticky bottom-0 z-10 mt-8 flex w-full justify-center bg-[linear-gradient(to_top,rgb(var(--bg-0)/.95)_40%,transparent)] pb-[max(1.5rem,var(--safe-bottom))] pt-8"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.4 + Math.min(players.length, 12) * 0.06 }}>
          <Button ref={sendRef} variant="gold" size="xl" magnetic sheen onClick={() => onFinish(players)} className="uppercase tracking-[.12em]">
            Send all to club
          </Button>
        </motion.div>
      </div>
    </motion.div>
  );
}
