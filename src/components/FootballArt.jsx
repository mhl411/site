import { useId } from "react";

// Detailed football illustrations in SVG: ball, trophy, boot, whistle, goal, corner flag, scarf, pitch lines.
const uid = () => useId().replace(/[^a-zA-Z0-9]/g, "");
const P = (cx, cy, r, rot, sx = 1, sy = 1, n = 5) => Array.from({ length: n }, (_, i) => {
  const a = (rot + i * (360 / n)) * Math.PI / 180;
  return [cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy];
});
const pts = a => a.map(p => p.map(v => v.toFixed(2)).join(",")).join(" ");

// Classic panelled ball, front view with foreshortened outer pentagons.
export function Ball({ className = "", style, panel = "#111827", glow = false, ...rest }) {
  const id = uid();
  const center = P(50, 50, 12.5, -90);
  const outer = Array.from({ length: 5 }, (_, k) => {
    const a = -90 + k * 72, ar = a * Math.PI / 180, d = 35, cx = 50 + Math.cos(ar) * d, cy = 50 + Math.sin(ar) * d;
    // pentagon pointing to the centre, squashed along the radius
    const raw = P(0, 0, 11, 180, .62, 1);
    const rot = p => { const [x, y] = p; return [cx + x * Math.cos(ar) - y * Math.sin(ar), cy + x * Math.sin(ar) + y * Math.cos(ar)]; };
    return raw.map(rot);
  });
  const seams = [];
  center.forEach((v, k) => seams.push([v, outer[k][0]]));
  outer.forEach((o, k) => { const n = outer[(k + 1) % 5]; seams.push([o[1], n[4]]); seams.push([o[2], [50 + (o[2][0] - 50) * 1.6, 50 + (o[2][1] - 50) * 1.6]]); seams.push([o[3], [50 + (o[3][0] - 50) * 1.6, 50 + (o[3][1] - 50) * 1.6]]); });
  return (
    <svg viewBox="0 0 100 100" className={className} style={style} aria-hidden="true" {...rest}>
      <defs>
        <radialGradient id={`${id}s`} cx="36%" cy="30%" r="75%"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#e7ebf1" /><stop offset=".85" stopColor="#b8c0cc" /><stop offset="1" stopColor="#7d8796" /></radialGradient>
        <radialGradient id={`${id}d`} cx="36%" cy="30%" r="80%"><stop offset=".45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
        <radialGradient id={`${id}h`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <clipPath id={`${id}c`}><circle cx="50" cy="50" r="46" /></clipPath>
      </defs>
      {glow && <circle cx="50" cy="50" r="49" fill="#fff" opacity=".12" />}
      <ellipse cx="50" cy="97" rx="30" ry="3" fill="#000" opacity=".35" />
      <circle cx="50" cy="50" r="46" fill={`url(#${id}s)`} />
      <g clipPath={`url(#${id}c)`}>
        {seams.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#5b6472" strokeWidth=".9" strokeLinecap="round" />)}
        <polygon points={pts(center)} fill={panel} />
        {outer.map((o, i) => <polygon key={i} points={pts(o)} fill={panel} />)}
        {/* stitching */}
        <polygon points={pts(P(50, 50, 14.2, -90))} fill="none" stroke="#9aa3af" strokeWidth=".45" strokeDasharray="1 1.2" />
        <circle cx="50" cy="50" r="46" fill={`url(#${id}d)`} />
        <ellipse cx="36" cy="28" rx="16" ry="10" fill={`url(#${id}h)`} transform="rotate(-30 36 28)" opacity=".8" />
      </g>
      <circle cx="50" cy="50" r="45.6" fill="none" stroke="#000" strokeOpacity=".25" strokeWidth=".8" />
    </svg>
  );
}

// Gold trophy with handles, engraved band and plinth.
export function Trophy({ className = "", style, ...rest }) {
  const id = uid();
  return (
    <svg viewBox="0 0 100 130" className={className} style={style} aria-hidden="true" {...rest}>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a4a06" /><stop offset=".18" stopColor="#e9b531" /><stop offset=".38" stopColor="#fff3c4" /><stop offset=".55" stopColor="#f5c542" /><stop offset=".8" stopColor="#a66d0a" /><stop offset="1" stopColor="#5a3504" /></linearGradient>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b2f38" /><stop offset="1" stopColor="#0d0f14" /></linearGradient>
        <radialGradient id={`${id}r`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#ffd56a" stopOpacity=".55" /><stop offset="1" stopColor="#ffd56a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="50" cy="45" r="46" fill={`url(#${id}r)`} />
      {/* handles */}
      <path d="M24 22 C6 22 6 52 30 58 L31 52 C16 48 15 30 25 29 Z" fill={`url(#${id}g)`} stroke="#5a3504" strokeWidth=".6" />
      <path d="M76 22 C94 22 94 52 70 58 L69 52 C84 48 85 30 75 29 Z" fill={`url(#${id}g)`} stroke="#5a3504" strokeWidth=".6" />
      {/* cup */}
      <path d="M22 14 L78 14 C78 44 70 62 50 68 C30 62 22 44 22 14 Z" fill={`url(#${id}g)`} stroke="#5a3504" strokeWidth=".7" />
      <ellipse cx="50" cy="14" rx="28" ry="4.5" fill="#fff3c4" stroke="#a66d0a" strokeWidth=".7" />
      <ellipse cx="50" cy="14.6" rx="24" ry="3" fill="#7a4a06" opacity=".55" />
      <path d="M25 26 L75 26" stroke="#7a4a06" strokeWidth="1.2" opacity=".6" /><path d="M25 28 L75 28" stroke="#fff3c4" strokeWidth=".6" opacity=".7" />
      <path d="M50 33 L53.2 40.5 L61.3 41 L55 46 L57.2 54 L50 49.5 L42.8 54 L45 46 L38.7 41 L46.8 40.5 Z" fill="#fff8dc" stroke="#a66d0a" strokeWidth=".6" />
      <path d="M31 18 C31 40 36 54 44 61" stroke="#fff" strokeOpacity=".55" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {/* stem */}
      <path d="M45 67 L55 67 L54 78 C60 80 62 84 62 86 L38 86 C38 84 40 80 46 78 Z" fill={`url(#${id}g)`} stroke="#5a3504" strokeWidth=".6" />
      <ellipse cx="50" cy="72" rx="7" ry="2" fill="#fff3c4" opacity=".8" />
      {/* plinth */}
      <path d="M30 86 L70 86 L74 104 L26 104 Z" fill={`url(#${id}b)`} />
      <rect x="22" y="104" width="56" height="10" rx="1.5" fill={`url(#${id}b)`} />
      <rect x="36" y="91" width="28" height="8" rx="1" fill={`url(#${id}g)`} />
      <path d="M40 95 L60 95" stroke="#5a3504" strokeWidth=".8" strokeDasharray="2 1.2" />
      <path d="M30 86 L70 86" stroke="#ffd56a" strokeWidth=".8" opacity=".7" />
      <ellipse cx="50" cy="118" rx="34" ry="3" fill="#000" opacity=".4" />
    </svg>
  );
}

// Football boot, side view, with studs, laces and stripes.
export function Boot({ className = "", style, upper = "#0f172a", accent = "#19f5a6", sole = "#e5e7eb", ...rest }) {
  const id = uid();
  return (
    <svg viewBox="0 0 170 84" className={className} style={style} aria-hidden="true" {...rest}>
      <defs>
        <linearGradient id={`${id}u`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".22" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={sole} /><stop offset="1" stopColor="#9ca3af" /></linearGradient>
        <pattern id={`${id}t`} width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".55" fill="#fff" opacity=".14" /></pattern>
      </defs>
      <ellipse cx="86" cy="80" rx="74" ry="3.5" fill="#000" opacity=".35" />
      {/* studs */}
      {[[26, 6], [44, 6], [62, 5], [104, 5], [126, 6], [144, 6]].map(([x, h], i) => <path key={i} d={`M${x - 4} 66 L${x - 2.5} ${66 + h} L${x + 2.5} ${66 + h} L${x + 4} 66 Z`} fill="#cbd5e1" stroke="#64748b" strokeWidth=".6" />)}
      {/* sole */}
      <path d="M8 58 C8 64 14 68 24 68 L150 68 C160 68 166 64 164 58 L160 54 L12 54 Z" fill={`url(#${id}s)`} stroke="#6b7280" strokeWidth=".7" />
      {/* upper */}
      <path d="M12 56 C8 44 12 26 22 18 C28 13 40 12 46 18 L58 30 C72 40 96 42 122 42 C142 42 156 46 162 54 L164 58 L12 58 Z" fill={upper} />
      <path d="M12 56 C8 44 12 26 22 18 C28 13 40 12 46 18 L58 30 C72 40 96 42 122 42 C142 42 156 46 162 54 L164 58 L12 58 Z" fill={`url(#${id}t)`} />
      <path d="M12 56 C8 44 12 26 22 18 C28 13 40 12 46 18 L58 30 C72 40 96 42 122 42 C142 42 156 46 162 54 L164 58 L12 58 Z" fill={`url(#${id}u)`} />
      {/* collar and heel tab */}
      <path d="M22 18 C30 12 40 12 46 18 C40 16 30 16 22 22 Z" fill="#000" opacity=".5" />
      <path d="M12 30 C10 40 10 50 12 56 L20 56 C18 48 18 38 20 30 Z" fill={accent} opacity=".9" />
      {/* stripes */}
      {[0, 1, 2].map(i => <path key={i} d={`M${72 + i * 11} 56 L${84 + i * 11} 40`} stroke={accent} strokeWidth="4.5" strokeLinecap="round" />)}
      {/* laces */}
      {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${52 + i * 8} ${28 + i * 2.2} l6 -4`} stroke="#f8fafc" strokeWidth="2.2" strokeLinecap="round" />)}
      <path d="M50 30 C62 36 80 38 96 38" stroke="#000" strokeOpacity=".35" strokeWidth="1" fill="none" />
      {/* toe highlight */}
      <path d="M128 45 C146 46 156 50 160 55" stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M12 58 L164 58" stroke={accent} strokeWidth="1.2" />
    </svg>
  );
}

// Referee whistle with lanyard.
export function Whistle({ className = "", style }) {
  const id = uid();
  return (
    <svg viewBox="0 0 120 70" className={className} style={style} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f8fafc" /><stop offset=".35" stopColor="#cbd5e1" /><stop offset=".7" stopColor="#64748b" /><stop offset="1" stopColor="#cbd5e1" /></linearGradient>
      </defs>
      <path d="M8 8 C30 2 40 30 30 40" stroke="#ef4444" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M8 8 C26 4 36 28 30 40" stroke="#fff" strokeOpacity=".4" strokeWidth="1" fill="none" />
      <circle cx="31" cy="42" r="4" fill="none" stroke={`url(#${id}m)`} strokeWidth="2.4" />
      <path d="M40 30 L104 30 C108 30 110 32 110 36 L110 42 L72 42 C72 58 60 66 50 66 C36 66 28 56 28 46 C28 36 34 30 40 30 Z" fill={`url(#${id}m)`} stroke="#475569" strokeWidth=".8" />
      <circle cx="50" cy="47" r="9" fill="#334155" /><circle cx="50" cy="47" r="5" fill="#94a3b8" />
      <rect x="86" y="32" width="14" height="4" rx="1" fill="#1e293b" />
      <path d="M44 33 L104 33" stroke="#fff" strokeWidth="1.4" opacity=".8" strokeLinecap="round" />
    </svg>
  );
}

// Goal frame with a net in perspective.
export function Goal({ className = "", style }) {
  const id = uid();
  return (
    <svg viewBox="0 0 220 120" className={className} style={style} aria-hidden="true">
      <defs>
        <pattern id={`${id}n`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 L0 7 M0 0 L7 0" stroke="#e2e8f0" strokeWidth=".6" opacity=".55" /></pattern>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#cbd5e1" /><stop offset=".4" stopColor="#ffffff" /><stop offset="1" stopColor="#94a3b8" /></linearGradient>
        <linearGradient id={`${id}sh`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".05" /><stop offset="1" stopColor="#000" stopOpacity=".45" /></linearGradient>
      </defs>
      {/* back net */}
      <path d="M30 28 L190 28 L176 104 L44 104 Z" fill={`url(#${id}n)`} />
      <path d="M14 14 L30 28 L44 104 L14 110 Z M206 14 L190 28 L176 104 L206 110 Z" fill={`url(#${id}n)`} />
      <path d="M14 14 L206 14 L190 28 L30 28 Z" fill={`url(#${id}n)`} />
      <path d="M30 28 L190 28 L176 104 L44 104 Z" fill={`url(#${id}sh)`} />
      <path d="M30 28 L44 104 M190 28 L176 104 M44 104 L176 104" stroke="#cbd5e1" strokeOpacity=".6" strokeWidth="1" />
      {/* frame */}
      <rect x="10" y="10" width="200" height="6" rx="2" fill={`url(#${id}p)`} />
      <rect x="10" y="10" width="6" height="102" rx="2" fill={`url(#${id}p)`} />
      <rect x="204" y="10" width="6" height="102" rx="2" fill={`url(#${id}p)`} />
      <ellipse cx="110" cy="114" rx="104" ry="4" fill="#000" opacity=".35" />
      <path d="M0 112 L220 112" stroke="#fff" strokeOpacity=".7" strokeWidth="1.4" />
    </svg>
  );
}

// Corner flag waving on its pole.
export function CornerFlag({ className = "", style, color = "#19f5a6" }) {
  const id = uid();
  return (
    <svg viewBox="0 0 60 110" className={className} style={style} aria-hidden="true">
      <defs><linearGradient id={`${id}f`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={color} /><stop offset=".5" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor={color} /></linearGradient></defs>
      <path d="M16 6 C30 2 36 14 54 10 L52 34 C36 38 28 26 16 30 Z" fill={color} />
      <path d="M16 6 C30 2 36 14 54 10 L52 34 C36 38 28 26 16 30 Z" fill={`url(#${id}f)`} opacity=".35" />
      <path d="M16 18 C28 15 36 26 53 22" stroke="#0b1220" strokeOpacity=".35" strokeWidth="1" fill="none" />
      <rect x="13" y="4" width="3.5" height="96" rx="1.5" fill="#f1f5f9" />
      {[0, 1, 2, 3, 4].map(i => <rect key={i} x="13" y={22 + i * 16} width="3.5" height="7" fill="#ef4444" />)}
      <ellipse cx="15" cy="102" rx="12" ry="2.5" fill="#000" opacity=".35" />
      <path d="M2 102 A 30 30 0 0 0 28 104" stroke="#fff" strokeOpacity=".6" strokeWidth="1.2" fill="none" />
    </svg>
  );
}

// Knitted supporter scarf with fringe.
export function Scarf({ className = "", style, c1 = "#0e3a8a", c2 = "#f5c518", text = "Z1-FUT", ...rest }) {
  const id = uid();
  return (
    <svg viewBox="0 0 360 60" className={className} style={style} aria-hidden="true" {...rest}>
      <defs>
        <pattern id={`${id}k`} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0 L2.5 3 L5 0" stroke="#000" strokeOpacity=".22" strokeWidth=".8" fill="none" /></pattern>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".15" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
      </defs>
      {[0, 1].map(side => Array.from({ length: 9 }, (_, i) => {
        const x = side ? 338 + 0 : 4, y = 12 + i * 4.4;
        return <path key={`${side}-${i}`} d={side ? `M${x} ${y} l14 ${i % 2 ? 2 : -1}` : `M${x + 18} ${y} l-14 ${i % 2 ? 2 : -1}`} stroke={i % 2 ? c1 : c2} strokeWidth="2.6" strokeLinecap="round" />;
      }))}
      <rect x="22" y="8" width="316" height="44" rx="3" fill={c1} />
      {[0, 1].map(s => <rect key={s} x={s ? 296 : 22} y="8" width="42" height="44" fill={c2} />)}
      {[0, 1].map(s => <rect key={"b" + s} x={s ? 286 : 64} y="8" width="10" height="44" fill={c2} />)}
      <rect x="22" y="8" width="316" height="44" fill={`url(#${id}k)`} />
      <text x="180" y="38.5" textAnchor="middle" fontFamily="Barlow Condensed, Impact, sans-serif" fontWeight="800" fontSize="24" letterSpacing="5" fill={c2}>{text}</text>
      <rect x="22" y="8" width="316" height="44" fill={`url(#${id}s)`} />
    </svg>
  );
}

// Faint pitch markings for backgrounds.
export function PitchLines({ className = "", style }) {
  return (
    <svg viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice" className={className} style={style} aria-hidden="true">
      <g fill="none" stroke="#fff" strokeWidth="2">
        <rect x="40" y="40" width="1120" height="680" />
        <line x1="600" y1="40" x2="600" y2="720" />
        <circle cx="600" cy="380" r="92" /><circle cx="600" cy="380" r="4" fill="#fff" />
        <rect x="40" y="200" width="170" height="360" /><rect x="40" y="290" width="62" height="180" />
        <rect x="990" y="200" width="170" height="360" /><rect x="1098" y="290" width="62" height="180" />
        <path d="M210 315 A 92 92 0 0 1 210 445" /><path d="M990 315 A 92 92 0 0 0 990 445" />
        <circle cx="150" cy="380" r="4" fill="#fff" /><circle cx="1050" cy="380" r="4" fill="#fff" />
        <path d="M40 58 A 18 18 0 0 0 58 40 M1142 40 A 18 18 0 0 0 1160 58 M40 702 A 18 18 0 0 1 58 720 M1142 720 A 18 18 0 0 1 1160 702" />
      </g>
    </svg>
  );
}
