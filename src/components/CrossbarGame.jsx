import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useAnimationControls } from "framer-motion";
import { Play, Trophy as TrophyIcon, Info, Keyboard } from "lucide-react";
import { Goal, Ball, CornerFlag } from "./FootballArt.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { crossbarZones, crossbarMult } from "../arcadeEconomy.js";

// Meter: zones are drawn at fixed heights (VIS, % of the meter). The chance to stop in a zone is
// the share of each sweep's time the runner spends there (crossbarZones in arcadeEconomy.js, set
// by RTP), so the runner moves faster or slower per zone; a zone with 0% time is jumped over.
const PERIOD = 990;                        // ms for a full bottom-top-bottom sweep
const VIS = { goal: [0, 45], bar: [45, 53.5], over: [53.5, 100] };
// Meter position for a time fraction u (0..1) of one bottom-to-top pass.
const warp = (u, Z) => {
  const t = u * 100, g = Z.goal[1], b = Z.bar[1] - Z.bar[0], lerp = (x, a, w, [v0, v1]) => v0 + (w > 0 ? (x - a) / w : 0) * (v1 - v0);
  if (t < g) return lerp(t, 0, g, VIS.goal);
  if (t < g + b) return lerp(t, g, b, VIS.bar);
  return Math.min(100, lerp(t, g + b, 100 - g - b, VIS.over));
};
const sweepTime = () => 100;
const BALL = { x: 50, y: 88, w: 8.5 };     // ball on the spot, % of the scene
const BAR = { l: 4.5, r: 95.5, t: 5.6, h: 3.9 }; // crossbar in % of the scene (matches the Goal art)
const short = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);
const zoneOf = v => (v < VIS.goal[1] ? "goal" : v < VIS.bar[1] ? "bar" : "over");
const LABEL = { goal: "GOAL!", bar: "CROSSBAR!", over: "OVER THE BAR!" };

