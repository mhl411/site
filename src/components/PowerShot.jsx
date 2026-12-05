import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useAnimationControls } from "framer-motion";
import { Trophy as TrophyIcon, Info, Zap } from "lucide-react";
import { Ball, Goal } from "./FootballArt.jsx";
import { sfx } from "../sfx.js";
import { fmt } from "../data.js";
import { ARCADE_ECONOMY_CONFIG, psMult, powerSurvive, drawOverheat } from "../arcadeEconomy.js";

// Power 0-100. Under PS_MIN the keeper holds it. Before each round an overheat point is drawn
// (arcadeEconomy.js): 25% of rounds overheat at 65-85, 50% at 86-96, 25% let the meter reach 97-99.
// Reaching the overheat point sends the ball into the stands. Multipliers grow to x4.80.
const PS_MIN = ARCADE_ECONOMY_CONFIG.power.min, RIP = 97;
const FILL_MS = 1700;                                   // 0 -> 100, accelerating
// Past FAST_AT (the yellow net-breaker zone) the needle suddenly speeds up FAST_X times.
const FAST_AT = 96, FAST_X = 2.6;
const T_FAST = FILL_MS * Math.pow(FAST_AT / 100, 1 / 1.6);                       // ms to reach FAST_AT
const RATE_FAST = (100 * 1.6 * Math.pow(T_FAST / FILL_MS, 0.6)) / FILL_MS;        // points per ms there
const powerAt = ms => Math.min(100, Math.floor(ms <= T_FAST
  ? 100 * Math.pow(Math.min(1, ms / FILL_MS), 1.6)
  : FAST_AT + (ms - T_FAST) * RATE_FAST * FAST_X));
const short = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);

const A0 = 180, A1 = 360;                              // gauge sweep, degrees (left to right over the top)
const pol = (deg, r) => [100 + r * Math.cos((deg * Math.PI) / 180), 100 + r * Math.sin((deg * Math.PI) / 180)];
const arcPath = (p0, p1, r) => { const a = A0 + (A1 - A0) * p0 / 100, b = A0 + (A1 - A0) * p1 / 100, [x0, y0] = pol(a, r), [x1, y1] = pol(b, r); return `M${x0} ${y0} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${x1} ${y1}`; };

function Gauge({ needle }) {
  return (
    <svg viewBox="0 0 200 118" className="w-full">
      <defs>
        <linearGradient id="psArc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" /><stop offset=".5" stopColor="#19f5a6" /><stop offset=".85" stopColor="#fcd34d" /><stop offset="1" stopColor="#f97316" /></linearGradient>
        <radialGradient id="psHub" cx=".4" cy=".35"><stop offset="0" stopColor="#f8fafc" /><stop offset="1" stopColor="#64748b" /></radialGradient>
      </defs>
      <path d={arcPath(0, 100, 86)} fill="none" stroke="#0b0e14" strokeWidth="22" strokeLinecap="round" />
      <path d={arcPath(0, 49.5, 86)} fill="none" stroke="#334155" strokeWidth="14" />
      <path d={arcPath(50, 96.5, 86)} fill="none" stroke="url(#psArc)" strokeWidth="14" />
      <path d={arcPath(97, 99.3, 86)} fill="none" stroke="#fde047" strokeWidth="18" style={{ filter: "drop-shadow(0 0 4px #fde047)" }} />
      <path d={arcPath(99.4, 100, 86)} fill="none" stroke="#ef4444" strokeWidth="18" />
      {Array.from({ length: 21 }, (_, i) => { const v = i * 5, a = A0 + (A1 - A0) * v / 100, [x0, y0] = pol(a, 70), [x1, y1] = pol(a, i % 2 ? 66 : 61), [tx, ty] = pol(a, 52);
        return <g key={i}><line x1={x0} y1={y0} x2={x1} y2={y1} stroke="#cbd5e1" strokeWidth={i % 2 ? 1 : 2} opacity=".7" />{i % 4 === 0 && <text x={tx} y={ty + 3} textAnchor="middle" fontSize="8" fill="#94a3b8" fontWeight="700">{v}</text>}</g>; })}
      <g ref={needle} style={{ transformOrigin: "100px 100px", transform: "rotate(180deg)" }}>
        <path d="M100 96 L182 100 L100 104 Z" fill="#f8fafc" style={{ filter: "drop-shadow(0 0 3px rgba(255,255,255,.8))" }} />
      </g>
      <circle cx="100" cy="100" r="9" fill="url(#psHub)" stroke="#0b0e14" strokeWidth="2" />
    </svg>
  );
}

