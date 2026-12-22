import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Flag, Crest } from "../components/Emblems.jsx";
import PlayerSilhouette from "../components/PlayerSilhouette.jsx";
import { looksFor } from "../components/PlayerAvatar.jsx";
import { clubOf, nationLabel, clubLabel, leagueOf, leagueName } from "../players.js";
import { ease, spring } from "../motion.js";
import { sfx } from "../sfx.js";

// Scenes of the pack-opening walkout. Own design: night stadium, floodlights, a striped pitch,
// light in the colour of the card's rarity. No EA assets, sounds or animations are used.
// Everything that moves is transform or opacity; the only canvas is a 2D one for confetti and
// fireworks (no WebGL: it flickered on the owner's hybrid-GPU laptop).

const E = ease.out;
export const POS_NAME = {
  GK: "Goalkeeper", CB: "Centre back", LB: "Left back", RB: "Right back", CDM: "Defensive midfielder", CM: "Central midfielder",
  CAM: "Attacking midfielder", LW: "Left winger", RW: "Right winger", ST: "Striker", LM: "Left midfielder", RM: "Right midfielder", CF: "Centre forward",
};
const posName = pos => POS_NAME[pos] || pos;

// A scene is a full-screen centred stack that fades in and out.
const Scene = ({ children, className = "" }) => (
  <motion.div className={`absolute inset-0 flex flex-col items-center justify-center px-4 text-center ${className}`}
    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.22, ease: E } }} transition={{ duration: 0.2, ease: E }}>
    {children}
  </motion.div>
);
const Kicker = ({ children, accent, delay = 0.1 }) => (
  <motion.div className="mb-5 flex items-center gap-3 font-display text-[13px] font-bold uppercase tracking-[.45em]" style={{ color: accent }}
    initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.5, ease: E }}>
    <span className="h-px w-8" style={{ background: accent }} />{children}<span className="h-px w-8" style={{ background: accent }} />
  </motion.div>
);
// a light bar that sweeps once across its parent
const Sweep = ({ delay = 0.5 }) => (
  <motion.div aria-hidden="true" className="pointer-events-none absolute -inset-y-4 w-1/3 -skew-x-[20deg] bg-white/50"
    initial={{ x: "-150%" }} animate={{ x: "450%" }} transition={{ delay, duration: 0.9, ease: E }} />
);

// ------------------------------------------------------------------------ backdrop
export function Stadium({ accent, phase, lit, phone }) {
  const walk = phase === "walk" || phase === "card";
  const beams = phone ? [-22, 22] : [-30, -12, 12, 30];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 50% 38%, #0e1424 0%, #06080f 60%, #030409 100%)" }} />
      {/* rarity-coloured glow behind everything */}
      <motion.div className="absolute left-1/2 top-[38%] h-[90vmax] w-[90vmax] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ background: `radial-gradient(closest-side, ${accent}55, ${accent}14 55%, transparent 72%)` }}
        animate={{ opacity: lit ? 1 : 0.55, scale: lit ? 1 : 0.8 }} transition={{ duration: 1.2, ease: E }} />
      {/* floodlight beams */}
      {beams.map((deg, i) => (
        <motion.div key={deg} className="absolute top-[-6%] h-[88%] w-[34vmin] origin-top"
          style={{ left: `calc(${50 + deg * 1.55}% - 17vmin)`, background: "linear-gradient(180deg, rgba(255,255,255,.34), rgba(255,255,255,.05) 70%, transparent)", clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)" }}
          initial={{ opacity: 0, rotate: deg }} animate={{ opacity: walk ? 0.95 : 0.35, rotate: [deg, deg * 0.45, deg] }}
          transition={{ opacity: { duration: 0.9, ease: E }, rotate: { duration: 7 + i, repeat: Infinity, ease: "easeInOut" } }} />
      ))}
      {/* crowd lights along the far stand */}
      <motion.div className="absolute inset-x-0 top-[44%] h-[12%]" style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,.75) 1px, transparent 1.6px)", backgroundSize: "13px 9px", maskImage: "linear-gradient(180deg, transparent, #000 40%, transparent)", WebkitMaskImage: "linear-gradient(180deg, transparent, #000 40%, transparent)" }}
        animate={{ opacity: walk ? [0.5, 1, 0.5] : 0.22 }} transition={{ duration: 2.2, repeat: walk ? Infinity : 0, ease: "easeInOut" }} />
      {/* pitch in perspective */}
      <motion.div className="absolute inset-x-0 bottom-0 h-[56%]" style={{ perspective: 520 }}
        animate={{ opacity: walk ? 1 : 0.18 }} transition={{ duration: 1.1, ease: E }}>
        <div className="absolute inset-x-[-40%] bottom-[-120%] top-0 origin-top" style={{ transform: "rotateX(62deg)" }}>
          <div className="absolute inset-0 bg-emerald-deep" />
          <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(180deg, rgba(255,255,255,.07) 0 44px, transparent 44px 88px)" }} />
          <div className="absolute left-1/2 top-[28%] h-[44%] w-[44%] -translate-x-1/2 rounded-full border-2 border-white/35" />
          <div className="absolute inset-x-0 top-[50%] h-0.5 bg-white/35" />
          <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: `linear-gradient(0deg, ${accent}33, transparent)` }} />
        </div>
        <div className="absolute inset-x-0 top-0 h-2/5" style={{ background: "linear-gradient(180deg, #06080f, transparent)" }} />
      </motion.div>
    </div>
  );
}

