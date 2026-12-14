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

const CARBON = { backgroundColor: "#12151a" };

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
    <svg viewBox="-4 -4 108 128" className="absolute left-1/2 top-[56px] w-[118px] -translate-x-1/2" >
      <defs>
        <linearGradient id={g("m")} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={m0} /><stop offset=".35" stopColor={m1} /><stop offset=".55" stopColor={m2} /><stop offset=".8" stopColor={m3} /><stop offset="1" stopColor={m1} /></linearGradient>
        <linearGradient id={g("ic")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={m0} /><stop offset=".5" stopColor={m1} /><stop offset=".56" stopColor={m2} /><stop offset="1" stopColor={m3} /></linearGradient>
        
        {face && <clipPath id={g("fc")}><path d={inner} /></clipPath>}
      </defs>
      <path d={outer} fill="#0e1014" stroke={`url(#${g("m")})`} strokeWidth="5" strokeLinejoin="round" />
      {face ? (
        // Best player obtainable from this pack: a quiet duotone portrait in the pack's own
        // colours, instead of a generic icon, so it reads as a subtle hint, not a photo.
        <g clipPath={`url(#${g("fc")})`}>
          {/* contained, not cropped: a sliced top-aligned fill was cutting the head off on
              most real cutouts (their headroom varies), so the whole portrait is shown
              instead, anchored to the top of the shield */}
          <image href={face} x="10" y="24" width="80" height="84" preserveAspectRatio="xMidYMin meet" style={{ filter: "contrast(1.05) saturate(.9)" }} />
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
      </defs>
      <rect width="240" height="348" fill="#cfd3da" />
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
  const dots = useMemo(() => Array.from({ length: particles ? 14 : 0 }, () => ({ x: 70 + Math.random() * 100, y: 70 + Math.random() * 110, d: 2 + Math.random() * 2.5, delay: Math.random() * 3, r: 1 + Math.random() * 1.8 })), [particles]);
  const dark = look.dark, ink = "rgba(255,255,255,.85)";
  const tier = pack.tab === "promo" ? "Promo" : "Classic";
  const longest = Math.max(...look.title.map(t => t.length));
  const fs = look.title.length === 1 ? 60 : longest > 7 ? 37 : 42;

  return (
    <div className={className} style={{ width: w, height: H * s }} {...(interactive && rx === undefined ? own.handlers : {})}>
      <motion.div className="relative h-full w-full" style={{ rotateX: RX, rotateY: RY, transformStyle: "preserve-3d" }}>
        <div className="absolute inset-0" style={{ clipPath: CRIMP, background: "#000", transform: "translateZ(-7px)" }} />
        <div className="absolute inset-0" style={{ clipPath: CRIMP, background: look.crimp, transform: "translateZ(-3.5px)", filter: "brightness(.6)" }} />

        {/* front face, laid out at 240x348 */}
        <div className="absolute left-0 top-0 overflow-hidden" style={{ width: W, height: H, transform: `scale(${s})`, transformOrigin: "0 0", clipPath: CRIMP }}>
          {/* main foil */}
          {look.main === "marble" ? <Marble uid={uid} /> : <div className="absolute inset-0" style={{ background: look.main }} />}
          {look.bolts && (
            <svg className="absolute inset-0" viewBox="0 0 240 348">
              {["M20 40 L52 86 L40 92 L70 140", "M226 60 L196 102 L210 108 L178 158", "M30 170 L58 150 L52 176 L84 160"].map((d, i) => (
                <path key={i} d={d} className="pack-bolt decor-loop" stroke={look.neon} strokeWidth="1.6" fill="none"
                  style={{ animationDelay: `${i * 0.8}s` }} />
              ))}
            </svg>
          )}
          {dots.map((d, i) => (
            <span key={i} className="pack-dot decor-loop absolute rounded-full"
              style={{ left: d.x, top: d.y, width: d.r * 2, height: d.r * 2, background: "#fff", opacity: .7,
                animationDuration: `${d.d}s`, animationDelay: `${d.delay}s` }} />
          ))}

          {/* lower panel with chevron top */}
          <div className="absolute inset-x-0 bottom-0 top-[196px]" style={{ clipPath: "polygon(0 14%, 50% 0, 100% 14%, 100% 100%, 0 100%)" }}>
            {look.lower === "carbon" && <div className="absolute inset-0" style={CARBON} />}
            {look.lower === "hex" && <div className="absolute inset-0" style={{ background: look.lowerBg }} />}
            {look.lower === "platinum" && <div className="absolute inset-0" style={{ background: "#5a616d" }} />}
          </div>
          <svg className="absolute inset-x-0 top-[196px]" viewBox="0 0 240 20">
            <path d="M0 19.6 L120 0.8 L240 19.6" stroke={look.neon} strokeWidth="1" fill="none" />
          </svg>

          <Emblem look={look} uid={uid} face={face} />

          {/* inner neon frame with chamfered corners */}
          <svg className="absolute inset-0" viewBox="0 0 240 348">
            <path d="M22 24 L218 24 L230 36 L230 312 L218 324 L22 324 L10 312 L10 36 Z" stroke={look.neon} strokeWidth="1" strokeOpacity=".8" fill="none" />
                      </svg>

          {/* badge and tier */}
          <div className="absolute left-[16px] top-[32px] px-2.5 py-[3px]" style={{ background: look.metal[1] }}>
            <div className="font-display text-[13px] font-bold uppercase leading-none tracking-wide text-black">{look.badge}</div>
          </div>
          <div className="absolute right-[18px] top-[34px] font-display text-[11px] font-bold uppercase tracking-[.28em]" style={{ color: dark ? "#6b7280" : "rgba(255,255,255,.75)" }}>{tier}</div>

          {/* title */}
          <div className="absolute inset-x-0 top-[210px] text-center">
            <div className="font-display text-[11px] font-bold uppercase tracking-[.5em]" style={{ color: look.neon }}>{look.kicker}</div>
            <div className="mt-0.5 flex flex-col items-center" >
              {look.title.map(t => (
                <span key={t} className="block bg-clip-text pr-1 font-display font-bold uppercase leading-[.9] tracking-tight text-transparent" style={{ fontSize: fs, backgroundImage: look.text, WebkitBackgroundClip: "text" }}>{t}</span>
              ))}
            </div>
          </div>

          {/* brand line */}
          <div className="absolute inset-x-[22px] bottom-[30px] flex items-center justify-between text-[9px] font-bold uppercase tracking-[.25em]" style={{ color: ink }}>
            <span>Z<span style={{ color: look.neon }}>1</span></span>
            <span className="h-px flex-1 mx-2" style={{ background: look.neon, opacity: .5 }} />
            <span>{pack.items} {pack.items === 1 ? "item" : "items"}</span>
          </div>

          {/* flat foil: one 1px highlight under the seal */}
          <div className="pointer-events-none absolute inset-x-0 top-[16px] h-px bg-white/25" />

          {/* crimped seals */}
          {["top-0", "bottom-0"].map(pos => (
            <div key={pos} className={`absolute inset-x-0 ${pos} h-[16px]`} style={{
              background: look.crimp,
              [pos === "top-0" ? "borderBottom" : "borderTop"]: "1px solid rgba(255,255,255,.25)",
            }} />
          ))}
        </div>
      </motion.div>
    </div>
  );
}
