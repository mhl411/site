import { useId } from "react";
import { motion } from "framer-motion";
import { ease } from "../motion.js";

// The walkout gate: every pack has its own arch behind the revealed card.
//
//   bronze            forged bronze, rivets
//   gold-rare         polished gold, laurel wreath, gold pennants
//   premium-gold      silver with gold trim, five stars on the keystone
//   matchday          emerald neon, club pennants on a string
//   season-stars      neon double arch, cyan to violet, lightning chevrons
//   legend-guarantee  white marble, gold crown keystone, pink halo
//
// Drawn once as SVG; it rises and the glow fades in with one-shot transforms. The only
// loop is a slow opacity shimmer on the light strip (CSS, .decor-loop).
export const ARCHES = {
  bronze: { metal: ["#ffd9b8", "#d0783d", "#5a2a0c", "#ffb27a"], glow: "#ff8a3d", light: "#ffb27a", deco: "rivets", label: "Bronze gate" },
  "gold-rare": { metal: ["#fff6cf", "#e9b531", "#7a4d05", "#ffe38c"], glow: "#ffb020", light: "#ffe08a", deco: "laurel", label: "Gold arch" },
  "premium-gold": { metal: ["#ffffff", "#c9ced8", "#4b5262", "#eef1f5"], trim: "#f4d77a", glow: "#e2e8f0", light: "#ffffff", deco: "stars", label: "Silver arch" },
  matchday: { metal: ["#e6fff6", "#2fd9a0", "#065f46", "#a5f3fc"], glow: "#19f5a6", light: "#b5ffe6", deco: "pennants", neon: true, label: "Matchday arch" },
  "season-stars": { metal: ["#e6fbff", "#5ad8ff", "#4b2bd6", "#d8b4fe"], glow: "#7c3aed", light: "#22d3ee", deco: "bolts", neon: true, double: true, label: "Season Stars arch" },
  silver: { metal: ["#ffffff", "#cfd5de", "#4b5362", "#eef1f5"], glow: "#cbd5e1", light: "#ffffff", deco: "rivets", label: "Silver gate" },
  "daily-free": { metal: ["#e0f7ff", "#38bdf8", "#0b3b5c", "#b5ffe6"], glow: "#38bdf8", light: "#7dd3fc", deco: "pennants", neon: true, label: "Daily arch" },
  starter: { metal: ["#f7ffe0", "#a3e635", "#365314", "#d9f99d"], glow: "#84cc16", light: "#d9f99d", deco: "stars", trim: "#d9f99d", label: "Kick-off arch" },
  "lightning-gold": { metal: ["#fff7c2", "#facc15", "#713f12", "#ffe38c"], glow: "#facc15", light: "#fde047", deco: "bolts", label: "Lightning arch" },
  "lightning-stars": { metal: ["#f3e8ff", "#c084fc", "#3b1a7a", "#a5f3fc"], glow: "#a855f7", light: "#d8b4fe", deco: "bolts", neon: true, double: true, label: "Lightning Stars arch" },
  milestone: { metal: ["#fef3c7", "#fbbf24", "#78350f", "#a7f3d0"], glow: "#10b981", light: "#fde68a", deco: "laurel", label: "Milestone arch" },
  "legend-guarantee": { metal: ["#fffdf6", "#e8e3da", "#a59f94", "#ffffff"], trim: "#f1c94a", glow: "#f472b6", light: "#fde68a", deco: "crown", marble: true, label: "Legend arch" },
};

// Arch geometry in a 400 x 560 box: pillars 44 wide, inner opening 232 wide.
const OUTER = "M40 560 L40 200 A160 160 0 0 1 360 200 L360 560 L316 560 L316 200 A116 116 0 0 0 84 200 L84 560 Z";
const INNER_EDGE = "M84 560 L84 200 A116 116 0 0 1 316 200 L316 560";
const OUTER_EDGE = "M40 560 L40 200 A160 160 0 0 1 360 200 L360 560";
const MID = "M62 560 L62 200 A138 138 0 0 1 338 200 L338 560";

