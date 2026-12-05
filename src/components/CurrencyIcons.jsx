import { useId } from "react";

// Original currency art: a minted gold coin with a shield-and-pentagon emblem, and a faceted
// emerald "P" crystal. No real logos, letters or marks from any game publisher.
const useSid = () => "c" + useId().replace(/[^a-zA-Z0-9]/g, "");

// Coin face drawn in a 64x64 box; usable inside any <svg> (the wheel uses it as a nested svg).
export function GoldCoinGlyph({ id }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}rim`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#78350f" /><stop offset=".25" stopColor="#92400E" /><stop offset=".55" stopColor="#d97706" /><stop offset=".8" stopColor="#92400E" /><stop offset="1" stopColor="#5b2a06" /></linearGradient>
        <pattern id={`${id}reed`} width="2.2" height="8" patternUnits="userSpaceOnUse"><rect width="1.1" height="8" fill="#000" opacity=".28" /></pattern>
        <linearGradient id={`${id}face`} x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stopColor="#FEF08A" /><stop offset=".35" stopColor="#FBBF24" /><stop offset=".72" stopColor="#d97706" /><stop offset="1" stopColor="#92400E" /></linearGradient>
        <linearGradient id={`${id}well`} x1=".8" y1="1" x2=".2" y2="0"><stop offset="0" stopColor="#FDE68A" /><stop offset=".5" stopColor="#F59E0B" /><stop offset="1" stopColor="#b45309" /></linearGradient>
        <radialGradient id={`${id}inner`} cx=".5" cy=".5" r=".55"><stop offset=".75" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#5b2a06" stopOpacity=".55" /></radialGradient>
        <linearGradient id={`${id}gloss`} x1="0" y1="0" x2="1" y2="1"><stop offset=".28" stopColor="#fff" stopOpacity="0" /><stop offset=".42" stopColor="#fff" stopOpacity="1" /><stop offset=".55" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}clip`}><ellipse cx="31" cy="29" rx="26" ry="24.5" /></clipPath>
      </defs>
      {/* reeded edge: the disc is tilted, so the rim shows below and to the right */}
      <ellipse cx="33" cy="34" rx="26" ry="24.5" fill={`url(#${id}rim)`} />
      <ellipse cx="33" cy="34" rx="26" ry="24.5" fill={`url(#${id}reed)`} />
      <ellipse cx="33" cy="34" rx="26" ry="24.5" fill="none" stroke="#451a03" strokeOpacity=".6" strokeWidth=".8" />
      {/* face */}
      <ellipse cx="31" cy="29" rx="26" ry="24.5" fill={`url(#${id}face)`} />
      <ellipse cx="31" cy="29" rx="25" ry="23.5" fill="none" stroke="#FEF9C3" strokeOpacity=".7" strokeWidth="1" />
      {/* recessed ring with bevel */}
      <ellipse cx="31" cy="29" rx="19.5" ry="18.3" fill="none" stroke="#92400E" strokeWidth="2.4" />
      <ellipse cx="31.6" cy="29.6" rx="19.5" ry="18.3" fill="none" stroke="#FEF08A" strokeOpacity=".75" strokeWidth=".9" />
      <ellipse cx="31" cy="29" rx="17.6" ry="16.5" fill={`url(#${id}well)`} />
      <ellipse cx="31" cy="29" rx="17.6" ry="16.5" fill={`url(#${id}inner)`} />
      {/* embossed shield with a ball pentagon */}
      <g transform="translate(31 29)">
        <path d="M0 -12.5 L10 -8.5 V0 C10 6.5 5.5 10.5 0 13 C-5.5 10.5 -10 6.5 -10 0 V-8.5 Z" fill="#FEF3C7" opacity=".55" transform="translate(-.7 -.7)" />
        <path d="M0 -12.5 L10 -8.5 V0 C10 6.5 5.5 10.5 0 13 C-5.5 10.5 -10 6.5 -10 0 V-8.5 Z" fill="#b45309" opacity=".7" transform="translate(.8 .8)" />
        <path d="M0 -12.5 L10 -8.5 V0 C10 6.5 5.5 10.5 0 13 C-5.5 10.5 -10 6.5 -10 0 V-8.5 Z" fill="#F59E0B" />
        <path d="M0 -9.5 L7.5 -6.5 V0 C7.5 4.8 4 7.8 0 9.8 C-4 7.8 -7.5 4.8 -7.5 0 V-6.5 Z" fill="none" stroke="#FEF08A" strokeOpacity=".8" strokeWidth=".8" />
        <path d="M0 -4.6 L4.4 -1.4 L2.7 3.8 H-2.7 L-4.4 -1.4 Z" fill="#92400E" />
        <path d="M0 -4.6 L4.4 -1.4 L2.7 3.8 H-2.7 L-4.4 -1.4 Z" fill="none" stroke="#FEF08A" strokeOpacity=".7" strokeWidth=".6" transform="translate(-.4 -.4)" />
        <path d="M0 -4.6 V-8 M4.4 -1.4 L7.2 -2.6 M2.7 3.8 L4.4 6.6 M-2.7 3.8 L-4.4 6.6 M-4.4 -1.4 L-7.2 -2.6" stroke="#92400E" strokeWidth="1" strokeLinecap="round" />
      </g>
      {/* gloss */}
      <g clipPath={`url(#${id}clip)`}><rect x="-10" y="-10" width="84" height="84" fill={`url(#${id}gloss)`} opacity=".4" /></g>
      <ellipse cx="20" cy="15" rx="7" ry="3" fill="#fff" opacity=".45" transform="rotate(-35 20 15)" />
    </>
  );
}