// ------------------------------------------------------------------------ progress rail
export function Rail({ p, step, accent }) {
  // step: 1 nation, 2 position, 3 club, 4 rating revealed
  const chip = (on, key, children) => (
    <motion.div key={key} initial={false} animate={{ opacity: on ? 1 : 0.18, y: on ? 0 : 6 }} transition={{ duration: 0.4, ease: E }}
      className="flex h-9 min-w-9 items-center justify-center rounded-field border bg-black/40 px-2 font-display text-[18px] font-extrabold tracking-wide text-white"
      style={{ borderColor: on ? `${accent}99` : "rgba(255,255,255,.12)" }}>{on ? children : "·"}</motion.div>
  );
  return (
    <div className="absolute inset-x-0 top-[max(1rem,var(--safe-top,0px))] z-30 flex justify-center gap-2" aria-hidden="true">
      {chip(step >= 1, "n", <Flag id={p.nation} label={p.nationName} className="w-6 rounded-[2px]" />)}
      {chip(step >= 2, "p", p.pos)}
      {chip(step >= 3, "c", <Crest id={p.club} src={p.badge} className="h-6 w-6" />)}
      {chip(step >= 4, "r", p.rating)}
    </div>
  );
}

// ------------------------------------------------------------------------ scenes
export function Burst({ accent, level, packName }) {
  useEffect(() => { sfx.whoosh(); }, []);
  return (
    <Scene>
      <motion.div className="absolute left-1/2 top-1/2 h-[170vmax] w-[170vmax] -translate-x-1/2 -translate-y-1/2" aria-hidden="true"
        style={{ background: `repeating-conic-gradient(from 0deg, ${accent}66 0 4deg, transparent 4deg 14deg)`, maskImage: "radial-gradient(closest-side, #000, transparent 70%)", WebkitMaskImage: "radial-gradient(closest-side, #000, transparent 70%)" }}
        initial={{ scale: 0.1, rotate: 0, opacity: 0 }} animate={{ scale: 1, rotate: 40, opacity: 1 }} transition={{ duration: 1.4, ease: E }} />
      {[0, 0.18, 0.36].slice(0, level > 0 ? 3 : 2).map(d => (
        <motion.span key={d} className="absolute left-1/2 top-1/2 h-40 w-40 -ml-20 -mt-20 rounded-full border-2" style={{ borderColor: accent }}
          initial={{ scale: 0.2, opacity: 0.9 }} animate={{ scale: 9, opacity: 0 }} transition={{ delay: d, duration: 1.1, ease: E }} />
      ))}
      <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} transition={{ duration: 0.7, ease: E }} />
      <motion.div className="relative font-display text-[clamp(1.4rem,5vw,2.2rem)] font-black uppercase tracking-[.3em] text-white"
        initial={{ opacity: 0, scale: 1.4 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.25, duration: 0.7, ease: E }}>{packName}</motion.div>
    </Scene>
  );
}

