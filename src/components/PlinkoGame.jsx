import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy as TrophyIcon, Info, CircleDot } from "lucide-react";
import { Ball } from "./FootballArt.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { ARCADE_ECONOMY_CONFIG, PLINKO_RTP, plinkoChance as binom, plinkoPath } from "../arcadeEconomy.js";

// 8 bounce rows -> 9 pockets. Each bounce is a fair left/right, so pocket k has probability C(8,k)/256.
// Multipliers and the return figure come from arcadeEconomy.js.
const PLINKO_MULT = ARCADE_ECONOMY_CONFIG.plinko.mult;
const ROWS = ARCADE_ECONOMY_CONFIG.plinko.rows, MAX_BALLS = 6;
const W = 100, S = 10.4, TOP = 8, DY = 9.2;               // board units (width 100), peg spacing, first row y, row gap
const pegX = (r, i) => 50 + (i - (r + 2) / 2) * S;
const rowY = r => TOP + r * DY;
const POCKET_Y = rowY(ROWS - 1) + 7.5, H = POCKET_Y + 11;  // board height in units
const short = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);
const pocketColor = m => (m >= 7 ? "#f43f5e" : m >= 2.5 ? "#f59e0b" : m >= 1.2 ? "#fcd34d" : m >= .5 ? "#22d3ee" : "#64748b");

function Board() {
  // tactics board: pitch markings, a few X/O marks and run arrows in chalk
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="plkTurf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b3d26" /><stop offset="1" stopColor="#062417" /></linearGradient>
        <pattern id="plkStripe" width="12" height={H} patternUnits="userSpaceOnUse"><rect width="6" height={H} fill="#fff" opacity=".025" /></pattern>
      </defs>
      <rect width={W} height={H} fill="url(#plkTurf)" /><rect width={W} height={H} fill="url(#plkStripe)" />
      <g fill="none" stroke="#e2f7ec" strokeOpacity=".16" strokeWidth=".35">
        <rect x="3" y="2" width="94" height={H - 4} rx="1" />
        <line x1="3" y1={H / 2} x2="97" y2={H / 2} /><circle cx="50" cy={H / 2} r="11" />
        <rect x="28" y="2" width="44" height="12" /><rect x="39" y="2" width="22" height="5" />
        <rect x="28" y={H - 14} width="44" height="12" />
      </g>
      <g stroke="#f8fafc" strokeOpacity=".2" strokeWidth=".5" fill="none" strokeLinecap="round">
        <path d="M10 30 l3 3 m0 -3 l-3 3" /><path d="M86 52 l3 3 m0 -3 l-3 3" /><path d="M12 70 l3 3 m0 -3 l-3 3" />
        <circle cx="88" cy="24" r="1.8" /><circle cx="9" cy="50" r="1.8" />
        <path d="M14 36 C20 44 18 54 24 60" strokeDasharray="1.2 1.4" /><path d="M85 30 C80 38 84 44 78 50" strokeDasharray="1.2 1.4" />
      </g>
    </svg>
  );
}

