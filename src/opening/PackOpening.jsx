import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionTemplate } from "framer-motion";
import PlayerCard from "../components/PlayerCard.jsx";
import { Flag, Crest } from "../components/Emblems.jsx";
import PlayerSilhouette from "../components/PlayerSilhouette.jsx";
import { looksFor } from "../components/PlayerAvatar.jsx";
import useTilt from "../components/useTilt.js";
import { Button, Badge, useFocusTrap, useScrollLock, useMedia } from "../ui/index.js";
import { usePrefersReducedMotion } from "../motion.js";
import { RARITY, clubOf, nationOf, nationLabel, clubLabel } from "../players.js";
import { cardKey, isWalkout, sellValue } from "../odds.js";
import BuyButtons from "../components/BuyButtons.jsx";
import { CoinIcon } from "../components/Icons.jsx";
import { fmt } from "../data.js";
import { Shirt, Archive, Crown } from "lucide-react";

// Pack opening, "obsidian" edition: black space, LED light, studio light, typography.
//
// Timeline (seconds from the moment the overlay opens):
//   0.0–1.0  the screen fades to black; a 16×10 LED dot matrix lights up in a wave from
//            left to right and draws the player's national flag
//   1.2–2.2  the LED flag drifts up and dims to 50%; a light beam projects the club crest
//            (monochrome) and the position in thin, widely spaced type
//   2.4–3.4  the light goes out; a matt black shield card comes forward out of the dark,
//            edged with a 1px line of light in the rarity colour, a studio glint crossing it
//   3.5–5.0  inside the card the details light up 0.35 s apart: flag, crest, position and
//            rating, name and six stats, and last the rim-lit portrait
// Then the card tilts toward the pointer, "To club →" fades in at the bottom, and
// "Skip animation" sits top right the whole time. Two big pulls play a double walkout.
// Background colour, glow and curves: #050507, rarity glow (gold / neon / platinum),
// ease [0.16, 1, 0.3, 1]. Everything animated is opacity or transform.
export const EASE = [0.16, 1, 0.3, 1];
const T = { led: 0, project: 1.2, card: 2.4, fill: 3.5, step: 0.35, done: 5.3 };
const GLOW = { gold: "#F59E0B", weekly: "#F59E0B", bronze: "#F59E0B", star: "#FBBF24", legend: "#FDE68A", silver: "#F5D78E" };
const COLS = 16, ROWS = 10;
const COLS_SM = 10, ROWS_SM = 6; // phones: a quarter of the dots, still reads as the flag
const SPRING = { type: "spring", stiffness: 260, damping: 20 };

