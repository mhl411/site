// 8 esports-style football avatars (pure SVG, no external art).
export const AVATARS = [
  { name: "Striker", bg: ["#19f5a6", "#064e3b"], kit: "#0b0e14", acc: "#19f5a6", gear: "headband" },
  { name: "Playmaker", bg: ["#22d3ee", "#1e3a8a"], kit: "#f8fafc", acc: "#22d3ee", gear: "visor" },
  { name: "Wall", bg: ["#f59e0b", "#7c2d12"], kit: "#111827", acc: "#fcd34d", gear: "mohawk" },
  { name: "Keeper", bg: ["#a855f7", "#2e1065"], kit: "#fb923c", acc: "#f5d0fe", gear: "gloves" },
  { name: "Captain", bg: ["#f43f5e", "#4c0519"], kit: "#f8fafc", acc: "#fda4af", gear: "armband" },
  { name: "Winger", bg: ["#84cc16", "#14532d"], kit: "#1e293b", acc: "#d9f99d", gear: "bolt" },
  { name: "Legend", bg: ["#fde68a", "#92400e"], kit: "#0b0e14", acc: "#fde68a", gear: "crown" },
  { name: "Ghost", bg: ["#94a3b8", "#0f172a"], kit: "#0b0e14", acc: "#e2e8f0", gear: "mask" },
];

export default function Avatar({ i = 0, className = "h-10 w-10", ring = true }) {
  const a = AVATARS[((i % 8) + 8) % 8], id = `av${i}`;
  return (
    <svg viewBox="0 0 64 64" className={`${className} shrink-0 rounded-full ${ring ? "ring-2 ring-white/25" : ""}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}bg`} cx=".35" cy=".25" r=".9"><stop offset="0" stopColor={a.bg[0]} /><stop offset="1" stopColor={a.bg[1]} /></radialGradient>
        <clipPath id={`${id}c`}><circle cx="32" cy="32" r="32" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="64" height="64" fill={`url(#${id}bg)`} />
        <path d="M0 44 L64 20 L64 28 L0 52 Z" fill="#fff" opacity=".08" />
        {/* shoulders + kit */}
        <path d="M8 64 C10 50 20 44 32 44 C44 44 54 50 56 64 Z" fill={a.kit} />
        <path d="M26 44 L32 52 L38 44" fill="none" stroke={a.acc} strokeWidth="2.5" />
        {a.gear === "armband" && <rect x="47" y="52" width="7" height="5" rx="1" fill={a.acc} transform="rotate(-20 50 54)" />}
        {/* head */}
        <rect x="28" y="36" width="8" height="8" fill="#c68a5e" />
        <ellipse cx="32" cy="28" rx="10" ry="12" fill="#d9a074" />
        <path d="M22 24 C22 14 42 14 42 24 C38 20 26 20 22 24 Z" fill="#1f130c" />
        {a.gear === "headband" && <rect x="21.5" y="21" width="21" height="4" rx="1.5" fill={a.acc} />}
        {a.gear === "visor" && <path d="M22 26 H42 V30 C38 33 26 33 22 30 Z" fill={a.acc} opacity=".85" />}
        {a.gear === "mohawk" && <path d="M29 10 L35 10 L34 22 L30 22 Z" fill={a.acc} />}
        {a.gear === "crown" && <path d="M23 15 L26 8 L29 13 L32 6 L35 13 L38 8 L41 15 Z" fill={a.acc} stroke="#78350f" strokeWidth=".8" />}
        {a.gear === "mask" && <path d="M22 26 C26 23 38 23 42 26 L42 31 C38 29 26 29 22 31 Z" fill="#0b0e14" />}
        {a.gear !== "visor" && a.gear !== "mask" && <><circle cx="28" cy="29" r="1.3" fill="#1b0f0a" /><circle cx="36" cy="29" r="1.3" fill="#1b0f0a" /></>}
        <path d="M28.5 35 C30.5 36.5 33.5 36.5 35.5 35" stroke="#6b3a2a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        {a.gear === "gloves" && <><rect x="6" y="46" width="9" height="11" rx="3" fill={a.acc} /><rect x="49" y="46" width="9" height="11" rx="3" fill={a.acc} /></>}
        {a.gear === "bolt" && <path d="M48 8 L42 20 H47 L44 30 L53 16 H48 L51 8 Z" fill={a.acc} />}
      </g>
    </svg>
  );
}