export default function PlinkoGame({ stake, coins, onSpend, onWin, onRecord, onAddDemo, onBusy }) {
  const box = useRef(null), layer = useRef(null), pegs = useRef({}), pockets = useRef([]);
  const [inFlight, setInFlight] = useState(0), [pops, setPops] = useState([]), [last, setLast] = useState(null);
  const live = useRef(0);
  useEffect(() => { onBusy(inFlight > 0); }, [inFlight]);

  const flash = (el, kf, opts) => el && el.animate(kf, opts);

  const drop = () => {
    if (live.current >= MAX_BALLS) return;
    if (stake > coins) return onAddDemo();
    onSpend(stake);
    const st = stake;
    // pre-computed path to a pocket drawn from the shown pocket chances (arcadeEconomy.plinkoPath)
    const path = plinkoPath();
    const k = path.reduce((a, b) => a + b, 0), mult = PLINKO_MULT[k], payout = Math.round(st * mult);

    const rect = box.current.getBoundingClientRect(), ux = rect.width / W, uy = rect.height / H;
    const ballU = S * .62;                                   // ball diameter in units
    const el = document.createElement("div");
    el.className = "absolute left-0 top-0 pointer-events-none";
    el.style.width = `${ballU * ux}px`; el.style.height = `${ballU * ux}px`; el.style.willChange = "transform";
    el.innerHTML = layer.current.dataset.ball;
    layer.current.appendChild(el);
    const R = (ballU * ux) / 2, pegR = 1.25;
    const at = (xu, yu, rot) => `translate(${xu * ux - R}px, ${yu * uy - R}px) rotate(${rot}deg)`;

    // keyframes: fall onto the first peg, then for each row a small hop sideways onto the next row
    const frames = [], times = [];
    let x = 50, t = 0, rot = 0;
    const push = (xu, yu, dt, easing) => { t += dt; rot += (Math.random() - .5) * 200 + 90; frames.push({ transform: at(xu, yu, rot), easing }); times.push(t); };
    frames.push({ transform: at(50 + (Math.random() - .5) * .6, -6, 0), easing: "cubic-bezier(.5,0,1,1)" }); times.push(0);
    const contact = r => rowY(r) - pegR - ballU / 2 + .4;
    push(x, contact(0), 360, "cubic-bezier(.2,.6,.4,1)");
    const hitAt = [];
    for (let r = 0; r < ROWS; r++) {
      hitAt.push({ r, i: Math.round((x - 50) / S + (r + 2) / 2), t });
      const dir = path[r] ? 1 : -1, nx = x + dir * S / 2;
      const ny = r < ROWS - 1 ? contact(r + 1) : POCKET_Y;
      // up-and-over arc: rise a little, then fall onto the next peg
      push(x + dir * S * .22, contact(r) - 2.2, 85, "cubic-bezier(.5,0,1,1)");
      push(nx, ny, r < ROWS - 1 ? 130 : 220, "cubic-bezier(.2,.6,.4,1)");
      x = nx;
    }
    push(x, POCKET_Y + 3.5, 120, "ease-out");
    const total = t;
    const anim = el.animate(frames.map((f, i) => ({ ...f, offset: times[i] / total })), { duration: total, fill: "forwards" });

    // peg glow when the ball touches it (compositor-only opacity/scale)
    hitAt.forEach(({ r, i, t: ht }) => setTimeout(() => {
      sfx.peg(r);
      flash(pegs.current[`${r}-${i}`], [{ opacity: 1, transform: "scale(1.8)" }, { opacity: 0, transform: "scale(1)" }], { duration: 380, easing: "ease-out" });
    }, ht));

    live.current += 1; setInFlight(live.current);
    anim.finished.then(() => {
      flash(pockets.current[k], [{ transform: "translateY(0) scale(1)", filter: "brightness(1)" }, { transform: "translateY(4px) scale(1.08)", filter: "brightness(1.8)" }, { transform: "translateY(0) scale(1)", filter: "brightness(1)" }], { duration: 420, easing: "ease-out" });
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: "forwards" }).finished.then(() => el.remove());
      sfx.pocket(mult >= 1.5); if (mult >= 3) setTimeout(() => sfx.whistle(), 200);
      if (payout) onWin(payout);
      onRecord({ game: "plinko", stake: st, score: `x${mult}`, mult, payout, at: Date.now() + Math.random() });
      const id = Math.random();
      setPops(p => [...p.slice(-5), { id, k, mult, payout }]); setTimeout(() => setPops(p => p.filter(x => x.id !== id)), 1300);
      setLast({ k, mult, payout, stake: st });
      live.current -= 1; setInFlight(live.current);
    });
  };

  // ball markup rendered once by React, cloned into each dropped ball element
  const [ballHtml, setBallHtml] = useState("");
  const proto = useRef(null);
  useEffect(() => { if (proto.current) setBallHtml(proto.current.innerHTML); }, []);

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="font-display text-3xl font-black uppercase italic leading-none">Pitch <span className="text-cyan-300">Plinko</span></div>
            <div className="mt-1 text-xs text-slate-400">Drop balls through the pegs. You can have up to {MAX_BALLS} on the board at once.</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-black/40 px-3 py-1 text-xs text-slate-300">On the board: <b className="text-white">{inFlight}</b>/{MAX_BALLS}</div>
        </div>

        <div className="fit-plinko mx-auto max-w-[620px]">
          <div ref={box} className="relative w-full overflow-hidden rounded-2xl border border-emerald-300/15 shadow-[inset_0_0_60px_rgba(0,0,0,.6)]" style={{ aspectRatio: `${W} / ${H}` }}>
            <Board />
            {/* pegs: glowing chips */}
            {Array.from({ length: ROWS }, (_, r) => Array.from({ length: r + 3 }, (_, i) => (
              <div key={`${r}-${i}`} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${pegX(r, i)}%`, top: `${(rowY(r) / H) * 100}%`, width: "2.6%", aspectRatio: "1" }}>
                <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 35% 30%, #fff, #a5f3fc 45%, #0891b2)", boxShadow: "0 0 6px rgba(34,211,238,.8), 0 1px 2px rgba(0,0,0,.6)" }} />
                <div ref={el => (pegs.current[`${r}-${i}`] = el)} className="absolute -inset-[60%] rounded-full opacity-0" style={{ background: "radial-gradient(circle, rgba(253,230,138,.95), rgba(253,230,138,0) 65%)" }} />
              </div>
            )))}
            {/* ball layer */}
            <div ref={layer} data-ball={ballHtml} className="absolute inset-0" />
            {/* pockets */}
            <div className="absolute inset-x-0 flex justify-center gap-[0.6%]" style={{ top: `${((POCKET_Y + 1.2) / H) * 100}%`, paddingInline: `${50 - 4.5 * S}%` }}>
              {PLINKO_MULT.map((m, k) => (
                <div key={k} ref={el => (pockets.current[k] = el)} className="relative grid flex-1 place-items-center rounded-b-lg rounded-t-sm border-t-2 py-[1.4%] font-display font-bold text-black"
                  style={{ background: `linear-gradient(180deg, ${pocketColor(m)}, ${pocketColor(m)}bb)`, borderColor: "#fff8", fontSize: "clamp(10px,2.2vw,15px)", boxShadow: `0 4px 14px -4px ${pocketColor(m)}` }}>
                  {/* small goal net on top of every pocket */}
                  <div className="absolute inset-x-[8%] -top-[70%] h-[70%] rounded-t-sm border-x-2 border-t-2 border-white/70 bg-[repeating-linear-gradient(45deg,rgba(255,255,255,.18)_0_1px,transparent_1px_5px)]" />
                  x{m}
                </div>
              ))}
            </div>
            {/* win pops */}
            <AnimatePresence>
              {pops.map(p => (
                <motion.div key={p.id} className="pointer-events-none absolute -translate-x-1/2 font-display text-lg font-black" style={{ left: `${50 + (p.k - 4) * S}%`, top: `${((POCKET_Y - 9) / H) * 100}%`, color: pocketColor(p.mult), textShadow: "0 2px 0 #000" }}
                  initial={{ y: 10, opacity: 0, scale: .6 }} animate={{ y: -18, opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: .45 }}>
                  {p.payout ? `+${short(p.payout)}` : "0"}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
        {/* hidden prototype of the ball SVG */}
        <div ref={proto} aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden"><Ball className="h-full w-full drop-shadow-[0_3px_3px_rgba(0,0,0,.6)]" /></div>

        <motion.button onClick={drop} whileTap={{ scale: .97 }} disabled={inFlight >= MAX_BALLS}
          className={`fit-plinko mx-auto mt-4 flex h-16 w-full max-w-[620px] items-center justify-center gap-2 rounded-xl font-display text-2xl font-bold uppercase tracking-[.14em] disabled:opacity-50 ${stake > coins ? "border border-dashed border-amber-300/50 text-amber-200" : "bg-gradient-to-b from-cyan-200 to-cyan-500 text-black shadow-[0_12px_36px_-12px_#22d3ee]"}`}>
          {stake > coins ? "Not enough coins · Add demo coins" : <><CircleDot className="h-5 w-5" />Drop ball · {short(stake)}</>}
        </motion.button>
        <div className="mt-2 text-center text-[11px] text-slate-500">Tap again while balls are falling to drop more. Each ball costs one stake.</div>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><TrophyIcon className="h-5 w-5 text-amber-300" />Pockets</div>
          <ul className="space-y-1 text-sm">
            {[0, 1, 2, 3, 4].map(k => (
              <li key={k} className={`flex items-center justify-between rounded-lg px-3 py-1.5 ${last && (last.k === k || last.k === 8 - k) ? "bg-cyan-400/10 ring-1 ring-cyan-300/40" : "bg-white/[.03]"}`}>
                <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: pocketColor(PLINKO_MULT[k]) }} />x{PLINKO_MULT[k]}{k < 4 && <span className="text-slate-500">· both sides</span>}</span>
                <span className="tabular-nums text-slate-300">{((k < 4 ? 2 : 1) * binom(k) * 100).toFixed(k === 0 ? 2 : 1)}%</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />Each pocket's chance is listed above, and the ball's path is drawn to land in the pocket picked with those chances. On average a ball returns {Math.round(PLINKO_RTP * 100)}% of its stake.</p>
        </div>
        {last && (
          <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-sm">
            <div className="text-xs uppercase tracking-[.2em] text-slate-400">Last ball</div>
            <div className="mt-1 font-display text-3xl font-bold" style={{ color: pocketColor(last.mult) }}>x{last.mult}</div>
            <div className="text-slate-400">Stake {fmt(last.stake)} · won {fmt(last.payout)}</div>
          </div>
        )}
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-[12px] leading-relaxed text-slate-400">
          Arcade coins are the same free demo currency as the rest of Z1-FUT. They have no real value, can't be bought with money and can't be cashed out.
        </div>
      </aside>
    </section>
  );
}