export default function CrossbarGame({ stake, coins, onSpend, onWin, onRecord, onAddDemo, onBusy, factor = 1 }) {
  const [CB_ZONES, setZones] = useState(() => crossbarZones(factor));
  const [phase, setPhase] = useState("idle"); // idle | aiming | flying | done
  const [res, setRes] = useState(null);       // { zone, v, payout, mult, stake }
  const scene = useRef(null), track = useRef(null), runner = useRef(null), clock = useRef(null), stop = useRef(0);
  const ball = useAnimationControls(), shake = useAnimationControls(), barFx = useAnimationControls();
  useEffect(() => { onBusy(phase === "aiming" || phase === "flying"); }, [phase]);
  const nowZ = crossbarZones(factor); // changes when an admin's test RTP is switched on or off
  useEffect(() => { if (phase === "idle" || phase === "done") setZones(crossbarZones(factor)); }, [factor, phase, nowZ.goal[1], nowZ.bar[1]]);

  // runner position is a pure function of time, so the stop value is exact whatever the frame rate
  const valueAt = t => {
    const { t0, off, Z } = clock.current, period = PERIOD * sweepTime(Z) / 100;
    const ph = (((t - t0) / period + off) % 1 + 1) % 1;
    return warp(ph < .5 ? ph * 2 : 2 - ph * 2, Z);
  };
  const place = v => { const h = track.current?.clientHeight || 0, rh = runner.current?.clientHeight || 0; if (runner.current) runner.current.style.transform = `translateY(${-(v / 100) * (h - rh)}px)`; };

  useEffect(() => {
    if (phase !== "aiming") return;
    let raf; const loop = () => { place(valueAt(performance.now())); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const start = () => {
    if (phase === "aiming" || phase === "flying") return;
    if (stake > coins) return onAddDemo();
    onSpend(stake);
    ball.set({ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 });
    const Z = crossbarZones(factor); setZones(Z);
    clock.current = { t0: performance.now(), off: Math.random() * .5, stake, Z };
    setRes(null); setPhase("aiming");
  };

  const kick = async () => {
    if (phase !== "aiming") return;
    const v = valueAt(performance.now()); stop.current = v; place(v);
    const CZ = clock.current.Z, zone = zoneOf(v), mult = crossbarMult(zone), st = clock.current.stake, payout = Math.round(st * mult);
    setPhase("flying"); sfx.kick(.7);
    const r = scene.current.getBoundingClientRect(), W = r.width, H = r.height;
    const px = x => ((x - BALL.x) / 100) * W, py = y => ((y - BALL.y) / 100) * H;
    const tx = 30 + Math.random() * 40;
    if (zone === "goal") {
      const ty = 62 - (v / VIS.goal[1]) * 46;            // higher on the meter = higher in the net
      await ball.start({ x: px(tx), y: py(ty), scale: .48, rotate: 600 }, { duration: .55, ease: [.25, .6, .4, 1] });
      sfx.net(); ball.start({ y: py(ty + 4), scale: .45, transition: { duration: .3 } });
    } else if (zone === "bar") {
      const ty = BAR.t + BAR.h * .5 + 1.5;
      await ball.start({ x: px(tx), y: py(ty), scale: .5, rotate: 600 }, { duration: .5, ease: [.25, .6, .4, 1] });
      sfx.post(); shake.start({ x: [0, -10, 9, -7, 6, -3, 0], y: [0, 5, -4, 3, -2, 0], transition: { duration: .45 } });
      barFx.start({ opacity: [0, 1, 0], scaleY: [1, 1.6, 1], transition: { duration: .6 } });
      ball.start({ x: [px(tx), px(tx + (tx < 50 ? -18 : 18))], y: [py(ty), py(-40)], scale: [.5, .62], rotate: 1400, transition: { duration: .9, ease: [.2, .8, .3, 1] } });
    } else {
      const ty = 2 - ((v - VIS.over[0]) / (100 - VIS.over[0])) * 30;
      await ball.start({ x: px(tx), y: py(ty - 25), scale: .4, rotate: 600, opacity: [1, 1, 0] }, { duration: .7, ease: [.25, .6, .4, 1] });
    }
    if (payout) { onWin(payout); setTimeout(() => sfx.whistle(), zone === "bar" ? 500 : 200); } else sfx.crowd();
    onRecord({ game: "crossbar", stake: st, score: zone === "goal" ? "Goal" : zone === "bar" ? "Bar!" : "Over", mult, payout, at: Date.now() });
    setRes({ zone, v, mult, payout, stake: st }); setPhase("done");
  };

  // space bar shoots while aiming
  useEffect(() => {
    const k = e => { if (e.code !== "Space" || e.target.closest?.("input,textarea")) return; e.preventDefault(); phase === "aiming" ? kick() : phase !== "flying" && start(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  const zoneBox = ([a, b], cls, extra) => <div className={`absolute inset-x-0 ${cls}`} style={{ bottom: `${a}%`, height: `${b - a}%`, ...extra }} />;

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
        <div className="mb-4">
          <div className="font-display text-3xl font-black uppercase italic leading-none">Crossbar <span className="text-amber-300">Challenge</span></div>
          <div className="mt-1 text-xs text-slate-400">Stop the runner on the meter. Hit the gold line to ring the crossbar.</div>
        </div>

        <div className="fit-cross mx-auto flex max-w-[720px] gap-3 sm:gap-4">
          {/* scene */}
          <motion.div animate={shake} className="relative min-w-0 flex-1">
            <div ref={scene} className="relative aspect-[560/430] w-full select-none overflow-hidden rounded-2xl">
              <div className="absolute inset-x-0 bottom-0 top-[64%] bg-[repeating-linear-gradient(90deg,#14532d_0_12.5%,#166534_12.5%_25%)]" />
              <div className="absolute inset-x-0 bottom-0 top-[64%] bg-gradient-to-b from-black/50 to-transparent" />
              <svg className="absolute inset-x-0 bottom-0 top-[64%] h-[36%] w-full" viewBox="0 0 560 155" preserveAspectRatio="none">
                <path d="M60 4 L500 4 L540 150 L20 150 Z" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
                <path d="M160 4 L400 4 L410 40 L150 40 Z" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
                <ellipse cx="280" cy="105" rx="5" ry="2.5" fill="#fff" opacity=".8" />
              </svg>
              <CornerFlag className="absolute bottom-[34%] left-0 w-[6%]" color="#fcd34d" />
              <CornerFlag className="absolute bottom-[34%] right-0 w-[6%] -scale-x-100" color="#fcd34d" />
              <div className="absolute left-0 top-0 w-full"><Goal className="w-full" /></div>
              {/* accented metal crossbar */}
              <div className="absolute rounded-full" style={{ left: `${BAR.l}%`, width: `${BAR.r - BAR.l}%`, top: `${BAR.t}%`, height: `${BAR.h}%`,
                background: "linear-gradient(180deg,#fefce8 0%,#e5e7eb 22%,#9ca3af 48%,#f8fafc 62%,#6b7280 100%)", boxShadow: "0 0 0 1px rgba(0,0,0,.35), 0 0 18px rgba(252,211,77,.55), 0 4px 8px rgba(0,0,0,.5)" }}>
                <div className="absolute inset-x-[2%] top-[18%] h-[22%] rounded-full bg-white/80" />
                <div className="absolute inset-0 rounded-full ring-2 ring-amber-300/70" />
              </div>
              <motion.div animate={barFx} initial={{ opacity: 0 }} className="pointer-events-none absolute rounded-full bg-amber-200 blur-md" style={{ left: `${BAR.l}%`, width: `${BAR.r - BAR.l}%`, top: `${BAR.t - 2}%`, height: `${BAR.h + 4}%` }} />
              {/* ball */}
              <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${BALL.x}%`, top: `${BALL.y}%`, width: `${BALL.w}%` }}>
                <motion.div animate={ball}><Ball className="w-full" /></motion.div>
              </div>
              {/* sparks on a crossbar hit */}
              <AnimatePresence>
                {res?.zone === "bar" && (
                  <motion.div key={res.v} className="pointer-events-none absolute left-1/2 top-[9%]" exit={{ opacity: 0 }}>
                    {Array.from({ length: 26 }, (_, i) => {
                      const a = Math.PI + (i / 25) * Math.PI + (Math.random() - .5) * .3, d = 40 + Math.random() * 110;
                      return <motion.span key={i} className="absolute h-[3px] w-4 rounded-full" style={{ background: i % 3 ? "#fde68a" : "#fff", boxShadow: "0 0 6px #fcd34d", rotate: `${(a * 180) / Math.PI}deg` }}
                        initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d * .8 + 30, opacity: 0 }} transition={{ duration: .8, ease: "easeOut" }} />;
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
              {/* result */}
              <AnimatePresence>
                {phase === "done" && res && (
                  <motion.div key={res.v} className="absolute inset-0 grid place-items-center bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <motion.div initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 18 }} className="text-center">
                      <div className={`font-display text-[clamp(32px,7vw,64px)] font-black uppercase italic leading-none ${res.zone === "bar" ? "text-amber-300" : res.zone === "goal" ? "text-neon-mint" : "text-white"}`}
                        style={{ textShadow: res.zone === "bar" ? "0 0 26px #fcd34d, 3px 4px 0 #000" : "3px 4px 0 #000" }}>{LABEL[res.zone]}</div>
                      <div className={`mt-1 font-display text-2xl font-bold ${res.payout ? "text-amber-200" : "text-slate-300"}`} style={{ textShadow: "2px 2px 0 #000" }}>
                        {res.payout ? `+${fmt(res.payout)} coins · x${res.mult}` : "No win this time"}</div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
              {phase === "idle" && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/40"><div className="rounded-xl border border-white/15 bg-black/60 px-5 py-3 font-display text-lg font-bold uppercase tracking-[.18em] text-white">{stake > coins ? "Not enough coins" : `Start a shot · ${short(stake)}`}</div></div>
              )}
            </div>
          </motion.div>

          {/* vertical aiming meter */}
          <div className="flex w-12 shrink-0 flex-col items-center sm:w-16">
            <div className="mb-1 text-[9px] font-bold uppercase tracking-wider text-rose-300">Over</div>
            <div ref={track} className="relative w-7 flex-1 overflow-visible rounded-full border border-white/15 bg-black/50 sm:w-9" style={{ minHeight: 180 }}>
              <div className="absolute inset-0 overflow-hidden rounded-full">
                {zoneBox(VIS.goal, "bg-gradient-to-t from-emerald-700 to-emerald-400/80")}
                {zoneBox(VIS.over, "bg-gradient-to-t from-rose-500/80 to-rose-700")}
                {zoneBox(VIS.bar, "bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400", { boxShadow: "0 0 14px #fcd34d, inset 0 0 6px #fff" })}
                {[...Array(9)].map((_, i) => <div key={i} className="absolute inset-x-0 h-px bg-black/30" style={{ bottom: `${(i + 1) * 10}%` }} />)}
              </div>
              <div ref={runner} className="absolute inset-x-[-9px] bottom-0 h-3" style={{ willChange: "transform" }}>
                <div className="h-full rounded-sm border border-black/60 bg-white shadow-[0_0_10px_#fff]" />
                <div className="absolute -left-2 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-l-[7px] border-y-transparent border-l-white" />
              </div>
            </div>
            <div className="mt-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">Goal</div>
          </div>
        </div>

        {phase === "aiming" ? (
          <motion.button onClick={kick} whileTap={{ scale: .97 }} className="mt-4 flex h-16 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-amber-200 to-amber-500 font-display text-3xl font-black uppercase italic tracking-[.14em] text-black shadow-[0_12px_36px_-12px_#fcd34d]">
            Shoot!
          </motion.button>
        ) : (
          <button onClick={start} disabled={phase === "flying"}
            className={`mt-4 flex h-16 w-full items-center justify-center gap-2 rounded-xl font-display text-xl font-bold uppercase tracking-[.14em] disabled:opacity-50 ${stake > coins ? "border border-dashed border-amber-300/50 text-amber-200" : "bg-neon-mint text-black shadow-[0_12px_36px_-12px_#19f5a6] hover:brightness-110"}`}>
            {stake > coins ? "Not enough coins · Add demo coins" : <><Play className="h-5 w-5" />{phase === "done" ? "Shoot again" : "Start shot"} · {fmt(stake)} coins</>}
          </button>
        )}
        <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500"><Keyboard className="h-3.5 w-3.5" />Space bar starts and shoots</div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><TrophyIcon className="h-5 w-5 text-amber-300" />Payouts</div>
          <ul className="space-y-1.5 text-sm">
            {[["bar", "Crossbar (gold line)", "bg-amber-300"], ["goal", "Into the net", "bg-emerald-400"], ["over", "Over the bar", "bg-rose-500"]].map(([z, label, dot]) => (
              <li key={z} className={`flex items-center justify-between rounded-lg px-3 py-1.5 ${res?.zone === z && phase === "done" ? "bg-neon-mint/15 ring-1 ring-neon-mint/50" : "bg-white/[.03]"}`}>
                <span className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-sm ${dot}`} />{label}</span>
                <span className={crossbarMult(z) ? "font-bold text-amber-200" : "text-slate-500"}>{crossbarMult(z) ? `x${crossbarMult(z)} · ${fmt(Math.round(stake * crossbarMult(z)))}` : "—"}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />Of every sweep the runner spends {+CB_ZONES.goal[1].toFixed(1)}% of the time in the net zone, {+(CB_ZONES.bar[1] - CB_ZONES.bar[0]).toFixed(1)}% on the gold bar and {+(100 - CB_ZONES.over[0]).toFixed(1)}% over it: that is the chance of each result. It rushes across the gold bar, so it's hard to catch.</p>
        </div>
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-[12px] leading-relaxed text-slate-400">
          Arcade coins are the same free demo currency as the rest of Z1-FUT. They have no real value, can't be bought with money and can't be cashed out.
        </div>
      </aside>
    </section>
  );
}