function Deco({ kind, a, uid }) {
  const g = k => `url(#${uid}${k})`;
  if (kind === "rivets") {
    const pts = [];
    for (let y = 240; y <= 530; y += 42) { pts.push([62, y]); pts.push([338, y]); }
    for (let t = 0.12; t < 0.9; t += 0.13) { const ang = Math.PI * (1 - t); pts.push([200 + 138 * Math.cos(ang), 200 - 138 * Math.sin(ang)]); }
    return <>{pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.2" fill={g("m")} stroke="#2a1206" strokeWidth="1" />)}</>;
  }
  if (kind === "laurel") {
    const leaves = [];
    for (let i = 0; i < 9; i++) {
      const t = 0.08 + i * 0.045, ang = Math.PI * (1 - t), x = 200 + 160 * Math.cos(ang), y = 200 - 160 * Math.sin(ang);
      leaves.push(<ellipse key={`l${i}`} cx={x} cy={y} rx="11" ry="5" fill={g("m")} transform={`rotate(${(-ang * 180) / Math.PI + 60} ${x} ${y})`} />);
      const ang2 = Math.PI * t, x2 = 200 + 160 * Math.cos(ang2), y2 = 200 - 160 * Math.sin(ang2);
      leaves.push(<ellipse key={`r${i}`} cx={x2} cy={y2} rx="11" ry="5" fill={g("m")} transform={`rotate(${(-ang2 * 180) / Math.PI - 60} ${x2} ${y2})`} />);
    }
    return (
      <>
        {leaves}
        {/* gold pennants hanging from the pillars */}
        {[40, 316].map(x => (
          <path key={x} d={`M${x + 4} 250 h36 v70 l-18 -12 l-18 12 Z`} fill={g("m")} stroke={a.metal[2]} strokeWidth="1.2" />
        ))}
        <path d="M200 26 l6 13 14 1 -11 9 4 14 -13 -8 -13 8 4 -14 -11 -9 14 -1 Z" fill={g("m")} stroke={a.metal[2]} />
      </>
    );
  }
  if (kind === "stars") {
    return (
      <>
        {[-2, -1, 0, 1, 2].map(i => {
          const x = 200 + i * 24, y = 52 + Math.abs(i) * 7;
          return <path key={i} transform={`translate(${x} ${y}) scale(${i === 0 ? 1.2 : 0.9})`} d="M0 -10 L2.9 -3.1 10 -3.1 4.3 1.3 6.2 8.5 0 4.2 -6.2 8.5 -4.3 1.3 -10 -3.1 -2.9 -3.1 Z" fill={a.trim} stroke="#6b4e0a" strokeWidth=".8" />;
        })}
        <path d={MID} fill="none" stroke={a.trim} strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
      </>
    );
  }
  if (kind === "pennants") {
    const flags = [];
    for (let i = 0; i < 11; i++) {
      const t = 0.08 + i * 0.084, ang = Math.PI * (1 - t), x = 200 + 182 * Math.cos(ang), y = 200 - 182 * Math.sin(ang) + 2;
      flags.push(<path key={i} d={`M${x - 8} ${y} L${x + 8} ${y} L${x} ${y + 18} Z`} fill={i % 2 ? a.light : a.metal[1]} opacity=".95" />);
    }
    return <><path d="M18 200 A182 182 0 0 1 382 200" fill="none" stroke={a.light} strokeWidth="1.2" opacity=".8" />{flags}</>;
  }
  if (kind === "bolts") {
    return (
      <>
        {[[34, 300], [366, 300], [34, 430], [366, 430]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 26} l${i % 2 ? -14 : 14} 22 h${i % 2 ? 10 : -10} l${i % 2 ? 12 : -12} 26`} fill="none" stroke="#a5f3ff" strokeWidth="2.4" strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 4px #22d3ee)" }} />
        ))}
        <path d="M184 34 L200 18 L216 34 M184 46 L200 30 L216 46" fill="none" stroke="#e6fbff" strokeWidth="3" strokeLinejoin="round" />
      </>
    );
  }
  if (kind === "crown") {
    return (
      <>
        <g transform="translate(200 34)">
          <path d="M-30 18 L-34 -10 L-16 2 L0 -22 L16 2 L34 -10 L30 18 Z" fill={a.trim} stroke="#7a5a10" strokeWidth="1.5" />
          <rect x="-31" y="20" width="62" height="9" rx="2" fill={a.trim} stroke="#7a5a10" strokeWidth="1.5" />
          {[-34, 0, 34].map(x => <circle key={x} cx={x} cy={x ? -12 : -24} r="4" fill="#fff6d0" stroke="#7a5a10" />)}
          <circle cx="0" cy="8" r="4.5" fill="#f472b6" />
        </g>
        {/* gold veins in the marble */}
        <path d="M48 520 C60 470 52 430 70 390 S 60 300 76 260" fill="none" stroke={a.trim} strokeWidth="1.2" opacity=".8" />
        <path d="M352 540 C340 480 350 420 330 380 S 340 290 324 250" fill="none" stroke={a.trim} strokeWidth="1" opacity=".7" />
        <path d={INNER_EDGE} fill="none" stroke={a.trim} strokeWidth="2.5" />
      </>
    );
  }
  return null;
}

export default function Arch({ packId, width = 420, offsetY, delay = 0.15 }) {
  const a = ARCHES[packId] || ARCHES["gold-rare"];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const g = k => `url(#${uid}${k})`;
  const [m0, m1, m2, m3] = a.metal;

  return (
    <motion.div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2"
      style={{ width, height: width * 1.4, marginLeft: -width / 2, marginTop: offsetY ?? -width * 0.78 }}
      initial={{ opacity: 0, y: 60, scale: 0.92 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.9, delay, ease: ease.out }}>
      {/* halo behind the gate */}
      <div className="absolute inset-[-10%] rounded-full opacity-60" style={{ background: `radial-gradient(48% 42% at 50% 40%, ${a.glow}66, transparent 70%)` }} />
      <svg viewBox="0 0 400 560" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`${uid}m`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={m0} /><stop offset=".3" stopColor={m1} /><stop offset=".55" stopColor={m2} /><stop offset=".8" stopColor={m3} /><stop offset="1" stopColor={m1} />
          </linearGradient>
          <linearGradient id={`${uid}s`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".25" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" />
          </linearGradient>
          {a.marble && (
            <filter id={`${uid}mb`} x="0" y="0" width="100%" height="100%">
              <feTurbulence type="fractalNoise" baseFrequency=".012 .04" numOctaves="4" seed="7" />
              <feColorMatrix type="matrix" values="0 0 0 0 .55  0 0 0 0 .55  0 0 0 0 .6  -4 0 0 0 2.6" />
            </filter>
          )}
          <clipPath id={`${uid}c`}><path d={OUTER} /></clipPath>
        </defs>

        {a.neon ? (
          <>
            {/* neon: hollow tubes with a bright core */}
            <path d={OUTER_EDGE} fill="none" stroke={a.glow} strokeWidth="10" strokeOpacity=".35" style={{ filter: `drop-shadow(0 0 12px ${a.glow})` }} />
            <path d={OUTER_EDGE} fill="none" stroke={g("m")} strokeWidth="4" />
            <path d={OUTER_EDGE} fill="none" stroke="#fff" strokeWidth="1.2" strokeOpacity=".8" />
            {a.double && <path d={INNER_EDGE} fill="none" stroke={a.light} strokeWidth="3" style={{ filter: `drop-shadow(0 0 8px ${a.light})` }} />}
            {!a.double && <path d={INNER_EDGE} fill="none" stroke={g("m")} strokeWidth="2.5" strokeOpacity=".8" />}
          </>
        ) : (
          <>
            {/* solid metal or marble gate */}
            <path d={OUTER} fill={a.marble ? m1 : g("m")} stroke={m2} strokeWidth="2" style={{ filter: `drop-shadow(0 14px 30px rgba(0,0,0,.6)) drop-shadow(0 0 18px ${a.glow}55)` }} />
            {a.marble && <rect width="400" height="560" clipPath={g("c")} filter={g("mb")} opacity=".55" />}
            <path d={OUTER} fill={g("s")} />
            <path d={MID} fill="none" stroke={a.trim || m0} strokeWidth="1.4" strokeOpacity=".7" />
            <path d={INNER_EDGE} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="3" />
            {/* pillar capitals */}
            {[34, 310].map(x => <rect key={x} x={x} y="196" width="56" height="12" rx="2" fill={a.trim || m0} stroke={m2} strokeWidth="1" />)}
            {[34, 310].map(x => <rect key={`b${x}`} x={x} y="546" width="56" height="14" rx="2" fill={a.trim || m0} stroke={m2} strokeWidth="1" />)}
          </>
        )}

        {/* light strip along the inner edge: the only loop, opacity only */}
        <path d={INNER_EDGE} fill="none" stroke={a.light} strokeWidth="2" strokeLinecap="round" className="arch-shimmer decor-loop" style={{ filter: `drop-shadow(0 0 6px ${a.light})` }} />

        <Deco kind={a.deco} a={a} uid={uid} />
      </svg>
    </motion.div>
  );
}
