import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useAnimationControls } from "framer-motion";
import { Goal, Ball, CornerFlag } from "./FootballArt.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { ARCADE_ECONOMY_CONFIG, penaltyZone, resolveGameRound } from "../arcadeEconomy.js";

// Penalty shoot-out mini game. Aim inside the goal and click or tap to shoot.
// Geometry in % of the play area (560 x 430 design).
const G = { l: 7.3, r: 92.7, t: 9.5, b: 66 };          // goal mouth
const BALL = { x: 50, y: 88, w: 8.5 };                // ball at the spot
const REWARD = 250;

function Keeper({ className = "" }) {
  return (
    <svg viewBox="0 0 120 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="gkShirt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c2410c" /><stop offset=".45" stopColor="#fb923c" /><stop offset="1" stopColor="#9a3412" /></linearGradient>
        <linearGradient id="gkSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e0ac84" /><stop offset="1" stopColor="#a86b43" /></linearGradient>
        <linearGradient id="gkGlove" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f8fafc" /><stop offset="1" stopColor="#94a3b8" /></linearGradient>
      </defs>
      {/* legs */}
      <path d="M46 98 L40 134 L50 136 L58 100 Z M74 98 L80 134 L70 136 L62 100 Z" fill="url(#gkSkin)" />
      <path d="M39 120 L41 136 L52 137 L51 121 Z M81 120 L79 136 L68 137 L69 121 Z" fill="#111827" />
      <path d="M36 135 L54 135 L55 141 L34 141 Z M84 135 L66 135 L65 141 L86 141 Z" fill="#f97316" />
      <path d="M44 84 L76 84 L80 104 L62 106 L60 98 L58 106 L40 104 Z" fill="#111827" />
      {/* arms up and out */}
      <path d="M40 56 L14 30 L8 36 L34 64 Z" fill="url(#gkShirt)" /><path d="M80 56 L106 30 L112 36 L86 64 Z" fill="url(#gkShirt)" />
      <g><rect x="2" y="16" width="16" height="20" rx="6" fill="url(#gkGlove)" transform="rotate(-40 10 26)" /><rect x="102" y="16" width="16" height="20" rx="6" fill="url(#gkGlove)" transform="rotate(40 110 26)" />
        <path d="M5 22 l6 -6 M106 16 l6 6" stroke="#f97316" strokeWidth="2.5" /></g>
      {/* torso */}
      <path d="M40 50 C50 46 70 46 80 50 L84 70 L78 88 L42 88 L36 70 Z" fill="url(#gkShirt)" />
      <path d="M40 66 L80 66" stroke="#111827" strokeWidth="4" opacity=".7" /><text x="60" y="82" textAnchor="middle" fontFamily="Barlow Condensed, sans-serif" fontWeight="800" fontSize="14" fill="#111827">1</text>
      {/* head */}
      <rect x="54" y="40" width="12" height="10" fill="url(#gkSkin)" />
      <ellipse cx="60" cy="30" rx="12" ry="14" fill="url(#gkSkin)" />
      <path d="M48 28 C47 16 54 12 61 12 C70 12 74 18 72 28 C68 22 62 20 54 22 C51 24 49 26 48 28 Z" fill="#1f130c" />
      <circle cx="55" cy="31" r="1.6" fill="#1b0f0a" /><circle cx="65" cy="31" r="1.6" fill="#1b0f0a" />
      <path d="M55 38 C58 40 62 40 65 38" stroke="#6b3a2a" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <ellipse cx="60" cy="146" rx="30" ry="3.5" fill="#000" opacity=".35" />
    </svg>
  );
}

