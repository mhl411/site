import { useId } from "react";
import { Ball, Trophy, Boot, Scarf } from "./FootballArt.jsx";

// Full banner illustrations: one picture per banner instead of loose props.
// Every scene shares the same stage (a night stadium from pitch level, key floodlight upper left)
// so the props stand on one ground plane, catch the same light and cast shadows the same way.
// Static SVG: nothing animates, so they cost nothing after the first paint.
const W = 900, H = 360, HZ = 168; // viewBox and horizon line
const VX = 450; // vanishing point x

const useSid = () => useId().replace(/[^a-zA-Z0-9]/g, "");

// Night stadium: sky, floodlight towers, two tiers of crowd, LED boards, a mown pitch in perspective.
function Stadium({ id, tint = "25 245 166", lineOpacity = 0.16, goal = true }) {
  const stripes = Array.from({ length: 22 }, (_, i) => i - 11);
  return (
    <g>
      <defs>
        <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#03060d" /><stop offset=".7" stopColor="#0a1322" /><stop offset="1" stopColor="#101c30" /></linearGradient>
        <radialGradient id={`${id}fl`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(150 26) scale(330 230)"><stop offset="0" stopColor="#fff8e1" stopOpacity=".55" /><stop offset=".25" stopColor="#ffe9a8" stopOpacity=".16" /><stop offset="1" stopColor="#ffe9a8" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}fr`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(790 34) scale(240 180)"><stop offset="0" stopColor="#e8f4ff" stopOpacity=".38" /><stop offset=".3" stopColor="#cfe6ff" stopOpacity=".1" /><stop offset="1" stopColor="#cfe6ff" stopOpacity="0" /></radialGradient>
        <pattern id={`${id}crowd`} width="9" height="7" patternUnits="userSpaceOnUse">
          <circle cx="1.6" cy="2" r="1.3" fill="#cbd5e1" opacity=".22" /><circle cx="5.2" cy="1.6" r="1.2" fill={`rgb(${tint})`} opacity=".22" />
          <circle cx="7.6" cy="5" r="1.3" fill="#f8fafc" opacity=".14" /><circle cx="3.4" cy="5.4" r="1.2" fill="#fbbf24" opacity=".14" />
        </pattern>
        <linearGradient id={`${id}stand`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d1526" /><stop offset="1" stopColor="#060a13" /></linearGradient>
        <linearGradient id={`${id}led`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={`rgb(${tint})`} stopOpacity=".2" /><stop offset=".5" stopColor={`rgb(${tint})`} stopOpacity=".85" /><stop offset="1" stopColor={`rgb(${tint})`} stopOpacity=".25" /></linearGradient>
        <linearGradient id={`${id}grass`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#123d27" /><stop offset=".45" stopColor="#17512f" /><stop offset="1" stopColor="#0c2f1c" /></linearGradient>
        <linearGradient id={`${id}beam`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6d6" stopOpacity=".2" /><stop offset="1" stopColor="#fff6d6" stopOpacity="0" /></linearGradient>
        <linearGradient id={`${id}haze`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dbeafe" stopOpacity="0" /><stop offset=".5" stopColor="#dbeafe" stopOpacity=".09" /><stop offset="1" stopColor="#dbeafe" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}pool`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(520 300) scale(420 90)"><stop offset="0" stopColor="#d9f99d" stopOpacity=".18" /><stop offset="1" stopColor="#d9f99d" stopOpacity="0" /></radialGradient>
        <pattern id={`${id}net`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0 L0 4 M0 0 L4 0" stroke="#e2e8f0" strokeWidth=".4" opacity=".5" /></pattern>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}sky)`} />
      {/* roof and stands */}
      <path d={`M0 52 L${W} 40 L${W} 58 L0 70 Z`} fill="#05080f" />
      <path d={`M0 70 L${W} 58`} stroke="#94a3b8" strokeOpacity=".25" strokeWidth="1" />
      <path d={`M0 70 L${W} 58 L${W} 112 L0 120 Z`} fill={`url(#${id}stand)`} />
      <path d={`M0 70 L${W} 58 L${W} 112 L0 120 Z`} fill={`url(#${id}crowd)`} />
      <path d={`M0 120 L${W} 112 L${W} 118 L0 126 Z`} fill="#0a1120" />
      <path d={`M0 126 L${W} 118 L${W} 154 L0 160 Z`} fill={`url(#${id}stand)`} />
      <path d={`M0 126 L${W} 118 L${W} 154 L0 160 Z`} fill={`url(#${id}crowd)`} opacity=".8" />
      {/* camera flashes in the crowd */}
      {[[96, 92], [212, 140], [338, 84], [472, 132], [566, 96], [688, 142], [774, 80], [842, 128]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1.4 : 2.1} fill="#fff" opacity={i % 2 ? 0.55 : 0.85} />)}
      {/* LED boards */}
      <path d={`M0 160 L${W} 154 L${W} ${HZ} L0 ${HZ + 4} Z`} fill="#070b14" />
      <path d={`M0 162 L${W} 156 L${W} 164 L0 170 Z`} fill={`url(#${id}led)`} opacity=".75" />
      {/* floodlight towers */}
      {[[150, 26, 1], [790, 34, 0.8]].map(([x, y, k], i) => (
        <g key={i}>
          <path d={`M${x - 2} ${y + 14} L${x + 2} ${y + 14} L${x + 4} 120 L${x - 4} 120 Z`} fill="#0b111d" />
          <rect x={x - 26 * k} y={y - 8 * k} width={52 * k} height={22 * k} rx="2" fill="#111827" stroke="#334155" strokeWidth=".8" />
          {Array.from({ length: 10 }, (_, j) => <circle key={j} cx={x - 21 * k + (j % 5) * 10.5 * k} cy={y - 2 * k + Math.floor(j / 5) * 9 * k} r={3.3 * k} fill="#fffbea" />)}
        </g>
      ))}
      <rect width={W} height={H} fill={`url(#${id}fl)`} />
      <rect width={W} height={H} fill={`url(#${id}fr)`} />
      {/* pitch */}
      <path d={`M0 ${HZ + 4} L${W} ${HZ - 2} L${W} ${H} L0 ${H} Z`} fill={`url(#${id}grass)`} />
      {stripes.map(i => i % 2 === 0 ? null : (
        <path key={i} d={`M${VX + i * 46} ${HZ + 1} L${VX + (i + 1) * 46} ${HZ + 1} L${VX + (i + 1) * 210} ${H} L${VX + i * 210} ${H} Z`} fill="#ffffff" opacity=".035" />
      ))}
      <rect y={HZ} width={W} height={H - HZ} fill={`url(#${id}pool)`} />
      {/* markings */}
      <g stroke="#f8fafc" strokeOpacity={lineOpacity} fill="none" strokeWidth="1.6">
        <path d={`M0 ${HZ + 12} L${W} ${HZ + 6}`} />
        <path d={`M${VX - 20} ${HZ + 9} L${VX - 120} ${H}`} />
        <ellipse cx={VX - 70} cy={HZ + 70} rx="150" ry="30" />
      </g>
      {/* far goal */}
      {goal && (
        <g transform={`translate(${VX + 120} ${HZ - 20})`}>
          <path d="M4 4 L70 4 L64 26 L10 26 Z" fill={`url(#${id}net)`} />
          <rect x="0" y="0" width="74" height="2.6" rx="1" fill="#f1f5f9" />
          <rect x="0" y="0" width="2.6" height="30" fill="#f1f5f9" /><rect x="71.4" y="0" width="2.6" height="30" fill="#f1f5f9" />
          <ellipse cx="37" cy="31" rx="40" ry="2" fill="#000" opacity=".4" />
        </g>
      )}
      {/* light beams and haze */}
      <path d={`M150 30 L260 ${H} L-120 ${H} Z`} fill={`url(#${id}beam)`} />
      <path d={`M790 38 L960 ${H} L620 ${H} Z`} fill={`url(#${id}beam)`} opacity=".6" />
      <rect y={HZ - 40} width={W} height="90" fill={`url(#${id}haze)`} />
    </g>
  );
}

// Soft contact shadow, stretched away from the key light (upper left).
const Shadow = ({ cx, cy, rx, ry, o = 0.55 }) => <ellipse cx={cx + rx * 0.18} cy={cy} rx={rx} ry={ry} fill="#000" opacity={o} filter="url(#scene-blur)" />;
const Blur = () => <defs><filter id="scene-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" /></filter></defs>;

// One demo coin, laid flat (stack piece) or standing.
function CoinFlat({ x, y, r = 22, id }) {
  return (
    <g>
      <ellipse cx={x} cy={y + 4} rx={r} ry={r * 0.32} fill="#7a4a06" />
      <rect x={x - r} y={y} width={r * 2} height="4" fill={`url(#${id}edge)`} />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.32} fill={`url(#${id}face)`} stroke="#8a5a0a" strokeWidth=".6" />
      <ellipse cx={x} cy={y} rx={r * 0.72} ry={r * 0.22} fill="none" stroke="#a66d0a" strokeWidth=".7" opacity=".8" />
    </g>
  );
}
function CoinStand({ x, y, r = 24, id, tilt = 0 }) {
  return (
    <g transform={`rotate(${tilt} ${x} ${y})`}>
      <ellipse cx={x + 3} cy={y} rx={r * 0.3} ry={r} fill="#7a4a06" />
      <ellipse cx={x} cy={y} rx={r * 0.92} ry={r} fill={`url(#${id}faceV)`} stroke="#8a5a0a" strokeWidth=".7" />
      <ellipse cx={x} cy={y} rx={r * 0.66} ry={r * 0.72} fill="none" stroke="#a66d0a" strokeWidth="1" opacity=".8" />
      <text x={x} y={y + r * 0.26} textAnchor="middle" fontFamily="Barlow Condensed, Impact, sans-serif" fontWeight="900" fontSize={r * 0.78} fill="#7a4a06" opacity=".85">Z1</text>
      <path d={`M${x - r * 0.55} ${y - r * 0.6} A ${r * 0.9} ${r} 0 0 1 ${x + r * 0.2} ${y - r * 0.95}`} stroke="#fff8dc" strokeWidth="2" fill="none" opacity=".8" strokeLinecap="round" />
    </g>
  );
}
function CoinDefs({ id }) {
  return (
    <defs>
      <linearGradient id={`${id}face`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3c4" /><stop offset=".45" stopColor="#f5c542" /><stop offset="1" stopColor="#b7790c" /></linearGradient>
      <linearGradient id={`${id}faceV`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff6d0" /><stop offset=".35" stopColor="#f7cc4f" /><stop offset=".8" stopColor="#c98a12" /><stop offset="1" stopColor="#8a5a0a" /></linearGradient>
      <linearGradient id={`${id}edge`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c98a12" /><stop offset=".3" stopColor="#ffe08a" /><stop offset="1" stopColor="#7a4a06" /></linearGradient>
    </defs>
  );
}

// Coin Shop: night pitch, a boot and a ball on the grass beside stacks of Z1 coins.
export function CoinShopScene({ className = "" }) {
  const id = useSid();
  const stacks = [[560, 300, 9], [612, 312, 13], [664, 298, 7], [520, 318, 4]];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <Blur /><CoinDefs id={id} />
      <Stadium id={id} tint="251 191 36" />
      {/* warm glow from the coins onto the grass */}
      <ellipse cx="610" cy="320" rx="190" ry="40" fill="#fbbf24" opacity=".12" filter="url(#scene-blur)" />
      {/* boot lying on the grass, toe toward the coins */}
      <Shadow cx={420} cy={318} rx={110} ry={10} />
      <Boot x="300" y="240" width="220" height="108" upper="#141a24" accent="#f59e0b" />
      {/* coin stacks */}
      {stacks.map(([x, y, n]) => <Shadow key={`s${x}`} cx={x} cy={y + 6} rx={30} ry={7} o={0.6} />)}
      {stacks.map(([x, y, n]) => <g key={x}>{Array.from({ length: n }, (_, k) => <CoinFlat key={k} id={id} x={x + ((k * 7) % 3) - 1} y={y - k * 5} r={24} />)}</g>)}
      {/* loose coins on the grass and one standing */}
      {[[470, 342, 15], [702, 336, 17], [744, 350, 14], [588, 344, 16]].map(([x, y, r], i) => <g key={i}><Shadow cx={x} cy={y + 3} rx={r} ry={4} o={0.5} /><CoinFlat id={id} x={x} y={y} r={r} /></g>)}
      <Shadow cx={724} cy={312} rx={24} ry={6} />
      <CoinStand id={id} x={718} y={286} r={26} tilt={-8} />
      {/* the ball */}
      <Shadow cx={812} cy={334} rx={50} ry={9} o={0.65} />
      <Ball x="752" y="222" width="116" height="116" />
      {/* rim light from the floodlight and a foreground vignette that ties it together */}
      <rect width={W} height={H} fill="url(#scene-vig)" />
      <defs><radialGradient id="scene-vig" cx="62%" cy="58%" r="70%"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient></defs>
    </svg>
  );
}

// Club: a trophy room. Spotlit plinth with the trophy, the club scarf draped over it, ball and boot at its foot.
export function TrophyRoomScene({ className = "" }) {
  const id = useSid();
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden="true">
      <Blur />
      <defs>
        <linearGradient id={`${id}wall`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#070b16" /><stop offset="1" stopColor="#0e1528" /></linearGradient>
        <linearGradient id={`${id}slat`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1c2640" /><stop offset=".5" stopColor="#141c31" /><stop offset="1" stopColor="#0b1222" /></linearGradient>
        <linearGradient id={`${id}floor`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141b2e" /><stop offset="1" stopColor="#05080f" /></linearGradient>
        <linearGradient id={`${id}cone`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff4d1" stopOpacity=".32" /><stop offset="1" stopColor="#fff4d1" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}spot`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(640 300) scale(200 46)"><stop offset="0" stopColor="#ffe8a3" stopOpacity=".4" /><stop offset="1" stopColor="#ffe8a3" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}marble`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1f2937" /><stop offset=".35" stopColor="#475569" /><stop offset=".6" stopColor="#334155" /><stop offset="1" stopColor="#0f172a" /></linearGradient>
        <linearGradient id={`${id}top`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#334155" /><stop offset=".4" stopColor="#94a3b8" /><stop offset="1" stopColor="#1e293b" /></linearGradient>
        <linearGradient id={`${id}led`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" stopOpacity="0" /><stop offset=".5" stopColor="#22d3ee" stopOpacity=".7" /><stop offset="1" stopColor="#6366f1" stopOpacity="0" /></linearGradient>
        <radialGradient id={`${id}vig`} cx="66%" cy="55%" r="70%"><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".6" /></radialGradient>
      </defs>
      {/* back wall with lit wooden slats */}
      <rect width={W} height={H} fill={`url(#${id}wall)`} />
      {Array.from({ length: 30 }, (_, i) => <rect key={i} x={i * 30} y="0" width="24" height="262" fill={`url(#${id}slat)`} opacity=".85" />)}
      <rect y="40" width={W} height="2" fill={`url(#${id}led)`} />
      {/* display niches with silhouettes of past trophies */}
      {[[330, 150], [470, 140], [810, 150]].map(([x, y], i) => (
        <g key={i} opacity=".55">
          <rect x={x - 42} y={y - 90} width="84" height="110" rx="4" fill="#060a14" stroke="#22d3ee" strokeOpacity=".25" />
          <rect x={x - 42} y={y - 90} width="84" height="4" fill="#22d3ee" opacity=".35" />
          <path d={`M${x - 14} ${y - 60} L${x + 14} ${y - 60} C${x + 14} ${y - 40} ${x + 8} ${y - 30} ${x} ${y - 28} C${x - 8} ${y - 30} ${x - 14} ${y - 40} ${x - 14} ${y - 60} Z M${x - 3} ${y - 28} L${x + 3} ${y - 28} L${x + 4} ${y - 14} L${x + 10} ${y - 10} L${x - 10} ${y - 10} L${x - 4} ${y - 14} Z`} fill="#9aa4b8" opacity=".5" />
          <rect x={x - 16} y={y - 10} width="32" height="10" fill="#1e293b" />
        </g>
      ))}
      {/* framed shirt */}
      <g transform="translate(150 70)">
        <rect width="120" height="140" rx="3" fill="#0a0f1c" stroke="#a3832f" strokeWidth="3" />
        <path d="M30 28 L48 18 C54 26 66 26 72 18 L90 28 L102 52 L88 58 L86 118 L34 118 L32 58 L18 52 Z" fill="#0e3a8a" />
        <path d="M54 30 L66 30 L66 118 L54 118 Z" fill="#f5c518" opacity=".9" />
        <text x="60" y="86" textAnchor="middle" fontFamily="Barlow Condensed, Impact, sans-serif" fontWeight="900" fontSize="26" fill="#fff">10</text>
        <rect width="120" height="140" rx="3" fill="url(#scene-glass)" />
        <defs><linearGradient id="scene-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".12" /><stop offset=".4" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      </g>
      {/* floor */}
      <path d={`M0 262 L${W} 262 L${W} ${H} L0 ${H} Z`} fill={`url(#${id}floor)`} />
      <path d={`M0 262 L${W} 262`} stroke="#22d3ee" strokeOpacity=".3" />
      <rect width={W} height={H} fill={`url(#${id}spot)`} />
      {/* spotlight cone */}
      <path d="M612 0 L668 0 L770 300 L510 300 Z" fill={`url(#${id}cone)`} />
      <ellipse cx="640" cy="2" rx="34" ry="5" fill="#fff8e1" opacity=".9" />
      {/* plinth */}
      <Shadow cx={640} cy={318} rx={110} ry={12} o={0.7} />
      <path d="M560 210 L720 210 L716 316 L564 316 Z" fill={`url(#${id}marble)`} />
      <path d="M552 198 L728 198 L728 212 L552 212 Z" fill={`url(#${id}top)`} />
      <path d="M552 198 L728 198" stroke="#e2e8f0" strokeOpacity=".7" />
      <rect x="600" y="240" width="80" height="18" rx="2" fill="#a3832f" opacity=".85" />
      <text x="640" y="253" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="9" letterSpacing="2" fill="#1a1205">CHAMPIONS</text>
      {/* scarf draped over the plinth's front edge */}
      <g transform="translate(560 192) rotate(6)">
        <Scarf x="0" y="0" width="200" height="34" />
      </g>
      <path d="M708 212 C716 240 712 268 704 296 L686 296 C694 268 696 240 690 214 Z" fill="#0e3a8a" />
      <path d="M690 250 L710 252 L708 264 L688 262 Z" fill="#f5c518" />
      {Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${688 + i * 4} 296 l-1 12`} stroke={i % 2 ? "#f5c518" : "#0e3a8a"} strokeWidth="2.4" strokeLinecap="round" />)}
      {/* trophy */}
      <Trophy x="570" y="54" width="140" height="182" />
      {/* ball and boot at the foot of the plinth */}
      <Shadow cx={792} cy={340} rx={42} ry={8} />
      <Ball x="742" y="250" width="96" height="96" />
      <Shadow cx={470} cy={330} rx={90} ry={8} />
      <Boot x="370" y="268" width="180" height="88" upper="#141a24" accent="#22d3ee" />
      <rect width={W} height={H} fill={`url(#${id}vig)`} />
    </svg>
  );
}

// Store hero stage: the pack floats over a floodlit pitch; trophy and ball stand on the same grass.
export function PackStageScene({ className = "", tint = "#22d3ee" }) {
  const id = useSid();
  const rgb = hexRgb(tint);
  return (
    <svg viewBox="0 0 600 480" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <Blur />
      <defs>
        <radialGradient id={`${id}glow`} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(300 400) scale(260 60)"><stop offset="0" stopColor={tint} stopOpacity=".55" /><stop offset="1" stopColor={tint} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}plinth`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#0b1220" /><stop offset=".45" stopColor="#253248" /><stop offset="1" stopColor="#070b14" /></linearGradient>
        <radialGradient id={`${id}vig`} cx="50%" cy="55%" r="70%"><stop offset=".45" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".7" /></radialGradient>
      </defs>
      <g transform="translate(-150 60)"><Stadium id={id} tint={rgb} goal lineOpacity={0.12} /></g>
      <rect width="600" height="480" fill={`url(#${id}glow)`} opacity=".6" />
      {/* trophy and ball on the grass */}
      <Shadow cx={96} cy={438} rx={46} ry={8} o={0.65} />
      <Trophy x="52" y="318" width="90" height="118" />
      <Shadow cx={506} cy={440} rx={34} ry={7} o={0.65} />
      <Ball x="468" y="370" width="72" height="72" />
      <rect width="600" height="480" fill={`url(#${id}vig)`} />
    </svg>
  );
}

function hexRgb(hex) {
  const h = (hex || "#22d3ee").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

// Round lit plinth drawn under the floating pack (HTML, so it follows the pack's position).
export function Plinth({ className = "", tint = "#22d3ee" }) {
  const id = useSid();
  return (
    <svg viewBox="0 0 260 70" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#070b14" /><stop offset=".42" stopColor="#2a3850" /><stop offset="1" stopColor="#05080f" /></linearGradient>
        <radialGradient id={`${id}g`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor={tint} stopOpacity=".55" /><stop offset="1" stopColor={tint} stopOpacity="0" /></radialGradient>
        <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      <ellipse cx="136" cy="56" rx="122" ry="11" fill="#000" opacity=".7" filter={`url(#${id}b)`} />
      <path d="M18 24 L242 24 L242 40 A112 20 0 0 1 18 40 Z" fill={`url(#${id}p)`} />
      <ellipse cx="130" cy="24" rx="112" ry="20" fill="#0f1828" stroke={tint} strokeOpacity=".85" strokeWidth="1.4" />
      <ellipse cx="130" cy="24" rx="78" ry="12" fill={`url(#${id}g)`} />
    </svg>
  );
}
