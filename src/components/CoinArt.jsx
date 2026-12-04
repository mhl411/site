import { useId } from "react";

// Custom coin illustrations for the Coin Shop presets: stack, pouch, chest.
function Defs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset=".5" stopColor="#f59e0b" /><stop offset="1" stopColor="#b45309" /></linearGradient>
      <linearGradient id={`${id}e`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#92400e" /><stop offset=".5" stopColor="#d97706" /><stop offset="1" stopColor="#78350f" /></linearGradient>
      <radialGradient id={`${id}g`} cx="50%" cy="60%" r="50%"><stop offset="0" stopColor="#f59e0b" stopOpacity=".45" /><stop offset="1" stopColor="#f59e0b" stopOpacity="0" /></radialGradient>
    </defs>
  );
}
const Coin = ({ id, x, y, r = 14 }) => (
  <g>
    <ellipse cx={x} cy={y + 3} rx={r} ry={r * .38} fill={`url(#${id}e)`} />
    <rect x={x - r} y={y} width={r * 2} height="3" fill={`url(#${id}e)`} />
    <ellipse cx={x} cy={y} rx={r} ry={r * .38} fill={`url(#${id}c)`} stroke="#fef3c7" strokeOpacity=".6" strokeWidth=".8" />
    <ellipse cx={x} cy={y} rx={r * .62} ry={r * .22} fill="none" stroke="#92400e" strokeOpacity=".5" strokeWidth="1" />
  </g>
);

// Stacks of coins; `stacks` is a list of heights.
export function CoinStack({ stacks = [4], className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const n = stacks.length, gap = 26, x0 = 50 - ((n - 1) * gap) / 2;
  return (
    <svg viewBox="0 0 100 80" className={className}>
      <Defs id={id} />
      <ellipse cx="50" cy="66" rx="44" ry="12" fill={`url(#${id}g)`} />
      {stacks.map((h, i) => Array.from({ length: h }, (_, k) => <Coin key={`${i}-${k}`} id={id} x={x0 + i * gap} y={66 - 4 - k * 5} r={12} />))}
    </svg>
  );
}

export function CoinPouch({ big = false, className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 100 80" className={className}>
      <Defs id={id} />
      <defs><linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a16207" /><stop offset=".55" stopColor="#713f12" /><stop offset="1" stopColor="#3f2307" /></linearGradient></defs>
      <ellipse cx="50" cy="68" rx="44" ry="11" fill={`url(#${id}g)`} />
      {big && <><Coin id={id} x={22} y={66} r={10} /><Coin id={id} x={80} y={67} r={10} /><Coin id={id} x={74} y={62} r={10} /></>}
      <path d="M36 26 C24 34 18 50 22 62 C26 72 74 72 78 62 C82 50 76 34 64 26 Z" fill={`url(#${id}p)`} />
      <path d="M34 22 C40 28 60 28 66 22 L62 30 C56 33 44 33 38 30 Z" fill="#854d0e" />
      <path d="M36 29 C44 33 56 33 64 29" stroke="#f59e0b" strokeWidth="3" fill="none" />
      <path d="M40 16 C44 22 56 22 60 16 C56 24 44 24 40 16 Z" fill="#a16207" />
      <Coin id={id} x={42} y={20} r={7} /><Coin id={id} x={56} y={18} r={7} />
      <circle cx="50" cy="52" r="10" fill={`url(#${id}c)`} stroke="#fef3c7" strokeOpacity=".5" />
      <text x="50" y="56.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#78350f" fontFamily="Barlow Condensed, sans-serif">C</text>
      <path d="M30 44 C30 54 34 62 40 66" stroke="#fff" strokeOpacity=".15" strokeWidth="3" fill="none" />
    </svg>
  );
}

export function CoinChest({ className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg viewBox="0 0 100 80" className={className}>
      <Defs id={id} />
      <defs><linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7c2d12" /><stop offset="1" stopColor="#431407" /></linearGradient></defs>
      <ellipse cx="50" cy="70" rx="46" ry="11" fill={`url(#${id}g)`} />
      <path d="M16 36 C16 20 84 20 84 36 Z" fill={`url(#${id}w)`} transform="rotate(-14 16 36)" />
      {[[34, 34], [48, 30], [62, 33], [41, 28], [56, 27], [70, 35], [28, 37]].map(([x, y], i) => <Coin key={i} id={id} x={x} y={y} r={8} />)}
      <rect x="16" y="36" width="68" height="32" rx="3" fill={`url(#${id}w)`} />
      <rect x="16" y="36" width="68" height="5" fill="#f59e0b" />
      <rect x="16" y="62" width="68" height="5" fill="#d97706" />
      <rect x="24" y="36" width="5" height="32" fill="#d97706" /><rect x="71" y="36" width="5" height="32" fill="#d97706" />
      <rect x="44" y="42" width="12" height="14" rx="2" fill="#fbbf24" stroke="#78350f" /><circle cx="50" cy="48" r="2" fill="#78350f" />
      <path d="M10 30 L14 24 M90 30 L86 24 M50 12 L50 6" stroke="#fde68a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