export function GoldCoinIcon({ className = "h-5 w-5", glow = true, title }) {
  const id = useSid();
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0 ${glow ? "drop-shadow-[0_0_6px_rgba(251,191,36,.55)]" : ""}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <GoldCoinGlyph id={id} />
    </svg>
  );
}

export function ProPointsIcon({ className = "h-5 w-5", glow = true, title }) {
  const id = useSid();
  // elongated hexagon with chamfered corners, split into facets
  const O = "32,2 52,12 56,20 56,44 52,52 32,62 12,52 8,44 8,20 12,12";
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0 ${glow ? "drop-shadow-[0_0_6px_rgba(52,211,153,.7)]" : ""}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A7F3D0" /><stop offset="1" stopColor="#34D399" /></linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#34D399" /><stop offset=".55" stopColor="#10B981" /><stop offset="1" stopColor="#065F46" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stopColor="#fff" stopOpacity="0" /><stop offset=".45" stopColor="#fff" stopOpacity=".55" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}k`}><polygon points={O} /></clipPath>
      </defs>
      <polygon points={O} fill="#064e3b" />
      {/* facets */}
      <polygon points="32,2 12,12 20,20 32,15" fill={`url(#${id}t)`} />
      <polygon points="32,2 52,12 44,20 32,15" fill="#6EE7B7" />
      <polygon points="12,12 8,20 8,44 12,52 20,44 20,20" fill="#10B981" />
      <polygon points="52,12 56,20 56,44 52,52 44,44 44,20" fill="#065F46" />
      <polygon points="12,52 32,62 52,52 44,44 32,49 20,44" fill="#047857" />
      <polygon points="20,20 32,15 44,20 44,44 32,49 20,44" fill={`url(#${id}c)`} />
      <polyline points="20,20 32,15 44,20" fill="none" stroke="#A7F3D0" strokeOpacity=".8" strokeWidth=".8" />
      <g clipPath={`url(#${id}k)`}><rect x="0" y="0" width="64" height="64" fill={`url(#${id}g)`} /></g>
      {/* italic sport "P" */}
      <g transform="translate(32 33) skewX(-14)">
        <path d="M-7 12 V-12 H3 C9.5 -12 12 -8.5 12 -4 C12 0.8 9 4 3 4 H-0.5 V12 Z M-0.5 -2 H2.5 C4.8 -2 5.6 -3 5.6 -4 C5.6 -5.2 4.8 -6 2.5 -6 H-0.5 Z"
          fill="#ffffff" stroke="#022c22" strokeWidth="2.2" strokeLinejoin="round" paintOrder="stroke" style={{ filter: "drop-shadow(0 0 2px rgba(255,255,255,.8))" }} />
      </g>
      <polygon points={O} fill="none" stroke="#34D399" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

// ---- bundles for the calculator presets ----
function Stack({ x, y, n, id, w = 28 }) {
  // flat-lying coins seen from the side; y is the bottom of the stack
  const h = 4.2, rx = w / 2, ry = w * .22;
  return (
    <g>
      <ellipse cx={x} cy={y + 2} rx={rx + 3} ry={ry * .8} fill="#000" opacity=".35" />
      {Array.from({ length: n }, (_, i) => {
        const cy = y - i * h;
        return (
          <g key={i}>
            <path d={`M${x - rx} ${cy - h} V${cy} A${rx} ${ry} 0 0 0 ${x + rx} ${cy} V${cy - h} Z`} fill={`url(#${id}side)`} />
            <path d={`M${x - rx} ${cy - h} V${cy} A${rx} ${ry} 0 0 0 ${x + rx} ${cy} V${cy - h} Z`} fill={`url(#${id}reedv)`} />
            <ellipse cx={x} cy={cy - h} rx={rx} ry={ry} fill={`url(#${id}top)`} />
            {i === n - 1 && <><ellipse cx={x} cy={cy - h} rx={rx * .66} ry={ry * .66} fill="none" stroke="#92400E" strokeWidth=".9" /><path d={`M${x} ${cy - h - ry * .4} l${rx * .18} ${ry * .25} -${rx * .07} ${ry * .4} h-${rx * .22} l-${rx * .07} -${ry * .4} z`} fill="#b45309" /></>}
          </g>
        );
      })}
    </g>
  );
}
const Face = ({ x, y, s = 16, r = 0, id }) => (
  <svg x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 64 64" overflow="visible"><g transform={`rotate(${r} 32 32)`}><GoldCoinGlyph id={id} /></g></svg>
);
const Spark = ({ x, y, s = 4, o = 1 }) => <path d={`M${x} ${y - s} L${x + s * .25} ${y - s * .25} L${x + s} ${y} L${x + s * .25} ${y + s * .25} L${x} ${y + s} L${x - s * .25} ${y + s * .25} L${x - s} ${y} L${x - s * .25} ${y - s * .25} Z`} fill="#FEF9C3" opacity={o} />;

export function CoinBundleVisual({ level = 1, className = "h-20" }) {
  const id = useSid(), L = Math.max(1, Math.min(5, level));
  return (
    <svg viewBox="0 0 120 90" className={`${className} overflow-visible`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#78350f" /><stop offset=".3" stopColor="#d97706" /><stop offset=".55" stopColor="#FBBF24" /><stop offset="1" stopColor="#92400E" /></linearGradient>
        <pattern id={`${id}reedv`} width="2" height="6" patternUnits="userSpaceOnUse"><rect width="1" height="6" fill="#000" opacity=".22" /></pattern>
        <linearGradient id={`${id}top`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FEF08A" /><stop offset=".5" stopColor="#FBBF24" /><stop offset="1" stopColor="#b45309" /></linearGradient>
        <radialGradient id={`${id}glow`}><stop offset="0" stopColor="#FBBF24" stopOpacity=".55" /><stop offset="1" stopColor="#FBBF24" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}sack`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a16207" /><stop offset=".5" stopColor="#713f12" /><stop offset="1" stopColor="#3f2408" /></linearGradient>
        <linearGradient id={`${id}case`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1e293b" /><stop offset="1" stopColor="#020617" /></linearGradient>
      </defs>
      <ellipse cx="60" cy="52" rx={22 + L * 8} ry={18 + L * 5} fill={`url(#${id}glow)`} />

      {L === 1 && <Stack x={60} y={74} n={4} id={id} w={34} />}

      {L === 2 && <>
        <Stack x={46} y={76} n={4} id={id} w={30} /><Stack x={74} y={72} n={7} id={id} w={30} />
        <Spark x={92} y={30} s={5} /><Spark x={30} y={46} s={3.5} o={.8} /><Spark x={84} y={18} s={2.5} o={.7} />
      </>}

      {L === 3 && <>
        {/* open pouch */}
        <path d="M38 80 C26 78 24 58 36 46 C40 42 42 38 40 34 H80 C78 38 80 42 84 46 C96 58 94 78 82 80 Z" fill={`url(#${id}sack)`} />
        <ellipse cx="60" cy="34" rx="21" ry="6" fill="#3f2408" />
        <Face x={52} y={30} s={18} r={-12} id={id + "a"} /><Face x={66} y={28} s={18} r={10} id={id + "b"} /><Face x={59} y={22} s={16} id={id + "c"} />
        <path d="M40 36 C48 40 72 40 80 36" stroke="#fbbf24" strokeWidth="2.5" fill="none" />
        <path d="M58 37 l-6 10 M62 37 l6 10" stroke="#fbbf24" strokeWidth="1.6" />
        <Face x={24} y={76} s={16} r={-25} id={id + "d"} /><Face x={98} y={78} s={14} r={20} id={id + "e"} /><Face x={90} y={66} s={11} r={40} id={id + "f"} />
        <Spark x={28} y={36} s={4} />
      </>}

      {L === 4 && <>
        {/* light rays */}
        <g opacity=".55">{Array.from({ length: 12 }, (_, i) => <path key={i} d="M60 50 L56 -6 L64 -6 Z" fill="#FDE68A" opacity={i % 2 ? .35 : .7} transform={`rotate(${i * 30} 60 50)`} />)}</g>
        {/* mound of coins */}
        {[[18, 80, 4], [32, 80, 4], [46, 80, 4], [60, 80, 4], [74, 80, 4], [88, 80, 4], [102, 80, 4], [25, 70, 3], [39, 70, 3], [53, 70, 3], [67, 70, 3], [81, 70, 3], [95, 70, 3], [32, 60, 2], [46, 60, 2], [60, 60, 2], [74, 60, 2], [88, 60, 2], [46, 50, 1], [60, 50, 1], [74, 50, 1], [60, 41, 0]]
          .map(([x, y], i) => <Face key={i} x={x} y={y} s={18} r={(i * 37) % 60 - 30} id={`${id}m${i}`} />)}
        <Spark x={98} y={34} s={5} /><Spark x={20} y={40} s={4} />
      </>}

      {L === 5 && <>
        {/* futuristic case, lid open, overflowing */}
        <path d="M22 30 L32 12 H88 L98 30 Z" fill={`url(#${id}case)`} stroke="#22d3ee" strokeWidth="1.2" />
        <path d="M30 26 L36 16 H84 L90 26" fill="none" stroke="#22d3ee" strokeOpacity=".5" strokeWidth=".8" />
        {[[34, 36], [46, 33], [58, 31], [70, 32], [82, 35], [40, 28], [53, 25], [66, 25], [78, 28], [60, 19]].map(([x, y], i) => <Face key={i} x={x} y={y} s={17} r={(i * 41) % 70 - 35} id={`${id}o${i}`} />)}
        <path d="M18 40 H102 L96 84 H24 Z" fill={`url(#${id}case)`} stroke="#22d3ee" strokeWidth="1.4" />
        <path d="M24 48 H96 M28 76 H92" stroke="#22d3ee" strokeOpacity=".4" strokeWidth=".8" />
        <rect x="52" y="54" width="16" height="12" rx="2" fill="#0f172a" stroke="#fbbf24" strokeWidth="1.2" /><circle cx="60" cy="60" r="2.2" fill="#fbbf24" />
        <path d="M18 40 L14 44 L20 84 H24" fill="#0b1220" stroke="#22d3ee" strokeOpacity=".6" strokeWidth=".8" />
        <path d="M102 40 L106 44 L100 84 H96" fill="#0b1220" stroke="#22d3ee" strokeOpacity=".6" strokeWidth=".8" />
        <Face x={14} y={84} s={14} r={-30} id={`${id}p1`} /><Face x={106} y={82} s={13} r={25} id={`${id}p2`} />
        {/* floating particles */}
        {[[20, 14], [100, 10], [12, 32], [108, 30], [40, 4], [84, 2]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={1.4 + (i % 3) * .5} fill={i % 2 ? "#FEF08A" : "#22d3ee"}>
            <animate attributeName="cy" values={`${y};${y - 6};${y}`} dur={`${2 + i * .35}s`} repeatCount="indefinite" />
            <animate attributeName="opacity" values="1;.3;1" dur={`${2 + i * .35}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </>}
    </svg>
  );
}

export const bundleLevel = k => (k >= 10000 ? 5 : k >= 2000 ? 4 : k >= 1000 ? 3 : k >= 500 ? 2 : 1);
