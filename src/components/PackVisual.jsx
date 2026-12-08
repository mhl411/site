import { useId, useMemo } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import useTilt from "./useTilt.js";
import { LOOKS } from "../packLooks.js";
import { bestOfPack, pinnedFaceOf } from "../odds.js";

// Foil booster pack. Designed at 240x348 and scaled to `w`.
// Pass rx/ry/gx/gy motion values to drive tilt from a parent, or set `interactive` to tilt on its own.
// Decorative loops (rays, sparks, bolts) are CSS keyframes on transform / opacity with the
// .decor-loop class: they run on the compositor, stop in low-performance mode, and pause
// with any .loop-paused ancestor (cards pause them while off screen).
const W = 240, H = 348;

// Crimped top and bottom edges: small teeth along the seal.
const CRIMP = (() => {
  const pts = [], n = 48;
  for (let i = 0; i <= n; i++) pts.push(`${(i / n) * 100}% ${i % 2 ? .9 : 0}%`);
  for (let i = n; i >= 0; i--) pts.push(`${(i / n) * 100}% ${i % 2 ? 99.1 : 100}%`);
  return `polygon(${pts.join(",")})`;
})();

const CARBON = {
  backgroundColor: "#101012",
  backgroundImage: [
    "linear-gradient(27deg, #18181b 3px, transparent 3px)", "linear-gradient(207deg, #18181b 3px, transparent 3px)",
    "linear-gradient(27deg, #26262b 3px, transparent 3px)", "linear-gradient(207deg, #26262b 3px, transparent 3px)",
    "linear-gradient(90deg, #1c1c20 6px, transparent 6px)",
    "linear-gradient(#1e1e22 25%, #19191c 25%, #19191c 50%, transparent 50%, transparent 75%, #29292e 75%, #29292e)",
  ].join(","),
  backgroundPosition: "0 3px, 6px 0, 0 6px, 6px 3px, 0 0, 0 0",
  backgroundSize: "12px 12px",
};
const CREASES = [
  "linear-gradient(103deg, transparent 16%, rgba(255,255,255,.32) 19.5%, transparent 23%)",
  "linear-gradient(77deg, transparent 47%, rgba(0,0,0,.22) 50%, rgba(255,255,255,.2) 52%, transparent 56%)",
  "linear-gradient(162deg, transparent 60%, rgba(255,255,255,.2) 64%, transparent 68%)",
  "linear-gradient(18deg, transparent 28%, rgba(0,0,0,.16) 32%, transparent 36%)",
  "linear-gradient(135deg, transparent 78%, rgba(255,255,255,.14) 81%, transparent 84%)",
  "linear-gradient(90deg, rgba(0,0,0,.5), transparent 8%, transparent 92%, rgba(0,0,0,.5))",
  "linear-gradient(180deg, rgba(255,255,255,.12), transparent 12%, transparent 88%, rgba(0,0,0,.3))",
].join(",");