function Striker({ pose }) {
  // simple kit silhouette: run-up stance, then kicking leg through
  const kick = pose === "kick";
  return (
    <svg viewBox="0 0 120 160" className="w-full drop-shadow-[0_8px_10px_rgba(0,0,0,.5)]" aria-hidden="true">
      <ellipse cx="60" cy="154" rx="34" ry="4" fill="#000" opacity=".4" />
      <g fill="#e0ac84"><circle cx="58" cy="22" r="11" /></g>
      <path d="M47 18 C48 8 66 6 69 17 C64 13 54 13 47 18 Z" fill="#1f130c" />
      <path d="M44 36 C52 32 66 32 74 36 L78 74 L42 74 Z" fill="#0e3a8a" /><path d="M58 36 V74" stroke="#f5c518" strokeWidth="5" />
      <text x="66" y="62" fontSize="14" fontWeight="900" fill="#f5c518" fontFamily="Barlow Condensed, sans-serif">9</text>
      <path d={kick ? "M44 40 L22 58 L26 62 L48 48 Z" : "M44 40 L30 64 L35 66 L49 46 Z"} fill="#0e3a8a" />
      <path d={kick ? "M74 40 L98 30 L100 35 L76 48 Z" : "M74 40 L88 64 L83 66 L72 48 Z"} fill="#0e3a8a" />
      <path d="M42 72 H78 L80 92 H40 Z" fill="#f8fafc" />
      {/* standing leg */}
      <path d="M46 90 L42 140 L52 141 L58 92 Z" fill="#e0ac84" /><path d="M41 122 L42 142 L54 142 L53 122 Z" fill="#0e3a8a" /><path d="M36 140 H55 V147 H34 Z" fill="#111827" />
      {/* kicking leg */}
      <motion.g animate={{ rotate: kick ? -70 : 18 }} transition={{ type: "spring", stiffness: 500, damping: 20 }} style={{ originX: "68px", originY: "90px" }}>
        <path d="M62 90 L66 140 L76 140 L74 90 Z" fill="#e0ac84" /><path d="M65 122 L66 141 L77 141 L76 122 Z" fill="#0e3a8a" /><path d="M64 139 H86 L88 147 H63 Z" fill="#111827" />
      </motion.g>
    </svg>
  );
}