// Colour of the flag at (x, y) in its 60×40 design space (same rules as Emblems.Flag).
function flagColorAt(f, x, y) {
  if (!f) return null;
  if (f.v) return f.v[Math.min(f.v.length - 1, Math.floor((x / 60) * f.v.length))];
  if (f.h) {
    if (f.sun && Math.hypot(x - 30, y - 20) < 4.6) return f.sun;
    const w = f.w || f.h.map(() => 1), tot = w.reduce((a, b) => a + b, 0); let acc = 0;
    for (let i = 0; i < f.h.length; i++) { acc += (40 * w[i]) / tot; if (y < acc) return f.h[i]; }
    return f.h[f.h.length - 1];
  }
  if (f.cross) {
    if (f.cross[2] && ((x >= 19 && x < 23) || (y >= 18 && y < 22))) return f.cross[2];
    if ((x >= 17 && x < 25) || (y >= 16 && y < 24)) return f.cross[1];
    return f.cross[0];
  }
  if (f.gcross) return (x >= 26 && x < 34) || (y >= 16 && y < 24) ? f.gcross[1] : f.gcross[0];
  if (f.disc) return Math.hypot(x - 30, y - 20) < 11 ? f.disc[1] : f.disc[0];
  if (f.brazil) return Math.hypot(x - 30, y - 20) < 8.5 ? "#002776" : Math.abs(x - 30) / 25 + Math.abs(y - 20) / 15 <= 1 ? "#ffdf00" : "#009c3b";
  return null;
}
// Real-player nations without a flag design: the three-letter code drawn in LEDs.
function codeGrid(code, color, cols, rows) {
  const c = document.createElement("canvas"); c.width = cols; c.height = rows;
  const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, cols, rows);
  g.fillStyle = "#fff"; g.font = "bold 8px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(code, cols / 2, rows / 2 + 0.5);
  const d = g.getImageData(0, 0, cols, rows).data;
  return Array.from({ length: cols * rows }, (_, k) => (d[k * 4] > 90 ? color : null));
}
const lum = hex => { const n = parseInt(hex.slice(1, 7), 16); return (0.3 * ((n >> 16) & 255) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
function ledsFor(p, glow, cols, rows) {
  const f = nationOf(p.nation)?.f;
  if (!f) return codeGrid((p.nationName || String(p.nation || "").slice(2) || "???").replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase(), glow, cols, rows);
  return Array.from({ length: cols * rows }, (_, k) => {
    const cx = k % cols, cy = Math.floor(k / cols);
    return flagColorAt(f, ((cx + 0.5) * 60) / cols, ((cy + 0.5) * 40) / rows);
  });
}

// The LED matrix: round diodes, each with a soft halo (one shadow layer only — phones don't
// need the second, bigger glow layer, which is the expensive part at ~100+ diodes); dark flag
// colours stay as unlit diodes.
function LedFlag({ leds, size, cols, big }) {
  const flicker = useMemo(() => new Set(Array.from({ length: 9 }, () => Math.floor(Math.random() * leds.length))), [leds.length]);
  return (
    <motion.div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, ${size}px)`, gap: size * 0.42 }}
      initial="off" animate="on" variants={{ on: { transition: { staggerChildren: 0 } } }}>
      {leds.map((c, k) => {
        const col = k % cols, row = Math.floor(k / cols), lit = c && lum(c) > 0.09;
        return (
          <motion.span key={k} className={`block rounded-full ${flicker.has(k) && lit ? "led-flicker" : ""}`}
            style={{ width: size, height: size, background: lit ? `radial-gradient(circle at 38% 34%, #fff 0 18%, ${c} 46%)` : "#141418",
              boxShadow: lit ? (big ? `0 0 ${size * 0.7}px ${size * 0.12}px ${c}cc, 0 0 ${size * 2.2}px ${c}55` : `0 0 ${size * 0.9}px ${size * 0.15}px ${c}aa`) : "inset 0 0 0 1px rgba(255,255,255,.04)" }}
            variants={{ off: { opacity: 0, scale: 0.4 }, on: { opacity: lit ? 1 : 0.55, scale: 1, transition: { delay: 0.18 + col * 0.042 + row * 0.006, duration: 0.42, ease: EASE } } }} />
        );
      })}
    </motion.div>
  );
}

// Shield outline in a w×h box (top corners rounded, pointed base).
const shieldPath = (w, h) => {
  const r = w * 0.08, b = h * 0.86, tip = h;
  return `M${r} 0 H${w - r} Q${w} 0 ${w} ${r} V${b - w * 0.1} Q${w} ${b} ${w * 0.88} ${b + h * 0.035} L${w / 2} ${tip} L${w * 0.12} ${b + h * 0.035} Q0 ${b} 0 ${b - w * 0.1} V${r} Q0 0 ${r} 0 Z`;
};