function Emblem({ look, uid, face }) {
  const g = k => `${uid}${k}`, [m0, m1, m2, m3] = look.metal;
  const outer = look.shape === "diamond" ? "M50 2 L96 44 L50 118 L4 44 Z" : "M50 2 L94 14 L90 66 Q84 98 50 118 Q16 98 10 66 L6 14 Z";
  const inner = look.shape === "diamond" ? "M50 12 L86 45 L50 105 L14 45 Z" : "M50 11 L85 21 L82 65 Q77 92 50 108 Q23 92 18 65 L15 21 Z";
  const icon = {
    crown: (<>
      <path d="M26 72 L22 40 L37 53 L50 30 L63 53 L78 40 L74 72 Z" fill={`url(#${g("ic")})`} stroke={m2} strokeWidth="1.2" />
      <rect x="25" y="76" width="50" height="8" rx="2" fill={`url(#${g("ic")})`} stroke={m2} strokeWidth="1.2" />
      {[[22, 38], [50, 27], [78, 38]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill={`url(#${g("ic")})`} stroke={m2} />)}
      <circle cx="50" cy="62" r="4.5" fill={look.neon} /><circle cx="36" cy="64" r="2.6" fill={look.neon} opacity=".8" /><circle cx="64" cy="64" r="2.6" fill={look.neon} opacity=".8" />
    </>),
    bolt: <path d="M58 18 L30 62 L47 62 L40 100 L72 50 L55 50 L64 18 Z" fill={`url(#${g("ic")})`} stroke="#fff" strokeOpacity=".8" strokeWidth="1.4" strokeLinejoin="round" />,
    star: <path d="M50 22 L58.5 45 L83 46 L64 61 L71 85 L50 71 L29 85 L36 61 L17 46 L41.5 45 Z" fill={`url(#${g("ic")})`} stroke={m2} strokeWidth="1.4" strokeLinejoin="round" />,
    ball: (<>
      <circle cx="50" cy="58" r="25" fill={`url(#${g("ic")})`} stroke={m2} strokeWidth="1.5" />
      <path d="M50 46 L61 54 L57 67 L43 67 L39 54 Z" fill="#1a1206" />
      <path d="M50 46 L50 34 M61 54 L73 50 M57 67 L64 78 M43 67 L36 78 M39 54 L27 50" stroke="#1a1206" strokeWidth="2.2" />
      <path d="M36 40 Q50 30 64 40" stroke="#fff" strokeOpacity=".6" strokeWidth="2" fill="none" />
    </>),
  }[look.emblem];
  return (
    <svg viewBox="-4 -4 108 128" className="absolute left-1/2 top-[56px] w-[118px] -translate-x-1/2" style={{ filter: `drop-shadow(0 0 14px ${look.glow}) drop-shadow(0 6px 8px rgba(0,0,0,.6))` }}>
      <defs>
        <linearGradient id={g("m")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={m0} /><stop offset=".35" stopColor={m1} /><stop offset=".55" stopColor={m2} /><stop offset=".8" stopColor={m3} /><stop offset="1" stopColor={m1} /></linearGradient>
        <linearGradient id={g("ic")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={m0} /><stop offset=".5" stopColor={m1} /><stop offset=".56" stopColor={m2} /><stop offset="1" stopColor={m3} /></linearGradient>
        <radialGradient id={g("f")} cx="50%" cy="35%" r="70%"><stop offset="0" stopColor={look.glow} stopOpacity=".55" /><stop offset=".6" stopColor="#05050a" stopOpacity=".92" /><stop offset="1" stopColor="#000" /></radialGradient>
        {face && <clipPath id={g("fc")}><path d={inner} /></clipPath>}
      </defs>
      <path d={outer} fill={`url(#${g("f")})`} stroke={`url(#${g("m")})`} strokeWidth="5" strokeLinejoin="round" />
      {face ? (
        // Best player obtainable from this pack: a quiet duotone portrait in the pack's own
        // colours, instead of a generic icon, so it reads as a subtle hint, not a photo.
        <g clipPath={`url(#${g("fc")})`}>
          {/* contained, not cropped: a sliced top-aligned fill was cutting the head off on
              most real cutouts (their headroom varies), so the whole portrait is shown
              instead, anchored to the top of the shield */}
          <image href={face} x="10" y="24" width="80" height="84" preserveAspectRatio="xMidYMin meet" style={{ filter: "contrast(1.15) brightness(1.08) saturate(1.1)" }} />
          <rect x="0" y="0" width="100" height="118" fill={look.glow} opacity=".16" style={{ mixBlendMode: "color" }} />
        </g>
      ) : null}
      <path d={inner} fill="none" stroke={`url(#${g("m")})`} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={inner} fill="none" stroke={look.neon} strokeWidth=".8" strokeOpacity=".9" transform="translate(50 60) scale(.9) translate(-50 -60)" />
      {!face && icon}
    </svg>
  );
}

function Marble({ uid }) {
  return (
    <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none" viewBox="0 0 240 348">
      <defs>
        <filter id={`${uid}mb`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency=".008 .03" numOctaves="5" seed="11" />
          <feColorMatrix type="matrix" values="0 0 0 0 .38  0 0 0 0 .40  0 0 0 0 .45  -5 0 0 0 3.1" />
        </filter>
        <linearGradient id={`${uid}mg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset=".5" stopColor="#e4e7ec" /><stop offset="1" stopColor="#aeb5c0" /></linearGradient>
      </defs>
      <rect width="240" height="348" fill={`url(#${uid}mg)`} />
      <rect width="240" height="348" filter={`url(#${uid}mb)`} opacity=".9" />
      <path d="M-10 90 C60 70 90 140 160 110 S 250 150 260 120" stroke="#e9c25a" strokeWidth="1.2" fill="none" opacity=".7" />
      <path d="M-10 250 C50 230 120 280 170 250 S 240 270 260 240" stroke="#e9c25a" strokeWidth=".9" fill="none" opacity=".5" />
    </svg>
  );
}

export default function PackVisual({ pack, w = 240, rx, ry, gx, gy, hovered = false, interactive = false, particles = true, className = "" }) {
  const look = LOOKS[pack.id] || LOOKS["gold-rare"];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const face = (pinnedFaceOf(pack.id) || bestOfPack(pack.id))?.cutout;
  const s = w / W;
  const own = useTilt({ baseY: -10, baseX: 3, max: 14 });
  const fx = useMotionValue(35), fy = useMotionValue(20), r0x = useMotionValue(3), r0y = useMotionValue(-10);
  const RX = rx ?? (interactive ? own.rx : r0x), RY = ry ?? (interactive ? own.ry : r0y);
  const GX = gx ?? (interactive ? own.gx : fx), GY = gy ?? (interactive ? own.gy : fy);
  const glare = useMotionTemplate`radial-gradient(circle at ${GX}% ${GY}%, rgba(255,255,255,.9), rgba(255,255,255,.25) 22%, transparent 50%)`;
  const holo = useMotionTemplate`linear-gradient(${GX}deg, transparent 15%, rgba(255,0,200,.55) 30%, rgba(0,255,240,.55) 42%, rgba(255,245,0,.5) 54%, rgba(120,80,255,.5) 66%, transparent 80%)`;
  const sweep = useMotionTemplate`linear-gradient(115deg, transparent calc(${GX}% - 22%), rgba(255,255,255,.5) ${GX}%, transparent calc(${GX}% + 22%))`;
  const dots = useMemo(() => Array.from({ length: particles ? 14 : 0 }, () => ({ x: 70 + Math.random() * 100, y: 70 + Math.random() * 110, d: 2 + Math.random() * 2.5, delay: Math.random() * 3, r: 1 + Math.random() * 1.8 })), [particles]);
  const dark = look.dark, ink = "rgba(255,255,255,.85)";
  const tier = pack.tab === "promo" ? "Promo" : "Classic";
  const longest = Math.max(...look.title.map(t => t.length));
  const fs = look.title.length === 1 ? 60 : longest > 7 ? 37 : 42;

  return (
    <div className={className} style={{ width: w, height: H * s }} {...(interactive && rx === undefined ? own.handlers : {})}>
      <motion.div className="relative h-full w-full" style={{ rotateX: RX, rotateY: RY, transformStyle: "preserve-3d" }}>
        {/* glow and thickness */}
        <div className="absolute -inset-[12%] rounded-[40%] blur-2xl transition-opacity duration-500" style={{ background: `radial-gradient(closest-side, ${look.glow}, transparent)`, opacity: hovered ? .55 : .3, transform: "translateZ(-20px)" }} />
        <div className="absolute inset-0" style={{ clipPath: CRIMP, background: `linear-gradient(90deg, #000, ${look.crimp} 50%, #000)`, transform: "translateZ(-7px)" }} />
        <div className="absolute inset-0" style={{ clipPath: CRIMP, background: look.crimp, transform: "translateZ(-3.5px)", filter: "brightness(.6)" }} />

        {/* front face, laid out at 240x348 */}
        <div className="absolute left-0 top-0 overflow-hidden" style={{ width: W, height: H, transform: `scale(${s})`, transformOrigin: "0 0", clipPath: CRIMP }}>
          {/* main foil */}
          {look.main === "marble" ? <Marble uid={uid} /> : <div className="absolute inset-0" style={{ background: look.main }} />}
          {/* rays and particles behind the emblem */}
          <div className="absolute left-1/2 top-[118px] h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2">
            <div className="decor-loop absolute inset-0 animate-spin-slower" style={{ background: `repeating-conic-gradient(from 0deg, ${look.ray}88 0 3deg, transparent 3deg 11deg)`, maskImage: "radial-gradient(closest-side, #000 8%, transparent 62%)", WebkitMaskImage: "radial-gradient(closest-side, #000 8%, transparent 62%)" }} />
            <div className="absolute inset-[22%] rounded-full" style={{ background: `radial-gradient(closest-side, ${look.ray}cc, ${look.glow}55 45%, transparent)` }} />
          </div>
          {look.bolts && (
            <svg className="absolute inset-0" viewBox="0 0 240 348">
              {["M20 40 L52 86 L40 92 L70 140", "M226 60 L196 102 L210 108 L178 158", "M30 170 L58 150 L52 176 L84 160"].map((d, i) => (
                <path key={i} d={d} className="pack-bolt decor-loop" stroke="#a5f3ff" strokeWidth="1.6" fill="none"
                  style={{ filter: "drop-shadow(0 0 4px #22d3ee)", animationDelay: `${i * 0.8}s` }} />
              ))}
            </svg>
          )}
          {dots.map((d, i) => (
            <span key={i} className="pack-dot decor-loop absolute rounded-full"
              style={{ left: d.x, top: d.y, width: d.r * 2, height: d.r * 2, background: "#fff", boxShadow: `0 0 6px 1px ${look.ray}`,
                animationDuration: `${d.d}s`, animationDelay: `${d.delay}s` }} />
          ))}

          {/* lower panel with chevron top */}
          <div className="absolute inset-x-0 bottom-0 top-[196px]" style={{ clipPath: "polygon(0 14%, 50% 0, 100% 14%, 100% 100%, 0 100%)" }}>
            {look.lower === "carbon" && <><div className="absolute inset-0" style={CARBON} /><div className="absolute inset-0" style={{ background: `linear-gradient(180deg, ${look.lowerTint}, rgba(0,0,0,.35))` }} /></>}
            {look.lower === "hex" && <><div className="absolute inset-0" style={{ background: look.lowerBg }} /><div className="hex-bg absolute inset-0 opacity-60" /></>}
            {look.lower === "platinum" && <><div className="absolute inset-0" style={{ background: "linear-gradient(170deg, #8d96a4, #4a515e 42%, #9aa3b0 58%, #3b414c)" }} /><div className="brushed absolute inset-0 opacity-60" /><div className="absolute inset-0" style={{ background: "radial-gradient(60% 50% at 50% 30%, rgba(255,201,51,.25), transparent)" }} /></>}
          </div>
          <svg className="absolute inset-x-0 top-[196px]" viewBox="0 0 240 20" style={{ filter: `drop-shadow(0 0 4px ${look.neon})` }}>
            <path d="M0 19.6 L120 0.8 L240 19.6" stroke={look.neon} strokeWidth="1.6" fill="none" />
          </svg>

          <Emblem look={look} uid={uid} face={face} />

          {/* inner neon frame with chamfered corners */}
          <svg className="absolute inset-0" viewBox="0 0 240 348" style={{ filter: `drop-shadow(0 0 3px ${look.neon}) drop-shadow(0 0 8px ${look.neon})` }}>
            <path d="M22 24 L218 24 L230 36 L230 312 L218 324 L22 324 L10 312 L10 36 Z" stroke={look.neon} strokeWidth="1.5" fill="none" />
            <path d="M22 24 L218 24 L230 36 L230 312 L218 324 L22 324 L10 312 L10 36 Z" stroke="#fff" strokeOpacity=".7" strokeWidth=".6" fill="none" />
          </svg>

          {/* badge and tier */}
          <div className="absolute left-[16px] top-[32px] -skew-x-[14deg] px-2.5 py-[3px] shadow-[2px_3px_0_rgba(0,0,0,.55)]" style={{ background: `linear-gradient(90deg, ${look.metal[0]}, ${look.metal[1]})` }}>
            <div className="skew-x-[14deg] font-display text-[13px] font-black uppercase italic leading-none tracking-wide text-black">{look.badge}</div>
          </div>
          <div className="absolute right-[18px] top-[34px] font-display text-[11px] font-bold uppercase tracking-[.28em]" style={{ color: dark ? "#6b7280" : "rgba(255,255,255,.75)" }}>{tier}</div>

          {/* title */}
          <div className="absolute inset-x-0 top-[210px] text-center">
            <div className="font-display text-[11px] font-bold uppercase tracking-[.5em]" style={{ color: look.neon, textShadow: `0 0 8px ${look.neon}` }}>{look.kicker}</div>
            <div className="mt-0.5 flex flex-col items-center" style={{ filter: "drop-shadow(2px 3px 0 rgba(0,0,0,.85))" }}>
              {look.title.map(t => (
                <span key={t} className="block -skew-x-6 bg-clip-text pr-1 font-display font-black uppercase italic leading-[.86] tracking-tight text-transparent" style={{ fontSize: fs, backgroundImage: look.text, WebkitBackgroundClip: "text" }}>{t}</span>
              ))}
            </div>
          </div>

          {/* brand line */}
          <div className="absolute inset-x-[22px] bottom-[30px] flex items-center justify-between text-[9px] font-bold uppercase tracking-[.25em]" style={{ color: ink }}>
            <span>Z<span style={{ color: look.neon }}>1</span></span>
            <span className="h-px flex-1 mx-2" style={{ background: `linear-gradient(90deg, transparent, ${look.neon}, transparent)` }} />
            <span>{pack.items} {pack.items === 1 ? "item" : "items"}</span>
          </div>

          {/* foil creases, holo, glare */}
          <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: CREASES }} />
          <motion.div className="pointer-events-none absolute inset-0 mix-blend-color-dodge" style={{ backgroundImage: holo, opacity: look.holo }} />
          <motion.div className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: sweep }} />
          <motion.div className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ backgroundImage: glare, opacity: hovered ? 1 : .6 }} />

          {/* crimped seals */}
          {["top-0", "bottom-0"].map(pos => (
            <div key={pos} className={`absolute inset-x-0 ${pos} h-[16px]`} style={{
              background: `repeating-linear-gradient(90deg, rgba(255,255,255,.5) 0 2px, rgba(0,0,0,.4) 2px 4px), linear-gradient(180deg, ${look.crimp}, ${look.crimp})`,
              boxShadow: pos === "top-0" ? "0 3px 5px rgba(0,0,0,.55)" : "0 -3px 5px rgba(0,0,0,.55)",
            }}>
              <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(255,255,255,.35), transparent 45%, rgba(0,0,0,.35))" }} />
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