// Keeper box (see the markup): 17% of the width, centred, top at 40.5% of the height, svg 120 x 150.
// It rotates around its bottom centre. keeperPose returns the move + rotation that puts the nearer
// glove (svg 10,26 or 110,26) on the point (x, y), in px of the play area.
function keeperPose(W, H, x, y) {
  const s = (W * .17) / 120, px = W / 2, py = H * .405 + 150 * s;
  const tX = x - px, tY = y - py;
  const g = [((tX >= 0 ? 110 : 10) - 60) * s, (26 - 150) * s];
  let th = Math.atan2(tY, tX) - Math.atan2(g[1], g[0]);
  while (th > Math.PI) th -= 2 * Math.PI; while (th < -Math.PI) th += 2 * Math.PI;
  th = Math.max(-1.75, Math.min(1.75, th));
  const c = Math.cos(th), n = Math.sin(th), rx = g[0] * c - g[1] * n, ry = g[0] * n + g[1] * c;
  return { x: tX - rx, y: tY - ry, rotate: (th * 180) / Math.PI, scale: 1 };
}

const load = () => { try { return JSON.parse(localStorage.getItem("pp_penalty")) || { goals: 0, shots: 0, best: 0 }; } catch { return { goals: 0, shots: 0, best: 0 }; } };