export default function PowerShot({ stake, coins, onSpend, onWin, onRecord, onAddDemo, onBusy, factor = 1 }) {
  const limit = useRef(100);
  const [phase, setPhase] = useState("idle"); // idle | charging | flying | done
  const [power, setPower] = useState(0), [res, setRes] = useState(null);
  const needle = useRef(null), t0 = useRef(0), raf = useRef(0), hum = useRef(null), st = useRef(0), pressAt = useRef(0), scene = useRef(null);
  const ball = useAnimationControls(), shake = useAnimationControls(), net = useAnimationControls();
  useEffect(() => { onBusy(phase === "charging" || phase === "flying"); }, [phase]);
  useEffect(() => () => { cancelAnimationFrame(raf.current); hum.current?.stop(); }, []);

  const setNeedle = p => { if (needle.current) needle.current.style.transform = `rotate(${A0 + (A1 - A0) * p / 100}deg)`; };
  const charge = () => {
    if (phase === "charging" || phase === "flying") return;
    if (stake > coins) return onAddDemo();
    onSpend(stake); st.current = stake; limit.current = drawOverheat(factor);
    ball.set({ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }); net.set({ opacity: 0 });
    setRes(null); setPhase("charging"); t0.current = performance.now(); pressAt.current = t0.current;
    hum.current = sfx.charge();
    let last = -1;
    const loop = () => {
      const p = powerAt(performance.now() - t0.current);
      setNeedle(p); hum.current?.set(p);
      if (p !== last) { last = p; setPower(p); }
      if (p >= limit.current) { release(p); return; }
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
  };

  const release = async forced => {
    cancelAnimationFrame(raf.current); hum.current?.stop(); hum.current = null;
    const p = forced ?? powerAt(performance.now() - t0.current);
    setNeedle(p); setPower(p); setPhase("flying");
    const over = p >= limit.current, mult = over ? 0 : psMult(p), payout = Math.round(st.current * mult);
    const kind = over ? "stands" : p < PS_MIN ? "saved" : p >= RIP ? "rip" : "goal";
    const r = scene.current.getBoundingClientRect(), W = r.width, H = r.height;
    sfx.kick(p / 100);
    if (kind === "stands") {
      await ball.start({ x: W * .18, y: -H * .95, scale: .3, rotate: 900 }, { duration: .7, ease: [.2, .7, .4, 1] });
      sfx.crowd();
    } else if (kind === "saved") {
      await ball.start({ x: W * .02, y: -H * .42, scale: .55, rotate: 300 }, { duration: .9, ease: "easeOut" });
      sfx.lose();
    } else {
      const fast = kind === "rip";
      await ball.start({ x: W * .04, y: -H * .5, scale: .42, rotate: 720 }, { duration: fast ? .28 : .5, ease: [.25, .6, .4, 1] });
      if (fast) {
        sfx.rip(); net.start({ opacity: [0, 1, 1], scale: [.4, 1.15, 1], transition: { duration: .35 } });
        shake.start({ x: [0, -12, 10, -8, 6, -3, 0], y: [0, 6, -5, 3, -2, 0], transition: { duration: .5 } });
        ball.start({ y: -H * .62, scale: .2, opacity: 0, transition: { duration: .4 } });
      } else { sfx.net(); ball.start({ y: -H * .47, scale: .4, transition: { duration: .3 } }); }
    }
    if (payout) { onWin(payout); setTimeout(() => sfx.whistle(), 250); }
    onRecord({ game: "power", stake: st.current, score: `${p} pwr`, mult, payout, at: Date.now() });
    setRes({ p, mult, payout, kind }); setPhase("done");
  };

  // hold to charge, release to shoot; a quick tap toggles start/stop for phones
  const down = e => { e.preventDefault(); if (phase === "charging") return release(); charge(); };
  const up = () => { if (phase === "charging" && performance.now() - pressAt.current > 220) release(); };
  useEffect(() => {
    const kd = e => { if (e.code !== "Space" || e.repeat || e.target.closest?.("input,textarea")) return; e.preventDefault(); phase === "charging" ? release() : charge(); };
    const ku = e => { if (e.code === "Space") up(); };
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    return () => { window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  });

  const m = psMult(power), zone = phase === "done" && res?.kind === "stands" ? "text-red-500" : power >= RIP ? "text-yellow-300" : power >= PS_MIN ? "text-neon-mint" : "text-slate-400";
  const title = { stands: "OVERHEAT · INTO THE STANDS!", saved: "TOO WEAK · SAVED", rip: "NET BREAKER!", goal: "GOAL!" }[res?.kind];
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
        <div className="mb-4">
          <div className="font-display text-3xl font-black uppercase italic leading-none">Power Shot <span className="text-violet-300">99</span></div>
          <div className="mt-1 text-xs text-slate-400">Hold to charge and release before the meter overheats. The overheat point is drawn at random each round. Or tap once to start and tap again to shoot.</div>
        </div>

        <div className="mx-auto grid max-w-[760px] items-end gap-4 sm:grid-cols-[1fr_260px]">
          {/* scene */}
          <motion.div animate={shake} className="relative">
            <div ref={scene} className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl">
              {/* stands */}
              <div className="absolute inset-x-0 top-0 h-[34%] bg-[linear-gradient(180deg,#1e1b4b,#0f172a)]" />
              <div className="absolute inset-x-0 top-0 h-[34%] opacity-60 bg-[radial-gradient(circle,rgba(226,232,240,.7)_1px,transparent_1.6px)] [background-size:7px_6px]" />
              <div className="absolute inset-x-0 top-[30%] h-[4%] bg-gradient-to-r from-violet-600 via-fuchsia-500 to-violet-600 opacity-80" />
              <div className="absolute inset-x-0 bottom-0 top-[34%] bg-[repeating-linear-gradient(90deg,#14532d_0_12.5%,#166534_12.5%_25%)]" />
              <div className="absolute inset-x-0 bottom-0 top-[34%] bg-gradient-to-b from-black/40 to-transparent" />
              {/* goal */}
              <div className="absolute left-[30%] top-[19%] w-[44%]"><Goal className="w-full" />
                <motion.div animate={net} initial={{ opacity: 0 }} className="pointer-events-none absolute left-[38%] top-[34%] w-[26%]">
                  <svg viewBox="0 0 60 50" className="w-full"><path d="M30 3 L36 18 L55 12 L42 26 L58 40 L37 34 L30 48 L24 34 L3 40 L18 26 L5 12 L24 18 Z" fill="#0b0e14" stroke="#fde047" strokeWidth="2" /></svg>
                </motion.div>
              </div>
              {/* striker + ball */}
              <div className="absolute bottom-[6%] left-[22%] w-[20%]"><Striker pose={phase === "flying" || phase === "done" ? "kick" : "ready"} /></div>
              <div className="absolute bottom-[7%] left-[40%] w-[9%]"><motion.div animate={ball}><Ball className="w-full" /></motion.div></div>
              <AnimatePresence>
                {phase === "done" && res && (
                  <motion.div key={res.p + res.kind} className="pointer-events-none absolute inset-x-0 top-[38%] flex justify-center" initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 380, damping: 20, delay: .15 }}>
                    <div className="rounded-2xl bg-black/70 px-5 py-2 text-center ring-1 ring-white/10">
                      <div className={`font-display text-[clamp(24px,5vw,44px)] font-black uppercase italic leading-none ${res.kind === "rip" ? "text-yellow-300" : res.kind === "goal" ? "text-neon-mint" : "text-rose-400"}`}>{title}</div>
                      <div className="mt-1 font-display text-lg font-bold text-white">{res.payout ? `+${fmt(res.payout)} coins · x${res.mult}` : "Attempt lost"}</div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* power gauge */}
          <div className="rounded-2xl border border-white/10 bg-black/40 p-3 text-center">
            <div className="text-[10px] font-bold uppercase tracking-[.3em] text-slate-400">Shot power</div>
            <Gauge needle={needle} />
            <div className="-mt-3 flex items-end justify-center gap-3">
              <div className={`font-display text-5xl font-black tabular-nums leading-none ${zone}`}>{power}</div>
              <div className="pb-1 text-left text-xs leading-tight text-slate-400">multiplier<br /><b className={`font-display text-xl ${m ? "text-amber-200" : "text-slate-500"}`}>{m ? `x${m}` : "x0"}</b></div>
            </div>
          </div>
        </div>

        <button onPointerDown={down} onPointerUp={up} onPointerLeave={up} onContextMenu={e => e.preventDefault()} disabled={phase === "flying"}
          className={`mx-auto mt-4 flex h-16 w-full max-w-[760px] select-none items-center justify-center gap-2 rounded-xl font-display text-2xl font-black uppercase italic tracking-[.14em] transition disabled:opacity-50 ${stake > coins && phase !== "charging" ? "border border-dashed border-amber-300/50 text-amber-200" : phase === "charging" ? "bg-gradient-to-r from-yellow-300 via-orange-400 to-red-500 text-black" : "bg-gradient-to-b from-violet-300 to-violet-600 text-black shadow-[0_12px_36px_-12px_#a855f7]"}`}
          style={{ touchAction: "none" }}>
          {stake > coins && phase !== "charging" ? "Not enough coins · Add demo coins" : phase === "charging" ? "Release to shoot!" : <><Zap className="h-6 w-6" />Charge shot · {short(stake)}</>}
        </button>
        <div className="mt-2 text-center text-[11px] text-slate-500">Space bar works too: hold to charge, release to shoot.</div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><TrophyIcon className="h-5 w-5 text-amber-300" />Power table</div>
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-center justify-between px-3 text-[10px] font-semibold uppercase tracking-[.14em] text-slate-500"><span>Power</span><span>Holds · Pays</span></li>
            {[[`0–${PS_MIN - 1}`, PS_MIN - 1], [`${PS_MIN}`, PS_MIN], ["64", 64], ["75", 75], ["85", 85], ["90", 90], ["96", 96], ["97", 97], ["98–99", 98]].map(([label, p]) => {
              const mm = p < PS_MIN ? 0 : psMult(p), hold = powerSurvive(p, factor), top = p >= RIP;
              return (
                <li key={label} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 ${top ? "bg-yellow-300/10 ring-1 ring-yellow-300/40" : "bg-white/[.03]"}`}>
                  <span><b className="tabular-nums">{label}</b> <span className="text-slate-400">· {p < PS_MIN ? "keeper holds it" : top ? "net breaker" : "goal"}</span></span>
                  <span className="tabular-nums"><span className="text-slate-400">{Math.round(hold * 1000) / 10}%</span> · <b className={mm ? "text-amber-200" : "text-slate-500"}>{mm ? `x${mm.toFixed(2)}` : "—"}</b></span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />"Holds" is the chance the meter has not overheated yet at that power. Higher power pays more but holds less often; aiming anywhere from 65 to 97 returns about 90% over many rounds. From 96 the needle jumps to a much higher speed, so the yellow 97–99 zone is hard to catch. Power is read at the exact moment you let go.</p>
        </div>
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-[12px] leading-relaxed text-slate-400">
          Arcade coins are the same free demo currency as the rest of Z1-FUT. They have no real value, can't be bought with money and can't be cashed out.
        </div>
      </aside>
    </section>
  );
}