// The black monolith card and its contents.
function ObsidianCard({ p, glow, w, start, sm }) {
  const gid = useId().replace(/:/g, "");
  const h = Math.round(w * 1.48), path = shieldPath(w, h);
  const { rx, ry, gx, gy, handlers } = useTilt({ baseY: 0, baseX: 0, max: 9 });
  const [hover, setHover] = useState(false);
  const glint = useMotionTemplate`radial-gradient(60% 45% at ${gx}% ${gy}%, rgba(255,255,255,.10), transparent 70%)`;
  const s = w / 300; // type scales with the card
  const at = n => ({ delay: start + n * T.step });
  const show = (n, extra = {}) => ({ initial: { opacity: 0, ...extra.from }, animate: { opacity: 1, x: 0, y: 0, scale: 1 }, transition: { ...at(n), duration: 0.9, ease: EASE } });
  const stats = p.stats || [];
  // Icons get a pale pearl-and-gold face instead of the dark obsidian one, with dark ink text.
  const isIcon = p.icon === true;
  const ink = isIcon ? "#4a3414" : "#ffffff";
  const inkSoft = isIcon ? "rgba(74,52,20,.55)" : "rgba(255,255,255,.55)";
  return (
    <motion.div className="relative" style={{ width: w, height: h, perspective: 1200 }} {...handlers}
      onPointerEnter={e => e.pointerType !== "touch" && setHover(true)} onPointerLeave={e => { handlers.onPointerLeave(e); setHover(false); }}>
      <motion.div className="relative h-full w-full" style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}>
        {/* soft rarity light behind the card */}
        <div aria-hidden="true" className="absolute -inset-[18%] rounded-full" style={{ background: `radial-gradient(closest-side, ${glow}26, transparent 70%)` }} />
        <svg viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id={`obs-face-${gid}`} x1="0" y1="0" x2="1" y2="1">
              {isIcon ? (<>
                <stop offset="0" stopColor="#fbf7ec" /><stop offset=".4" stopColor="#f0e6ce" />
                <stop offset=".75" stopColor="#e7d8ae" /><stop offset="1" stopColor="#d8c083" />
              </>) : (<>
                <stop offset="0" stopColor={glow} stopOpacity=".9" /><stop offset=".35" stopColor={glow} stopOpacity=".5" />
                <stop offset=".7" stopColor="#1a1408" /><stop offset="1" stopColor="#0a0804" />
              </>)}
            </linearGradient>
            {sm && <filter id="obs-edge" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2" /></filter>}
          </defs>
          {/* SVG blur filters are a known iOS Safari crash/perf risk (forces software rendering);
              phones get a plain, unfiltered wider stroke instead of the blurred glow edge. */}
          <path d={path} fill="none" stroke={glow} strokeWidth={sm ? 3 : 1.5} opacity={sm ? ".55" : ".7"} filter={sm ? "url(#obs-edge)" : undefined} />
          <path d={path} fill={`url(#obs-face-${gid})`} />
          <path d={path} fill={isIcon ? "#fff" : "#000"} opacity={isIcon ? ".1" : ".28"} />
          <path d={path} fill="none" stroke={glow} strokeWidth="1" />
          <path d={`M${w * 0.08} 1 H${w * 0.92}`} stroke={isIcon ? "#4a3414" : "#fff"} strokeOpacity=".22" strokeWidth="1" />
        </svg>
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `path("${path}")` }}>
          {/* studio glint crossing the surface, then following the pointer */}
          <motion.div aria-hidden="true" className="absolute -inset-y-10 w-[45%] -skew-x-[18deg]"
            style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,.13), transparent)" }}
            initial={{ x: -w }} animate={{ x: w * 1.6 }} transition={{ delay: start - 0.7, duration: 1.6, ease: EASE }} />
          <motion.div aria-hidden="true" className="absolute inset-0 transition-opacity duration-500" style={{ backgroundImage: glint, opacity: hover ? 1 : 0 }} />

          {/* 5. portrait out of the shadow, rim lit */}
          <motion.div className="absolute" style={{ right: -10 * s, top: 18 * s, width: 210 * s }}
            {...show(4, { from: { y: 14 * s, scale: 0.97 } })}>
            <div style={{ maskImage: "linear-gradient(180deg,#000 45%,transparent 80%)", WebkitMaskImage: "linear-gradient(180deg,#000 45%,transparent 80%)" }}>
              {p.cutout
                ? <img src={p.cutout} alt="" draggable={false} className="w-full" style={{ filter: isIcon ? `brightness(.95) contrast(1.05) drop-shadow(0 0 1px ${glow}) drop-shadow(0 0 8px ${glow}66)` : `brightness(.55) contrast(1.1) drop-shadow(0 0 1px ${glow}) drop-shadow(0 0 8px ${glow}66)` }} />
                : <PlayerSilhouette {...looksFor(p, clubOf(p.club))} rim={glow} className="w-full" style={{ filter: `brightness(.62) saturate(.5) drop-shadow(0 0 1px ${glow}) drop-shadow(0 0 8px ${glow}66)` }} />}
            </div>
          </motion.div>

          {/* left column: 3. rating + position, 1. flag, 2. crest */}
          <div className="absolute flex flex-col items-start" style={{ left: 26 * s, top: 30 * s }}>
            <motion.div className="font-sans font-extralight leading-[.85]" style={{ fontSize: 66 * s, letterSpacing: "-.02em", color: ink }} {...show(2, { from: { y: 6 } })}>{p.rating}</motion.div>
            <motion.div className="mt-1 font-sans font-medium uppercase" style={{ fontSize: 13 * s, letterSpacing: ".3em", color: isIcon ? "#9c7a34" : glow }} {...show(2, { from: { y: 6 } })}>{p.pos}</motion.div>
            {isIcon && <motion.div className="mt-2" {...show(2, { from: { y: 6 } })}><Crown style={{ width: 20 * s, height: 20 * s, color: "#b38a3f" }} strokeWidth={2.5} /></motion.div>}
            <motion.div className="mt-4" style={{ width: 30 * s }} {...show(0, { from: { scale: 1.3 } })}>
              <Flag id={p.nation} label={p.nationName} className="w-full rounded-[2px]" />
            </motion.div>
            <motion.div className="mt-3" style={{ width: 28 * s }} {...show(1, { from: { scale: 1.3 } })}>
              <Crest id={p.club} src={p.badge} className="w-full" style={{ filter: "drop-shadow(0 2px 4px rgba(0,0,0,.5))" }} />
            </motion.div>
          </div>

          {/* 4. name and stats */}
          <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: 234 * s }}>
            <motion.div className="text-center font-sans uppercase" style={{ fontSize: 9.5 * s, letterSpacing: ".42em", color: inkSoft }} {...show(3, { from: { y: 6 } })}>{p.first}</motion.div>
            <motion.div className="mt-1 max-w-[88%] overflow-hidden text-ellipsis whitespace-nowrap text-center font-sans font-medium uppercase" style={{ fontSize: 19 * s, letterSpacing: ".22em", color: ink }} {...show(3, { from: { y: 6 } })}>{p.name}</motion.div>
            <motion.div className="my-2.5 h-px" style={{ width: 150 * s, background: `linear-gradient(90deg, transparent, ${glow}, transparent)` }}
              initial={{ scaleX: 0, opacity: 0 }} animate={{ scaleX: 1, opacity: 1 }} transition={{ ...at(3), duration: 0.9, ease: EASE }} />
            <motion.div className="grid grid-flow-col grid-rows-3 gap-y-1" style={{ columnGap: 40 * s, color: ink }} {...show(3, { from: { y: 8 } })}>
              {stats.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3" style={{ width: 66 * s }}>
                  <span className="font-sans font-medium" style={{ fontSize: 9.5 * s, letterSpacing: ".22em", color: inkSoft }}>{k}</span>
                  <span className="num font-sans font-light" style={{ fontSize: 15 * s, color: ink }}>{v}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// Background: still black, but alive. Everything moves by transform/opacity (CSS loops in
// index.css, .obs-*), so the compositor runs it without repaints.
// Phones skip the heaviest layers outright (the spinning full-screen conic-gradient rays, both
// studio beams, the 3D floor grid and the 26 dust particles): each is cheap alone but iOS Safari
// struggles to keep all of them composited at once on a phone GPU, which is what was crashing
// the tab on a real iPhone. The breathing glow and the two drifting orbs are what reads from a
// phone's distance anyway.
function Backdrop({ glow, lit, phone }) {
  return (
    <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2, ease: EASE }}>
      {/* main glow, brighter once the card is out */}
      <motion.div className="obs-breathe absolute left-1/2 top-1/2 h-[120vmin] w-[120vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
        animate={{ opacity: lit ? 1 : 0.7 }} transition={{ duration: 1.2, ease: EASE }}
        style={{ background: `radial-gradient(closest-side, ${glow}55, ${glow}1c 45%, transparent 72%)` }} />
      {!phone && (
        <>
          {/* slow light rays turning behind the centre */}
          <div className="absolute left-1/2 top-1/2 h-[170vmax] w-[170vmax] -translate-x-1/2 -translate-y-1/2 opacity-60"
            style={{ maskImage: "radial-gradient(closest-side, #000 10%, transparent 62%)", WebkitMaskImage: "radial-gradient(closest-side, #000 10%, transparent 62%)" }}>
            <div className="obs-rays h-full w-full" style={{ background: `repeating-conic-gradient(from 0deg, ${glow}24 0deg 5deg, transparent 5deg 22deg)` }} />
          </div>
          {/* studio beams sweeping from the top */}
          <div className="obs-beam-a absolute -top-[10%] left-[18%] h-[130%] w-[34vmin] origin-top" style={{ background: `linear-gradient(90deg, transparent, ${glow}30 50%, transparent)`, clipPath: "polygon(44% 0, 56% 0, 100% 100%, 0 100%)", maskImage: "linear-gradient(180deg,#000,transparent 78%)", WebkitMaskImage: "linear-gradient(180deg,#000,transparent 78%)" }} />
          <div className="obs-beam-b absolute -top-[10%] right-[18%] h-[130%] w-[28vmin] origin-top" style={{ background: "linear-gradient(90deg, transparent, rgba(248,250,252,.14) 50%, transparent)", clipPath: "polygon(44% 0, 56% 0, 100% 100%, 0 100%)", maskImage: "linear-gradient(180deg,#000,transparent 72%)", WebkitMaskImage: "linear-gradient(180deg,#000,transparent 72%)" }} />
          {/* reflective floor grid in perspective, slowly flowing toward the viewer */}
          <div className="absolute inset-x-0 bottom-0 h-[42%] [perspective:500px]" style={{ maskImage: "linear-gradient(0deg, #000 10%, transparent 95%)", WebkitMaskImage: "linear-gradient(0deg, #000 10%, transparent 95%)" }}>
            <div className="obs-floor absolute -inset-x-[50%] bottom-0 h-[200%] origin-bottom [transform:rotateX(68deg)]"
              style={{ backgroundImage: `linear-gradient(${glow}40 1px, transparent 1px), linear-gradient(90deg, ${glow}40 1px, transparent 1px)`, backgroundSize: "64px 64px" }} />
          </div>
          {/* dust in the light */}
          {DUST.map((d, i) => <span key={i} className="obs-dust absolute rounded-full bg-white" style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s, opacity: d.o, animationDuration: `${d.t}s`, animationDelay: `${-d.t * d.p}s` }} />)}
        </>
      )}
      {/* two coloured orbs drifting */}
      <div className="obs-orb-a absolute left-[8%] top-[12%] h-[55vmin] w-[55vmin] rounded-full" style={{ background: `radial-gradient(closest-side, ${glow}33, transparent 70%)` }} />
      <div className="obs-orb-b absolute bottom-[4%] right-[6%] h-[60vmin] w-[60vmin] rounded-full" style={{ background: `radial-gradient(closest-side, ${glow}22, transparent 70%)` }} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 50%, transparent 55%, rgba(0,0,0,.65))" }} />
    </motion.div>
  );
}
const DUST = Array.from({ length: 26 }, () => ({ x: Math.random() * 100, y: 30 + Math.random() * 70, s: 1 + Math.random() * 2.2, o: 0.15 + Math.random() * 0.45, t: 9 + Math.random() * 10, p: Math.random() }));

