import { useId } from "react";

// Original currency art in the Z1 logo style: a minted gold coin struck with the Z1 monogram
// over an etched pitch, and Points as a small pitch tile (like the logo) with a mint "P". No real logos, letters or marks from any game publisher.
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
        <linearGradient id={`${id}mono`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFBEB" /><stop offset=".5" stopColor="#FDE68A" /><stop offset="1" stopColor="#F59E0B" /></linearGradient>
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
      {/* etched pitch: halfway line and centre circle, like the Z1 logo tile */}
      <g fill="none" stroke="#92400E" strokeOpacity=".55" strokeWidth=".9">
        <path d="M13.6 29h34.8" /><ellipse cx="31" cy="29" rx="7.2" ry="6.8" />
      </g>
      {/* raised Z1 monogram (same strokes as the site logo) */}
      <g transform="translate(6.8 2.9) scale(.8)" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5.6">
        <g stroke="#78350f" strokeOpacity=".75" transform="translate(1.1 1.1)"><path d="M17 23h15L17 42h15" /><path d="M39 26l4.5-3V42" /></g>
        <g stroke="#FEF9C3" strokeOpacity=".9" transform="translate(-.6 -.6)"><path d="M17 23h15L17 42h15" /><path d="M39 26l4.5-3V42" /></g>
        <path d="M17 23h15L17 42h15" stroke={`url(#${id}mono)`} />
        <path d="M39 26l4.5-3V42" stroke="#FFFBEB" />
      </g>
      {/* the ball flying into the top corner */}
      <g transform="translate(46 14.8)">
        <circle r="3.3" fill="#FFFBEB" stroke="#92400E" strokeWidth=".8" />
        <path d="M0-1.4l1.35 1-.5 1.6h-1.7l-.5-1.6z" fill="#92400E" />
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
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0 ${glow ? "drop-shadow-[0_0_6px_rgba(25,245,166,.6)]" : ""}`} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B9FFE6" /><stop offset=".5" stopColor="#19F5A6" /><stop offset="1" stopColor="#08B276" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B9FFE6" /><stop offset="1" stopColor="#0E9F6E" /></linearGradient>
        <radialGradient id={`${id}glow`} cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#19F5A6" stopOpacity=".3" /><stop offset="1" stopColor="#19F5A6" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}k`}><rect x="5" y="4" width="54" height="56" rx="10" /></clipPath>
      </defs>
      {/* pitch tile with mown stripes */}
      <g clipPath={`url(#${id}k)`}>
        <rect x="5" y="4" width="54" height="56" fill="#0A1F18" />
        {[0, 2, 4, 6, 8].map(i => <rect key={i} x="5" y={4 + i * 6.2} width="54" height="6.2" fill="#0E2A20" />)}
        <circle cx="32" cy="32" r="24" fill={`url(#${id}glow)`} />
        <g fill="none" stroke="rgb(134 255 211 / .45)" strokeWidth="1.5"><path d="M5 32h54" /><circle cx="32" cy="32" r="9" /><path d="M21 4v7h22V4M21 60v-7h22v7" /></g>
      </g>
      <rect x="5" y="4" width="54" height="56" rx="10" fill="none" stroke={`url(#${id}b)`} strokeWidth="2.6" />
      {/* "P" in the logo's monogram stroke */}
      <path d="M24 45V20h9.5a7.5 7.5 0 0 1 0 15H24" fill="none" stroke="#04140f" strokeOpacity=".7" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" transform="translate(1 1)" />
      <path d="M24 45V20h9.5a7.5 7.5 0 0 1 0 15H24" fill="none" stroke={`url(#${id}p)`} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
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
