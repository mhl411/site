import { useId } from "react";
import { nationOf, clubOf, REAL_FLAGS } from "../players.js";

// Flag drawn from a small spec (see NATIONS). 3:2 ratio.
export function Flag({ id, label, className = "", style }) {
  const cid = useId();
  // real-player nation (from the API): use its real flag when we have one, else a neutral
  // plate with a three-letter code
  const realFlag = !nationOf(id) && id?.startsWith?.("n:") ? REAL_FLAGS[id.slice(2)] : null;
  if (!nationOf(id) && !realFlag && (label || id?.startsWith?.("n:"))) {
    const code = (label || id.slice(2)).replace(/[^a-z]/gi, "").slice(0, 3).toUpperCase();
    return (
      <svg viewBox="0 0 60 40" className={className} style={style}>
        <rect x=".5" y=".5" width="59" height="39" rx="3" fill="#0f172a" stroke="rgba(255,255,255,.45)" />
        <text x="30" y="27" textAnchor="middle" fontFamily="Barlow Condensed, Impact, sans-serif" fontWeight="800" fontSize="20" fill="#f8fafc" letterSpacing="1.5">{code}</text>
      </svg>
    );
  }
  const f = nationOf(id)?.f || realFlag || { h: ["#666", "#999"] };
  let body;
  if (f.v) body = f.v.map((c, i) => <rect key={i} x={(i * 60) / f.v.length} y="0" width={60 / f.v.length + .5} height="40" fill={c} />);
  else if (f.h) {
    const w = f.w || f.h.map(() => 1), tot = w.reduce((a, b) => a + b, 0); let y = 0;
    body = f.h.map((c, i) => { const hh = (40 * w[i]) / tot, r = <rect key={i} x="0" y={y} width="60" height={hh + .5} fill={c} />; y += hh; return r; });
    if (f.sun) body.push(<circle key="s" cx="30" cy="20" r="4.2" fill={f.sun} />);
  } else if (f.cross) body = [<rect key="b" width="60" height="40" fill={f.cross[0]} />, <rect key="v" x="17" width="8" height="40" fill={f.cross[1]} />, <rect key="h" y="16" width="60" height="8" fill={f.cross[1]} />,
    f.cross[2] && <rect key="v2" x="19" width="4" height="40" fill={f.cross[2]} />, f.cross[2] && <rect key="h2" y="18" width="60" height="4" fill={f.cross[2]} />];
  else if (f.gcross) body = [<rect key="b" width="60" height="40" fill={f.gcross[0]} />, <rect key="v" x="26" width="8" height="40" fill={f.gcross[1]} />, <rect key="h" y="16" width="60" height="8" fill={f.gcross[1]} />];
  else if (f.disc) body = [<rect key="b" width="60" height="40" fill={f.disc[0]} />, <circle key="d" cx="30" cy="20" r="11" fill={f.disc[1]} />];
  else if (f.brazil) body = [<rect key="b" width="60" height="40" fill="#009c3b" />, <polygon key="d" points="30,5 55,20 30,35 5,20" fill="#ffdf00" />, <circle key="c" cx="30" cy="20" r="8.5" fill="#002776" />,
    <path key="a" d="M21.8 18.4 Q30 15.5 38.4 21.4" stroke="#fff" strokeWidth="1.4" fill="none" />];
  return (
    <svg viewBox="0 0 60 40" className={className} style={style}>
      <defs>
        <clipPath id={cid}><rect width="60" height="40" rx="3" /></clipPath>
        <linearGradient id={cid + "g"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".25" /></linearGradient>
      </defs>
      <g clipPath={`url(#${cid})`}>{body}<rect width="60" height="40" fill={`url(#${cid}g)`} /></g>
      <rect x=".5" y=".5" width="59" height="39" rx="3" fill="none" stroke="rgba(255,255,255,.35)" />
    </svg>
  );
}

// Invented club crest: shield, round or diamond, club colours and a monogram.
export function Crest({ id, src, className = "", style }) {
  // real club badge from the API
  if (src) return <img src={src} alt="" loading="lazy" decoding="async" className={`${className} object-contain`} style={style} />;
  const c = clubOf(id) || { c1: "#333", c2: "#fff", mono: "?", shape: "round" };
  const gid = useId();
  const outer = { shield: "M50 4 L92 16 L88 62 Q82 90 50 108 Q18 90 12 62 L8 16 Z", round: null, diamond: "M50 2 L96 54 L50 108 L4 54 Z" }[c.shape];
  const inner = { shield: "M50 13 L83 22 L80 61 Q75 83 50 98 Q25 83 20 61 L17 22 Z", diamond: "M50 13 L86 54 L50 97 L14 54 Z" }[c.shape];
  return (
    <svg viewBox="0 0 100 110" className={className} style={style}>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      {c.shape === "round" ? (<>
        <circle cx="50" cy="55" r="48" fill={c.c2} /><circle cx="50" cy="55" r="41" fill={c.c1} />
        <circle cx="50" cy="55" r="33" fill="none" stroke={c.c2} strokeWidth="2" strokeDasharray="3 3" />
        <circle cx="50" cy="55" r="48" fill={`url(#${gid})`} />
      </>) : (<>
        <path d={outer} fill={c.c2} /><path d={inner} fill={c.c1} />
        <path d={inner} fill="none" stroke={c.c2} strokeWidth="2" transform="translate(50 55) scale(.82) translate(-50 -55)" opacity=".7" />
        <path d={outer} fill={`url(#${gid})`} />
      </>)}
      <text x="50" y="67" textAnchor="middle" fontFamily="Barlow Condensed, Impact, sans-serif" fontWeight="800" fontSize="34" fill={c.c2} letterSpacing="1">{c.mono}</text>
    </svg>
  );
}

// Player silhouette in the club's kit, rim lit in the rarity colour.
export function Silhouette({ club, rim = "#fff", className = "", style }) {
  const c = clubOf(club) || { c1: "#334", c2: "#fff" };
  const id = useId();
  return (
    <svg viewBox="0 0 200 220" className={className} style={style}>
      <defs>
        <linearGradient id={id + "s"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b2420" /><stop offset="1" stopColor="#120e0c" /></linearGradient>
        <linearGradient id={id + "k"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={c.c1} /><stop offset="1" stopColor="#05060a" /></linearGradient>
        <filter id={id + "r"} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      {/* rim light */}
      <g filter={`url(#${id}r)`} opacity=".95">
        <path d="M100 20 C123 20 135 38 133 62 C132 80 124 96 112 104 L112 120 C140 126 176 136 190 158 L196 220 L4 220 L10 158 C24 136 60 126 88 120 L88 104 C76 96 68 80 67 62 C65 38 77 20 100 20 Z" fill={rim} />
      </g>
      {/* neck & head */}
      <path d="M88 98 L112 98 L114 132 L86 132 Z" fill={`url(#${id}s)`} />
      <path d="M100 22 C121 22 132 38 131 61 C130 82 117 102 100 104 C83 102 70 82 69 61 C68 38 79 22 100 22 Z" fill={`url(#${id}s)`} />
      <path d="M70 52 C70 30 82 19 101 19 C121 19 132 31 131 52 C125 40 114 34 100 35 C86 35 76 41 70 52 Z" fill="#0b0807" />
      {/* shirt */}
      <path d="M86 122 C60 128 26 136 14 160 L8 220 L192 220 L186 160 C174 136 140 128 114 122 C110 132 90 132 86 122 Z" fill={`url(#${id}k)`} />
      <path d="M86 122 C90 136 110 136 114 122 L118 124 C112 142 88 142 82 124 Z" fill={c.c2} />
      <path d="M40 140 L52 220 M160 140 L148 220" stroke={c.c2} strokeWidth="6" opacity=".55" />
      <path d="M14 160 C26 136 60 128 86 122" stroke="rgba(255,255,255,.18)" strokeWidth="2" fill="none" />
    </svg>
  );
}