// arcade = { active, onShot(goal) }: a paid 5-shot series run by ArcadeHub. The keeper is sharper there
// (reads the shot about half the time) and the footer stats/rewards are off.
export default function PenaltyGame({ onReward, arcade }) {
  const area = useRef(null);
  const ball = useAnimationControls(), keeper = useAnimationControls(), net = useAnimationControls();
  const [aim, setAim] = useState(null), [drag, setDrag] = useState(null), [busy, setBusy] = useState(false), [result, setResult] = useState(null);
  const [stats, setStats] = useState(load), [streak, setStreak] = useState(0), [burst, setBurst] = useState(0);
  useEffect(() => { try { localStorage.setItem("pp_penalty", JSON.stringify(stats)); } catch {} }, [stats]);

  const pos = e => { const r = area.current.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, w: r.width, h: r.height }; };
  const inGoal = p => p.x > G.l && p.x < G.r && p.y > G.t && p.y < G.b;
  const canShoot = p => p && p.y < G.b && p.y > -5;

  const shoot = async p => {
    if (busy || !canShoot(p) || (arcade && !arcade.active)) return;
    setBusy(true); setAim(null); setDrag(null); setResult(null);
    // the ball goes exactly where the shot line ends
    const tx = p.x, ty = p.y;
    const u = (tx - G.l) / (G.r - G.l), v = (ty - G.t) / (G.b - G.t);
    let outcome;
    if (u < 0 || u > 1) outcome = "wide"; else if (v < 0) outcome = "miss";
    else if (u < .015 || u > .985 || v < .025) outcome = "post";
    // practice mode: the keeper guesses a side and height; the shot is saved if he guessed it
    let r = Math.random(), col = r < .4 ? "L" : r < .6 ? "C" : "R", row = Math.random() < .5 ? "high" : "low";
    let zone = null;
    if (arcade) {
      // arcade round: resolveGameRound draws the result first (same honest chance the Payouts panel
      // shows), the keeper then acts out whatever it drew
      zone = penaltyZone(u, v);
      if (!outcome || outcome === "post") outcome = (await resolveGameRound("penalty", 1, { zone, factor: arcade.factor })).scored ? "goal" : "saved";
    }
    if (!outcome) {
      const inCol = col === "L" ? u < .42 : col === "R" ? u > .58 : u > .3 && u < .7;
      const inRow = col === "C" ? true : row === "high" ? v < .6 : v > .4;
      const corner = (u < .13 || u > .87) && v < .28;
      outcome = inCol && inRow && !(corner && Math.random() < .55) ? "saved" : "goal";
    }
    if (arcade) sfx.kick(.7);
    const W = p.w, H = p.h, px = x => ((x - BALL.x) / 100) * W, py = y => ((y - BALL.y) / 100) * H;
    // keeper dive: on a save a glove ends exactly on the ball; on anything else the keeper
    // goes clearly away from it, so what you see always matches the result
    const bx = (tx / 100) * W, by = (ty / 100) * H;
    let aimX, aimY;
    if (outcome === "saved") { aimX = bx; aimY = by; }
    else {
      const gw = ((G.r - G.l) / 100) * W, gl = (G.l / 100) * W, gh = ((G.b - G.t) / 100) * H, gt = (G.t / 100) * H;
      const off = bx - W / 2;
      if (Math.abs(off) > W * .24 && Math.random() < .35) {             // right way, but full stretch and short
        aimX = bx - Math.sign(off) * W * .15; aimY = by + (by < gt + gh / 2 ? 1 : -1) * gh * .12;
      } else {                                                          // the wrong way
        aimX = off >= 0 ? gl + gw * .17 : gl + gw * .83; aimY = gt + gh * (Math.random() < .5 ? .3 : .75);
      }
    }
    keeper.start(keeperPose(W, H, aimX, aimY), { delay: .04, duration: .46, ease: [.2, .7, .3, 1] });
    // ball flight
    // misses keep travelling along the same line past the frame
    const k = outcome === "miss" || outcome === "wide" ? 1.25 : 1, ex = BALL.x + (tx - BALL.x) * k, ey = BALL.y + (ty - BALL.y) * k;
    await ball.start({ x: px(ex), y: py(ey), scale: .5, rotate: 540 }, { duration: .5, ease: [.25, .6, .4, 1] });
    if (outcome === "goal") { net.start({ scaleY: [1, 1.04, .98, 1], scaleX: [1, 1.02, 1], transition: { duration: .5 } }); ball.start({ y: py(ey) + H * .04, scale: .46, transition: { duration: .3 } }); }
    if (outcome === "saved") ball.start({ x: px(ex + (50 - ex) * .3 + (Math.random() - .5) * 30), y: py(BALL.y - 8), scale: .8, rotate: 1080, transition: { duration: .6, ease: "easeOut" } });
    if (outcome === "post") ball.start({ x: px(ex + (ex < 50 ? -12 : 12)), y: py(ey + 30), scale: .7, transition: { duration: .5, ease: "easeOut" } });
    const goal = outcome === "goal";
    if (arcade) { if (outcome === "post") sfx.post(); else if (goal) sfx.net(); }
    setResult(outcome); if (goal) setBurst(b => b + 1);
    const ns = goal ? streak + 1 : 0;
    setStreak(ns);
    if (!arcade) {
      setStats(s => ({ goals: s.goals + (goal ? 1 : 0), shots: s.shots + 1, best: Math.max(s.best, ns) }));
      if (goal) onReward?.(REWARD * (ns >= 5 ? 3 : ns >= 3 ? 2 : 1));
    }
    setTimeout(() => {
      if (arcade) arcade.onShot(goal, zone);
      ball.set({ x: 0, y: 0, scale: 1, rotate: 0 }); keeper.start({ x: 0, y: 0, rotate: 0, scale: 1, transition: { duration: .3 } });
      setBusy(false); setResult(null);
    }, 1700);
  };

  const label = { goal: "GOAL!", saved: "SAVED!", post: "OFF THE POST!", miss: "OVER THE BAR!", wide: "WIDE!" }[result];
  const mult = streak >= 5 ? 3 : streak >= 3 ? 2 : 1;
  return (
    <div className="fit-penalty relative mx-auto w-full max-w-[560px]">
      {!arcade && <div className="mb-3 flex items-end justify-between gap-3 px-1 text-left">
        <div>
          <div className="font-display text-2xl font-black uppercase italic leading-none text-white">Penalty <span className="text-neon-mint">Shoot-out</span></div>
          <div className="mt-1 text-[11px] text-slate-400">Drag a shot line into the goal and release, or just click a spot. The ball follows the line exactly. +{REWARD} coins per goal, x2 from 3 in a row, x3 from 5.</div>
        </div>
        <div className="flex gap-2 text-center">
          {[["Goals", `${stats.goals}/${stats.shots}`], ["Streak", streak], ["Best", stats.best]].map(([k, v]) => (
            <div key={k} className="rounded-lg border border-white/10 bg-black/40 px-2.5 py-1"><div className="text-[9px] font-semibold uppercase tracking-[.16em] text-slate-500">{k}</div><div className="font-display text-lg font-bold leading-none text-white">{v}</div></div>
          ))}
        </div>
      </div>}
      <div ref={area}
        onPointerDown={e => { if (busy) return; e.currentTarget.setPointerCapture(e.pointerId); setDrag(pos(e)); }}
        onPointerMove={e => { if (busy) return; const p = pos(e); if (drag) setDrag(p); else setAim(canShoot(p) ? p : null); }}
        onPointerUp={e => { if (busy || !drag) return; const p = pos(e); setDrag(null); canShoot(p) ? shoot(p) : setAim(null); }}
        onPointerCancel={() => setDrag(null)} onPointerLeave={() => !drag && setAim(null)}
        className={`relative aspect-[560/430] w-full select-none overflow-hidden rounded-2xl ${busy ? "cursor-default" : "cursor-crosshair"}`} style={{ touchAction: "none" }}>
        {/* turf */}
        <div className="absolute inset-x-0 bottom-0 top-[64%] bg-[repeating-linear-gradient(90deg,#14532d_0_12.5%,#166534_12.5%_25%)]" />
        <div className="absolute inset-x-0 bottom-0 top-[64%] bg-gradient-to-b from-black/50 to-transparent" />
        <svg className="absolute inset-x-0 bottom-0 top-[64%] h-[36%] w-full" viewBox="0 0 560 155" preserveAspectRatio="none">
          <path d="M60 4 L500 4 L540 150 L20 150 Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
          <path d="M160 4 L400 4 L410 40 L150 40 Z" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2" />
          <ellipse cx="280" cy="105" rx="5" ry="2.5" fill="#fff" opacity=".8" />
        </svg>
        <CornerFlag className="absolute bottom-[34%] left-[0%] w-[6%]" />
        <CornerFlag className="absolute bottom-[34%] right-[0%] w-[6%] -scale-x-100" color="#a855f7" />
        {/* goal + net */}
        <motion.div animate={net} className="absolute left-0 top-0 w-full origin-top"><Goal className="w-full" /></motion.div>
        {/* keeper */}
        <div className="absolute left-1/2 top-[40.5%] w-[17%] -translate-x-1/2">
          <motion.div animate={keeper} style={{ originY: 1 }}><Keeper className="w-full drop-shadow-[0_8px_10px_rgba(0,0,0,.5)]" /></motion.div>
        </div>
        {/* arcade: scoring zones */}
        {arcade && !busy && (() => {
          const { sideLane: sl, topBand: tb, zones } = ARCADE_ECONOMY_CONFIG.penalty, w = G.r - G.l, h = G.b - G.t;
          const X = f => G.l + w * f, Y = f => G.t + h * f;
          const tag = (x, y, z) => <div key={`${x}${y}`} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-md bg-black/55 px-1.5 py-0.5 font-display text-[clamp(11px,2.4vw,15px)] font-bold leading-none text-amber-200" style={{ left: `${x}%`, top: `${y}%` }}>x{zones[z].mult.toFixed(2)}</div>;
          return (
            <>
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <g stroke="#fcd34d" strokeOpacity=".45" strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" fill="none">
                  <line x1={X(sl)} y1={G.t} x2={X(sl)} y2={G.b} vectorEffect="non-scaling-stroke" /><line x1={X(1 - sl)} y1={G.t} x2={X(1 - sl)} y2={G.b} vectorEffect="non-scaling-stroke" />
                  <line x1={G.l} y1={Y(tb)} x2={X(sl)} y2={Y(tb)} vectorEffect="non-scaling-stroke" /><line x1={X(1 - sl)} y1={Y(tb)} x2={G.r} y2={Y(tb)} vectorEffect="non-scaling-stroke" />
                </g>
              </svg>
              {tag(X(sl / 2), Y(tb / 2), "top")}{tag(X(1 - sl / 2), Y(tb / 2), "top")}
              {tag(X(sl / 2), Y((1 + tb) / 2), "low")}{tag(X(1 - sl / 2), Y((1 + tb) / 2), "low")}
              {tag(50, Y(.2), "center")}
            </>
          );
        })()}
        {/* aim */}
        {(() => {
          const t = drag || aim; if (!t || busy) return null;
          const ok = inGoal(t), c = ok ? "#19f5a6" : canShoot(t) ? "#f59e0b" : "#f43f5e";
          return (
            <>
              <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <line x1={BALL.x} y1={BALL.y} x2={t.x} y2={t.y} stroke={c} strokeWidth="2.5" strokeDasharray="5 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" style={{ filter: `drop-shadow(0 0 4px ${c})` }} />
              </svg>
              {[.2, .4, .6, .8].map(f => (
                <div key={f} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40 bg-white/10"
                  style={{ left: `${BALL.x + (t.x - BALL.x) * f}%`, top: `${BALL.y + (t.y - BALL.y) * f}%`, width: `${BALL.w * (1 - f * .5) * .8}%`, aspectRatio: "1" }} />
              ))}
              <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${t.x}%`, top: `${t.y}%` }}>
                <div className="h-9 w-9 rounded-full border-2" style={{ borderColor: c, boxShadow: `0 0 12px ${c}` }} />
                <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: c }} />
              </div>
            </>
          );
        })()}
        {/* ball */}
        <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${BALL.x}%`, top: `${BALL.y}%`, width: `${BALL.w}%` }}>
          <motion.div animate={ball}><Ball className="w-full" /></motion.div>
        </div>
        {/* result */}
        <AnimatePresence>
          {label && (
            <motion.div key={result} className="pointer-events-none absolute inset-x-0 top-[30%] text-center" initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0, y: -20 }} transition={{ type: "spring", stiffness: 380, damping: 18 }}>
              <div className={`font-display text-[clamp(34px,8vw,64px)] font-black uppercase italic leading-none ${result === "goal" ? "text-neon-mint" : "text-white"}`}
                style={{ textShadow: result === "goal" ? "0 0 24px #19f5a6, 3px 4px 0 #000" : "3px 4px 0 #000" }}>{label}</div>
              {result === "goal" && !arcade && <div className="mt-1 font-display text-xl font-bold text-amber-300" style={{ textShadow: "2px 2px 0 #000" }}>+{fmt(REWARD * mult)} coins{mult > 1 ? ` · x${mult} streak` : ""}</div>}
            </motion.div>
          )}
        </AnimatePresence>
        {/* confetti on goal */}
        <AnimatePresence>
          {result === "goal" && (
            <motion.div key={burst} className="pointer-events-none absolute left-1/2 top-[35%]" exit={{ opacity: 0 }}>
              {Array.from({ length: 36 }, (_, i) => {
                const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 200;
                return <motion.span key={i} className="absolute h-2 w-1.5 rounded-sm" style={{ background: ["#19f5a6", "#fcd34d", "#fff", "#a855f7"][i % 4] }}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d * .7 + 90, rotate: Math.random() * 720, opacity: 0 }} transition={{ duration: 1.4, ease: "easeOut" }} />;
              })}
            </motion.div>
          )}
        </AnimatePresence>
        {arcade && !arcade.active && !busy && arcade.idleText && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/45"><div className="rounded-xl border border-white/15 bg-black/60 px-5 py-3 text-center font-display text-lg font-bold uppercase tracking-[.18em] text-white">{arcade.idleText}</div></div>
        )}
        {!arcade && !busy && !aim && stats.shots === 0 && (
          <motion.div className="pointer-events-none absolute inset-x-0 top-[33%] text-center font-display text-lg font-bold uppercase tracking-[.2em] text-white/80" animate={{ opacity: [.4, 1, .4] }} transition={{ duration: 2, repeat: Infinity }}>Drag a line · release to shoot</motion.div>
        )}
      </div>
    </div>
  );
}