export function NationScene({ p, accent }) {
  useEffect(() => { sfx.tick(2); }, []);
  return (
    <Scene>
      <Kicker accent={accent}>Nation</Kicker>
      <motion.div className="relative w-[min(78vw,380px)] overflow-hidden rounded-card shadow-[0_30px_80px_rgba(0,0,0,.6)]" style={{ boxShadow: `0 0 0 2px ${accent}, 0 30px 80px rgba(0,0,0,.6)` }}
        initial={{ x: -90, rotateY: -50, opacity: 0 }} animate={{ x: 0, rotateY: 0, opacity: 1 }} transition={{ duration: 0.8, ease: E }}>
        <Flag id={p.nation} label={p.nationName} className="block w-full" />
        <Sweep delay={0.55} />
      </motion.div>
      <motion.div className="mt-6 max-w-[90vw] break-words font-display text-[clamp(2rem,9vw,3.4rem)] font-black uppercase leading-none tracking-wider text-white"
        initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35, duration: 0.7, ease: E }}>{nationLabel(p) || "—"}</motion.div>
    </Scene>
  );
}

export function PositionScene({ p, accent }) {
  useEffect(() => { sfx.hit(0); }, []);
  return (
    <Scene>
      <Kicker accent={accent}>Position</Kicker>
      <motion.div className="font-display text-[clamp(7rem,38vw,15rem)] font-black leading-[.85] tracking-wide"
        style={{ backgroundImage: `linear-gradient(180deg, #fff 30%, ${accent})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}
        initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.55, ease: E }}>{p.pos}</motion.div>
      <motion.div className="mt-3 h-[3px] w-40" style={{ background: accent }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.3, duration: 0.6, ease: E }} />
      <motion.div className="mt-4 font-display text-[clamp(1.2rem,5vw,1.8rem)] font-bold uppercase tracking-[.35em] text-white/80"
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.6, ease: E }}>{posName(p.pos)}</motion.div>
    </Scene>
  );
}

export function ClubScene({ p, accent }) {
  useEffect(() => { sfx.tick(6); }, []);
  const league = leagueName(leagueOf(p.club));
  return (
    <Scene>
      <Kicker accent={accent}>Club</Kicker>
      <div className="relative flex h-[min(46vw,200px)] w-[min(46vw,200px)] items-center justify-center">
        <motion.span className="absolute inset-0 rounded-full border-2" style={{ borderColor: accent }} initial={{ scale: 0.4, opacity: 1 }} animate={{ scale: 1.7, opacity: 0 }} transition={{ delay: 0.3, duration: 1, ease: E }} />
        <motion.span className="absolute inset-[-14%] rounded-full" style={{ background: `radial-gradient(closest-side, ${accent}66, transparent)` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} />
        <motion.div className="relative w-[70%]" initial={{ y: 70, scale: 0.6, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={spring.pop}>
          <Crest id={p.club} src={p.badge} className="w-full drop-shadow-[0_12px_20px_rgba(0,0,0,.6)]" />
        </motion.div>
      </div>
      <motion.div className="mt-6 max-w-[92vw] break-words font-display text-[clamp(1.8rem,8vw,3rem)] font-black uppercase leading-none tracking-wider text-white"
        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.7, ease: E }}>{clubLabel(p) || "—"}</motion.div>
      {league && <motion.div className="mt-2 text-[12px] font-semibold uppercase tracking-[.4em] text-white/55" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>{league}</motion.div>}
    </Scene>
  );
}

// digits that spin through random values, slow down, and lock on the real rating
function RollingNumber({ value, run, duration = 1.3, onLock }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!run || !ref.current) return;
    const n = 16, base = Array.from({ length: n }, (_, k) => 1 + (k * k) / (n * n) * 2.4);
    const sum = base.reduce((a, b) => a + b, 0), unit = (duration * 1000) / sum;
    let k = 0, id, last = 0;
    const step = () => {
      const left = n - k;
      let v = left === 1 ? value : left === 2 ? Math.min(99, value + 2) : left === 3 ? Math.max(40, value - 3) : 45 + Math.floor(Math.random() * 54);
      if (v === last) v = Math.min(99, v + 1);
      last = v; if (ref.current) ref.current.textContent = v;
      if (left > 1) { if (k % 2 === 0) sfx.tick(k); id = setTimeout(step, base[k] * unit); k++; } else onLock?.();
    };
    step();
    return () => clearTimeout(id);
  }, [run, value]);
  return <span ref={ref} className="num">{run ? "" : value}</span>;
}

export function RatingScene({ p, accent, level, onLockFx }) {
  const [locked, setLocked] = useState(false);
  const C = 2 * Math.PI * 92;
  return (
    <Scene>
      <Kicker accent={accent}>Overall</Kicker>
      <div className="relative flex h-[min(74vw,330px)] w-[min(74vw,330px)] items-center justify-center">
        <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="100" cy="100" r="92" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="6" />
          <motion.circle cx="100" cy="100" r="92" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" strokeDasharray={C}
            initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - p.rating / 99) }} transition={{ duration: 1.35, ease: E }} />
        </svg>
        {locked && [0, 0.15].map(d => (
          <motion.span key={d} className="absolute inset-0 rounded-full border-2" style={{ borderColor: accent }} initial={{ scale: 0.9, opacity: 0.9 }} animate={{ scale: 2.4, opacity: 0 }} transition={{ delay: d, duration: 0.9, ease: E }} />
        ))}
        <motion.div className="font-display font-black leading-none text-white" style={{ fontSize: "min(38vw, 170px)", textShadow: `0 0 40px ${accent}` }}
          animate={locked ? { scale: [1.25, 1] } : { scale: 1 }} transition={{ duration: 0.45, ease: E }}>
          <RollingNumber value={p.rating} run duration={1.3} onLock={() => { setLocked(true); sfx.hit(level); onLockFx?.(); }} />
        </motion.div>
      </div>
      <motion.div className="mt-5 flex items-center gap-3 font-display text-[clamp(1.1rem,4.5vw,1.6rem)] font-extrabold uppercase tracking-[.3em]"
        style={{ color: accent }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: locked ? 1 : 0, y: locked ? 0 : 10 }} transition={{ duration: 0.5, ease: E }}>
        {p.tierLabel}{p.rare && !p.isNeon ? " · Rare" : ""}
      </motion.div>
    </Scene>
  );
}

export function WalkScene({ p, accent, level, dur, phone, fx }) {
  const arrive = dur * 0.62;
  useEffect(() => {
    sfx.step(); const a = setTimeout(() => sfx.step(), 520), b = setTimeout(() => sfx.step(), 1040);
    const c = setTimeout(() => { sfx.walkFanfare(level); fx.current?.confetti(level); if (level > 1) fx.current?.firework(); }, arrive * 1000);
    return () => [a, b, c].forEach(clearTimeout);
  }, []);
  const imgH = phone ? "44vh" : "52vh";
  return (
    <Scene className="!justify-end pb-[10vh]">
      {/* tunnel mouth at the horizon, lit from inside */}
      <motion.div aria-hidden="true" className="absolute left-1/2 top-[40%] h-[9vh] w-[min(22vw,120px)] -translate-x-1/2 rounded-t-full bg-black"
        style={{ boxShadow: `0 0 60px 10px ${accent}88, inset 0 -10px 30px ${accent}55` }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} />
      {/* the player walks from the tunnel to the camera */}
      <motion.div className="relative flex flex-col items-center" style={{ transformOrigin: "50% 100%" }}
        initial={{ scale: 0.18, y: "-34vh", opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ duration: arrive, ease: [0.4, 0, 0.5, 1], opacity: { duration: 0.6 } }}>
        <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 0.52, repeat: Math.ceil(arrive / 0.52), ease: "easeInOut" }}>
          {p.cutout
            ? <img src={p.cutout} alt="" draggable={false} className="block w-auto object-contain" style={{ height: imgH, maxHeight: 460, maxWidth: "88vw" }} />
            : <PlayerSilhouette {...looksFor(p, clubOf(p.club))} rim={accent} className="block" style={{ height: imgH, maxHeight: 460 }} />}
        </motion.div>
        <div aria-hidden="true" className="-mt-3 h-5 w-[70%] rounded-[50%] bg-black/70 blur-[2px]" />
      </motion.div>
      <motion.div className="relative mt-3 flex max-w-[94vw] flex-wrap justify-center overflow-hidden px-2 font-display text-[clamp(2rem,9vw,3.6rem)] font-black uppercase leading-none tracking-wider text-white"
        initial="off" animate="on" variants={{ on: { transition: { delayChildren: arrive, staggerChildren: 0.04 } } }}>
        {[...(p.name || "")].map((ch, i) => (
          <motion.span key={i} className="inline-block whitespace-pre" style={{ textShadow: `0 0 24px ${accent}` }}
            variants={{ off: { opacity: 0, y: 24 }, on: { opacity: 1, y: 0, transition: { duration: 0.45, ease: E } } }}>{ch}</motion.span>
        ))}
      </motion.div>
    </Scene>
  );
}

// ------------------------------------------------------------------------ confetti and fireworks
export function Fx({ fxRef, colors, phone }) {
  const cv = useRef(null), parts = useRef([]), raf = useRef(0), last = useRef(0);
  const palette = useMemo(() => [...colors, "#ffffff"], [colors]);
  useEffect(() => {
    const c = cv.current, g = c.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
    const size = () => { c.width = innerWidth * dpr; c.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    size(); addEventListener("resize", size);
    const loop = t => {
      const dt = Math.min(0.033, (t - last.current) / 1000 || 0.016); last.current = t;
      g.clearRect(0, 0, innerWidth, innerHeight);
      parts.current = parts.current.filter(q => q.life > 0 && q.y < innerHeight + 40);
      for (const q of parts.current) {
        q.life -= dt; q.vy += q.g * dt; q.vx *= q.drag; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt;
        g.globalAlpha = Math.max(0, Math.min(1, q.life * 1.5)); g.fillStyle = q.c;
        if (q.spark) { g.fillRect(q.x, q.y, q.s, q.s); continue; }
        g.save(); g.translate(q.x, q.y); g.rotate(q.rot); g.scale(1, Math.cos(q.rot * 2)); g.fillRect(-q.s, -q.s / 2, q.s * 2, q.s); g.restore();
      }
      g.globalAlpha = 1;
      raf.current = parts.current.length ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => { if (!raf.current) { last.current = performance.now(); raf.current = requestAnimationFrame(loop); } };
    const pick = () => palette[Math.floor(Math.random() * palette.length)];
    fxRef.current = {
      confetti: level => {
        const n = (phone ? 70 : 150) * (level > 1 ? 1 : 0.5);
        for (let i = 0; i < n; i++) parts.current.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 80 + Math.random() * 160, g: 140, drag: 0.995, s: 4 + Math.random() * 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, c: pick(), life: 3.2 + Math.random() * 1.5 });
        kick();
      },
      firework: () => {
        [0, 260, 520].forEach(d => setTimeout(() => {
          const cx = innerWidth * (0.2 + Math.random() * 0.6), cy = innerHeight * (0.12 + Math.random() * 0.28), col = pick(), n = phone ? 38 : 70;
          for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, sp = 120 + Math.random() * 160; parts.current.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 160, drag: 0.985, s: 3, spark: true, rot: 0, vr: 0, c: Math.random() < 0.7 ? col : "#fff", life: 1.1 + Math.random() * 0.5 }); }
          sfx.sparkle(); kick();
        }, d));
      },
    };
    return () => { removeEventListener("resize", size); cancelAnimationFrame(raf.current); raf.current = 0; fxRef.current = null; };
  }, [palette, phone]);
  return <canvas ref={cv} aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 h-full w-full" />;
}