export default function PackOpening({ pack, players, clubKeys, onFinish, preview = null }) {
  // Cards that get their own walkout: up to two big pulls, else the best card.
  const walkouts = useMemo(() => { const w = players.filter(isWalkout).slice(0, 2); return w.length ? w : [players[0]]; }, [players]);
  const [ri, setRi] = useState(0);
  const best = walkouts[ri], rt = RARITY[best.tier];
  const glow = GLOW[best.tier] || "#F8FAFC";
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState(reduced ? "card" : "led"); // led → project → card → items
  const [skipped, setSkipped] = useState(reduced);
  const [canGo, setCanGo] = useState(reduced);
  const timers = useRef([]);
  const root = useRef(null), contRef = useRef(null);
  const sm = useMedia("(min-width: 640px)");
  const cardW = sm ? 300 : 248;
  const ledCols = sm ? COLS : COLS_SM, ledRows = sm ? ROWS : ROWS_SM;
  const leds = useMemo(() => ledsFor(best, glow, ledCols, ledRows), [best, glow, ledCols, ledRows]);

  useScrollLock(true);
  useFocusTrap(root, true);

  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  const run = () => {
    timers.current.forEach(clearTimeout); timers.current = [];
    later(T.project * 1000, () => setPhase("project"));
    later(T.card * 1000, () => setPhase("card"));
    later(T.done * 1000, () => setCanGo(true));
  };
  useEffect(() => { if (!reduced) run(); return () => timers.current.forEach(clearTimeout); }, []);

  const skip = useCallback(() => {
    timers.current.forEach(clearTimeout);
    setSkipped(true); setPhase("card");
    later(500, () => setCanGo(true));
  }, []);

  const double = walkouts.length > 1;
  // "To club →": the second walkout of a double first, then the pack summary.
  const next = useCallback(() => {
    if (ri < walkouts.length - 1) {
      setRi(r => r + 1); setCanGo(false); setSkipped(false); setPhase("led");
      later(30, () => { timers.current.forEach(clearTimeout); timers.current = []; run(); });
    } else setPhase("items");
  }, [ri, walkouts.length]);

  useEffect(() => {
    const onKey = e => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (!canGo && phase !== "items") skip();
      else if (phase === "card" && canGo) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, canGo, skip, next]);
  useEffect(() => { if (canGo && phase === "card") contRef.current?.focus({ preventScroll: true }); }, [canGo, phase, ri]);

  const bestLabel = `${best.rating} ${best.pos} ${best.first ? best.first + " " : ""}${best.name}, ${rt.label}${best.rare && !rt.neon ? ", rare" : ""}`;
  const ledSize = sm ? 13 : 9;
  // the card's contents start lighting up at 3.5 s, or almost at once after a skip
  const fillAt = skipped ? 0.25 : T.fill - T.card;

  return (
    <motion.div ref={root} role="dialog" aria-modal="true" aria-label={`${preview ? "Previewing" : "Opening"} ${pack.name}`} tabIndex={-1}
      className="fixed inset-0 z-[100] select-none overflow-hidden bg-[#050507] outline-none"
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.5, ease: EASE } }} exit={{ opacity: 0, transition: { duration: 0.4 } }}>
      <p className="sr-only" aria-live="polite">{phase === "card" && canGo ? `Best pull: ${bestLabel}.` : `Opening ${pack.name}.`}</p>

      {/* the room: rarity-coloured light that breathes, slow rays, drifting orbs, a lit floor */}
      {phase !== "items" && <Backdrop glow={glow} lit={phase === "card"} phone={!sm} />}

      <AnimatePresence mode="wait">
        {/* 0.0–2.2 s: LED flag, then the projected crest and position */}
        {(phase === "led" || phase === "project") && (
          <motion.div key={`intro${ri}`} aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center"
            exit={{ opacity: 0, transition: { duration: 0.5, ease: EASE } }}>
            <motion.div animate={phase === "project" ? { y: sm ? -110 : -80, opacity: 0.5, scale: 0.82 } : { y: 0, opacity: 1, scale: 1 }}
              transition={{ duration: 1, ease: EASE }}>
              <LedFlag leds={leds} size={ledSize} cols={ledCols} big={sm} />
            </motion.div>
            {phase === "project" && (
              <div className="absolute flex flex-col items-center" style={{ top: "50%", transform: `translateY(${sm ? -10 : -20}px)` }}>
                {/* the beam */}
                <motion.div className="absolute -top-[120px] h-[360px] w-[220px] origin-top"
                  style={{ background: `linear-gradient(180deg, ${glow}00, ${glow}22 40%, transparent 90%)`, clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)" }}
                  initial={{ scaleY: 0, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} transition={{ duration: 0.8, ease: EASE }} />
                <motion.div className="relative w-[74px] sm:w-[90px]" initial={{ opacity: 0, y: 14, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15, duration: 0.9, ease: EASE }}>
                  <Crest id={best.club} src={best.badge} className="w-full" style={{ filter: "drop-shadow(0 3px 6px rgba(0,0,0,.55))" }} />
                </motion.div>
                <motion.div className="relative mt-5 font-sans font-extralight uppercase text-white" style={{ fontSize: sm ? 56 : 42, letterSpacing: "0.3em", paddingLeft: "0.3em" }}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.9, ease: EASE }}>{best.pos}</motion.div>
                <motion.div className="relative mt-2 font-sans text-[11px] font-medium uppercase tracking-[.5em] text-white/45"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55, duration: 0.9, ease: EASE }}>{clubLabel(best)}</motion.div>
              </div>
            )}
          </motion.div>
        )}

        {/* 2.4 s on: the black monolith */}
        {phase === "card" && (
          <motion.div key={`card${ri}`} className="absolute inset-0 flex flex-col items-center justify-center px-4"
            exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.45, ease: EASE } }}>
            {double && (
              <motion.div className="mb-4 font-sans text-[11px] font-medium uppercase tracking-[.45em] text-white/50"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4, duration: 0.8 }}>Double walkout · {ri + 1} / 2</motion.div>
            )}
            <motion.div initial={skipped ? { opacity: 0, scale: 0.94 } : { opacity: 0, scale: 0.55, y: 40 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: skipped ? 0.6 : 1.0, ease: EASE }}>
              <ObsidianCard p={best} glow={glow} w={cardW} start={fillAt} sm={sm} />
            </motion.div>
            <motion.div className="mt-5 font-sans text-[11px] font-medium uppercase tracking-[.5em]" style={{ color: glow }}
              initial={{ opacity: 0 }} animate={{ opacity: canGo ? 0.85 : 0 }} transition={{ duration: 0.8, ease: EASE }}>
              {rt.label}{best.rare && !rt.neon ? " · Rare" : ""}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* bottom: one quiet button */}
      {phase === "card" && (
        <motion.div className="absolute inset-x-0 bottom-[max(1.75rem,var(--safe-bottom))] z-30 flex justify-center"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: canGo ? 1 : 0, y: canGo ? 0 : 10 }} transition={{ duration: 0.7, ease: EASE }}>
          <button ref={contRef} type="button" disabled={!canGo} onClick={next}
            className="rounded-full border border-white/15 bg-white/[.06] px-7 py-3 font-sans text-[12px] font-medium uppercase tracking-[.32em] text-white/85 transition-colors duration-300 hover:border-white/35 hover:bg-white/[.1] hover:text-white focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-white/60">
            {double && ri === 0 ? "Next walkout →" : "To club →"}
          </button>
        </motion.div>
      )}

      {/* skip, top right */}
      {phase !== "items" && !canGo && (
        <motion.button type="button" onClick={skip} className="absolute right-4 top-[max(1rem,var(--safe-top,0px))] z-40 font-sans text-[11px] font-medium uppercase tracking-[.3em] text-white/40 transition-colors hover:text-white/80 sm:right-7 sm:top-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.6 }}>
          Skip animation
        </motion.button>
      )}

      {/* everything in the pack */}
      {phase === "items" && <Summary players={players} pack={pack} clubKeys={clubKeys} onFinish={onFinish} preview={preview} />}
    </motion.div>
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
