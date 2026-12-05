import { useId } from "react";

// Club crest drawn in SVG: one of four outlines, two club colours and a symbol.
//   <ClubCrest crest={{ shape: "shield", c1: "#19f5a6", c2: "#0f172a", symbol: "lion" }} className="h-24 w-24" />
const OUTLINE = {
  shield: "M50 4 L92 16 V58 C92 88 72 106 50 116 C28 106 8 88 8 58 V16 Z",
  round: "M50 6 A54 54 0 1 1 49.9 6 Z",
  classic: "M10 8 H90 V52 C90 84 70 104 50 116 C30 104 10 84 10 52 Z",
  hex: "M50 4 L94 30 V86 L50 114 L6 86 V30 Z",
};
// symbols on a 100x100 box, centred at (50, 58)
function Symbol({ id, fill, stroke }) {
  switch (id) {
    case "crown": return <path d="M26 74 L22 42 L38 54 L50 34 L62 54 L78 42 L74 74 Z M26 80 H74 V86 H26 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
    case "bolt": return <path d="M56 28 L32 64 H48 L42 90 L70 50 H53 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
    case "star": return <path d="M50 30 L57.6 49.5 L78.5 50.7 L62.3 63.9 L67.6 84.3 L50 73 L32.4 84.3 L37.7 63.9 L21.5 50.7 L42.4 49.5 Z" fill={fill} stroke={stroke} strokeWidth="2.5" strokeLinejoin="round" />;
    case "ball": return (
      <g stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
        <circle cx="50" cy="60" r="26" fill={fill} />
        <path d="M50 49 L60.5 56.6 L56.5 69 H43.5 L39.5 56.6 Z" fill={stroke} />
        <path d="M50 49 V35 M60.5 56.6 L74 52 M56.5 69 L64 81 M43.5 69 L36 81 M39.5 56.6 L26 52" fill="none" />
      </g>
    );
    default: // lion head: mane, face, ears, eyes, muzzle
      return (
        <g stroke={stroke} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M50 28 L60 33 L71 31 L73 42 L82 49 L76 59 L80 70 L69 74 L65 85 L54 83 L50 91 L46 83 L35 85 L31 74 L20 70 L24 59 L18 49 L27 42 L29 31 L40 33 Z" fill={fill} />
          <path d="M50 41 C60 41 66 49 66 59 C66 70 59 78 50 78 C41 78 34 70 34 59 C34 49 40 41 50 41 Z" fill={stroke} />
          <circle cx="43.5" cy="57" r="2.6" fill={fill} stroke="none" /><circle cx="56.5" cy="57" r="2.6" fill={fill} stroke="none" />
          <path d="M45 66 L50 70 L55 66 Z" fill={fill} stroke="none" />
          <path d="M50 70 V73 M44 74 Q50 78 56 74" fill="none" stroke={fill} strokeWidth="2" />
        </g>
      );
  }
}

export default function ClubCrest({ crest, className = "h-16 w-16", glow = true, title }) {
  const id = useId().replace(/:/g, ""), { shape = "shield", c1 = "#19f5a6", c2 = "#0f172a", symbol = "lion" } = crest || {};
  const path = OUTLINE[shape] || OUTLINE.shield;
  return (
    <svg viewBox="0 0 100 120" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}
      style={glow ? { filter: `drop-shadow(0 6px 18px ${c1}55)` } : undefined}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c2} /><stop offset="1" stopColor={c2} stopOpacity=".82" /></linearGradient>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`c${id}`}><path d={path} /></clipPath>
      </defs>
      <path d={path} fill={`url(#g${id})`} />
      <g clipPath={`url(#c${id})`}>
        <path d="M0 0 H100 V14 H0 Z" fill={c1} opacity=".9" />
        <path d="M0 102 H100 V120 H0 Z" fill={c1} opacity=".25" />
      </g>
      <g transform="translate(50 62) scale(.82) translate(-50 -60)"><Symbol id={symbol} fill={c1} stroke={c2} /></g>
      <path d={path} fill={`url(#s${id})`} />
      <path d={path} fill="none" stroke={c1} strokeWidth="4" />
      <path d={path} fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="1" transform="translate(50 60) scale(.9) translate(-50 -60)" />
    </svg>
  );
}

// Football shirt in club colours. Home: body c1, trim c2. Away: white body, c1 trim.
export function Kit({ crest, kit = "home", className = "h-20 w-20" }) {
  const { c1 = "#19f5a6", c2 = "#0f172a" } = crest || {};
  const body = kit === "home" ? c1 : "#f1f5f9", trim = kit === "home" ? c2 : c1, stripe = kit === "home" ? c2 : c2;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <path d="M34 10 L20 16 L6 34 L18 44 L26 36 V90 H74 V36 L82 44 L94 34 L80 16 L66 10 C62 18 38 18 34 10 Z" fill={body} stroke="rgba(0,0,0,.35)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M34 10 C38 18 62 18 66 10" fill="none" stroke={trim} strokeWidth="5" />
      <path d="M6 34 L18 44 M94 34 L82 44" stroke={trim} strokeWidth="5" />
      <path d="M26 82 H74" stroke={stripe} strokeWidth="4" opacity=".5" />
      <path d="M40 28 V88 M60 28 V88" stroke={trim} strokeWidth="3" opacity=".22" />
    </svg>
  );
}
