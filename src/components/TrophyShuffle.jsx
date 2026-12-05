import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Trophy as TrophyIcon, Info } from "lucide-react";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { ARCADE_ECONOMY_CONFIG } from "../arcadeEconomy.js";

const SHUFFLE_MODES = ARCADE_ECONOMY_CONFIG.shuffle.modes; // x2.70 / x4.50, see arcadeEconomy.js
const SHUFFLE_MS = 2000;
const short = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);
const wait = ms => new Promise(r => setTimeout(r, ms));

// Upside-down champions cup: wide rim on the grass, bowl, stem and the base on top.
function Cup({ glow }) {
  return (
    <svg viewBox="0 0 120 140" className="w-full drop-shadow-[0_10px_12px_rgba(0,0,0,.55)]" aria-hidden="true">
      <defs>
        <linearGradient id="cupG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7a4a06" /><stop offset=".22" stopColor="#f5c542" /><stop offset=".42" stopColor="#fff3c4" /><stop offset=".6" stopColor="#e0a915" /><stop offset="1" stopColor="#6b3f05" /></linearGradient>
        <linearGradient id="cupD" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".28" /></linearGradient>
      </defs>
      {/* base block (now on top) */}
      <rect x="38" y="4" width="44" height="12" rx="2" fill="#3b2a12" /><rect x="40" y="6" width="40" height="3" rx="1" fill="#fcd34d" opacity=".55" />
      <path d="M44 16 H76 L72 26 H48 Z" fill="url(#cupG)" />
      {/* stem */}
      <path d="M54 26 H66 L64 44 H56 Z" fill="url(#cupG)" /><ellipse cx="60" cy="44" rx="10" ry="3" fill="url(#cupG)" />
      {/* handles */}
      <path d="M22 70 C4 66 6 96 26 98" fill="none" stroke="url(#cupG)" strokeWidth="6" strokeLinecap="round" />
      <path d="M98 70 C116 66 114 96 94 98" fill="none" stroke="url(#cupG)" strokeWidth="6" strokeLinecap="round" />
      {/* bowl, opening facing down */}
      <path d="M40 46 C26 54 18 80 16 128 H104 C102 80 94 54 80 46 Z" fill="url(#cupG)" />
      <path d="M40 46 C26 54 18 80 16 128 H104 C102 80 94 54 80 46 Z" fill="url(#cupD)" />
      <path d="M34 70 C30 86 28 104 28 122" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M52 84 l8 -6 8 6 -3 9 h-10 z" fill="#b7791f" opacity=".55" />
      {/* rim */}
      <rect x="12" y="124" width="96" height="10" rx="4" fill="url(#cupG)" /><rect x="12" y="130" width="96" height="4" rx="2" fill="#5a3504" opacity=".6" />
      {glow && <rect x="12" y="124" width="96" height="10" rx="4" fill="none" stroke="#fff" strokeWidth="2" />}
    </svg>
  );
}

function GoldenBall() {
  return (
    <div className="relative mx-auto aspect-square w-[46%]">
      <div className="absolute -inset-[70%] rounded-full bg-[radial-gradient(circle,rgba(253,224,71,.7),transparent_62%)]" />
      <svg viewBox="0 0 100 100" className="relative w-full drop-shadow-[0_4px_6px_rgba(0,0,0,.5)]">
        <defs><radialGradient id="gbG" cx=".35" cy=".3" r=".8"><stop offset="0" stopColor="#fffbe6" /><stop offset=".35" stopColor="#fcd34d" /><stop offset=".8" stopColor="#b45309" /><stop offset="1" stopColor="#78350f" /></radialGradient></defs>
        <circle cx="50" cy="50" r="46" fill="url(#gbG)" />
        <path d="M50 30 l13 9 -5 15 h-16 l-5 -15 z" fill="#92400e" opacity=".55" />
        <path d="M50 30 V12 M63 39 L80 33 M58 54 L68 70 M42 54 L32 70 M37 39 L20 33" stroke="#92400e" strokeOpacity=".45" strokeWidth="2.5" />
        <ellipse cx="36" cy="28" rx="10" ry="6" fill="#fff" opacity=".6" />
      </svg>
    </div>
  );
}
function RedCard() {
  return <div className="mx-auto aspect-[3/4] w-[30%] -rotate-12 rounded-[3px] bg-gradient-to-br from-rose-500 to-red-700 shadow-[0_4px_8px_rgba(0,0,0,.5)] ring-1 ring-white/30" />;
}

export default function TrophyShuffle({ stake, coins, onSpend, onWin, onRecord, onAddDemo, onBusy }) {
  const [n, setN] = useState(3);
  const [order, setOrder] = useState([0, 1, 2]);       // cup ids, left to right
  const [prize, setPrize] = useState(null);            // cup id hiding the golden ball
  const [phase, setPhase] = useState("idle");          // idle | reveal | shuffle | pick | result
  const [lift, setLift] = useState({}), [swap, setSwap] = useState(null), [pick, setPick] = useState(null), [res, setRes] = useState(null);
  const round = useRef(null);
  const mult = SHUFFLE_MODES[n];
  useEffect(() => { onBusy(phase !== "idle" && phase !== "result"); }, [phase]);
  useEffect(() => { if (phase === "idle" || phase === "result") { setOrder([...Array(n).keys()]); setLift({}); setRes(null); setPrize(null); setPhase("idle"); } }, [n]);

  const all = up => Object.fromEntries([...Array(n).keys()].map(i => [i, up]));
  const start = async () => {
    if (phase !== "idle" && phase !== "result") return;
    if (stake > coins) return onAddDemo();
    onSpend(stake);
    const st = stake, ids = [...Array(n).keys()];
    round.current = { stake: st, n, mult };
    // the ball is not placed yet: it goes under a random cup when the player picks (1 in n)
    setPick(null); setRes(null); setOrder(ids); setPrize(null);
    setPhase("reveal"); sfx.swish();
    await wait(1100);
    setPhase("shuffle");
    // 6-8 swaps in about two seconds; each swap is a real exchange of two cups
    const swaps = 6 + Math.floor(Math.random() * 3), step = SHUFFLE_MS / swaps;
    let cur = ids;
    for (let s = 0; s < swaps; s++) {
      const a = Math.floor(Math.random() * n); let b = Math.floor(Math.random() * (n - 1)); if (b >= a) b++;
      const next = [...cur]; [next[a], next[b]] = [next[b], next[a]]; cur = next;
      setSwap({ front: next[a], back: next[b], k: s });
      setOrder(next); sfx.swish();
      await wait(step);
    }
    setSwap(null); setPhase("pick");
  };

  const choose = async id => {
    if (phase !== "pick") return;
    const { stake: st, mult: m, n: cups } = round.current;
    const win = Math.random() < 1 / cups, others = order.filter(x => x !== id);
    const p = win ? id : others[Math.floor(Math.random() * others.length)], payout = win ? Math.round(st * m) : 0;
    setPrize(p); setPick(id); setLift({ [id]: true }); setPhase("result");
    await wait(650);
    setLift(all(true));
    if (payout) { onWin(payout); sfx.whistle(); } else sfx.lose();
    onRecord({ game: "shuffle", stake: st, score: win ? "Golden ball" : "Red card", mult: win ? m : 0, payout, at: Date.now() });
    setRes({ win, payout, mult: m, cups });
  };

  const dur = Math.min(.32, SHUFFLE_MS / 7 / 1000);
  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="font-display text-3xl font-black uppercase italic leading-none">Trophy <span className="text-amber-300">Shuffle</span></div>
            <div className="mt-1 text-xs text-slate-400">The golden ball hides under a random cup. Pick one.</div>
          </div>
          <div className="flex rounded-xl border border-white/10 bg-black/40 p-1" role="radiogroup" aria-label="Difficulty">
            {[3, 5].map(c => (
              <button key={c} role="radio" aria-checked={n === c} disabled={phase !== "idle" && phase !== "result"} onClick={() => setN(c)}
                className={`relative rounded-lg px-4 py-1.5 text-sm font-semibold disabled:cursor-not-allowed ${n === c ? "text-black" : "text-slate-300"}`}>
                {n === c && <motion.span layoutId="cupMode" className="absolute inset-0 rounded-lg bg-amber-300" />}
                <span className="relative">{c} cups · x{SHUFFLE_MODES[c]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="relative mx-auto aspect-[16/11] max-w-[720px] overflow-hidden rounded-2xl sm:aspect-[16/8]">
          {/* grass */}
          <div className="absolute inset-0 bg-[repeating-linear-gradient(90deg,#14532d_0_10%,#166534_10%_20%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_75%,rgba(255,255,255,.12),transparent_70%),linear-gradient(180deg,rgba(0,0,0,.55),transparent_45%)]" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 160 80" preserveAspectRatio="none"><g fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth=".5"><path d="M0 22 H160" /><ellipse cx="80" cy="22" rx="24" ry="7" /></g></svg>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_25%_at_50%_0%,rgba(255,255,255,.18),transparent)]" />

          {/* cups */}
          <div className="absolute inset-x-[3%] bottom-[8%] flex items-end justify-around">
            {order.map(id => {
              const up = !!lift[id], isFront = swap?.front === id, isBack = swap?.back === id;
              const canPick = phase === "pick";
              return (
                <motion.div key={id} layout transition={{ layout: { duration: dur, ease: [.45, 0, .2, 1] } }}
                  className="relative" style={{ width: n === 3 ? "24%" : "17%", zIndex: isFront ? 3 : isBack ? 1 : 2 }}>
                  {/* contents under the cup */}
                  <div className="absolute inset-x-0 bottom-[2%] flex h-[34%] items-end justify-center">
                    <AnimatePresence>{prize !== null && up && (
                      <motion.div key="c" className="w-full" initial={{ opacity: 0, scale: .6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: .15 } }}>{id === prize ? <GoldenBall /> : <RedCard />}</motion.div>
                    )}</AnimatePresence>
                  </div>
                  {/* shadow on the grass */}
                  <div className="absolute inset-x-[6%] -bottom-[4%] h-[8%] rounded-[50%] bg-black/50 blur-[3px]" />
                  <motion.button type="button" disabled={!canPick} onClick={() => choose(id)} aria-label="Cup"
                    animate={{ y: up ? "-42%" : isFront ? "6%" : isBack ? "-6%" : "0%", scale: isFront ? 1.06 : isBack ? .94 : 1 }}
                    transition={{ type: "spring", stiffness: 260, damping: 22 }}
                    whileHover={canPick ? { y: "-6%" } : undefined}
                    className={`relative block w-full ${canPick ? "cursor-pointer" : "cursor-default"}`}>
                    <Cup glow={pick === id} />
                  </motion.button>
                </motion.div>
              );
            })}
          </div>

          {/* prompts and result */}
          <AnimatePresence>
            {phase === "idle" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-[8%] text-center">
                <span className="rounded-xl border border-white/15 bg-black/60 px-4 py-2 font-display text-base font-bold uppercase tracking-[.18em] text-white">{stake > coins ? "Not enough coins" : `Start a round · ${short(stake)}`}</span>
              </motion.div>
            )}
            {phase === "reveal" && (
              <motion.div key="drop" className="pointer-events-none absolute left-1/2 top-[6%] z-0 w-[9%] -translate-x-1/2" initial={{ y: "-60%", opacity: 0 }} animate={{ y: ["-60%", "0%", "160%"], opacity: [0, 1, 0] }} transition={{ duration: 1.05, times: [0, .4, 1], ease: "easeIn" }}><GoldenBall /></motion.div>
            )}
            {phase === "pick" && (
              <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: [1, .5, 1], y: 0 }} transition={{ opacity: { repeat: Infinity, duration: 1.4 } }} exit={{ opacity: 0 }} className="pointer-events-none absolute inset-x-0 top-[8%] text-center font-display text-xl font-bold uppercase tracking-[.2em] text-amber-200">Pick a cup</motion.div>
            )}
            {res && (
              <motion.div key="res" initial={{ scale: 1.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20, delay: .2 }} className="pointer-events-none absolute inset-x-0 top-[4%] z-10 flex justify-center"><div className="rounded-2xl bg-black/70 px-5 py-2 text-center ring-1 ring-white/10 ">
                <div className={`font-display text-[clamp(28px,6vw,52px)] font-black uppercase italic leading-none ${res.win ? "text-amber-300" : "text-rose-400"}`} style={{ textShadow: res.win ? "0 0 22px #fcd34d, 3px 4px 0 #000" : "3px 4px 0 #000" }}>{res.win ? "Golden ball!" : "Red card"}</div>
                <div className="mt-1 font-display text-xl font-bold text-white" style={{ textShadow: "2px 2px 0 #000" }}>{res.win ? `+${fmt(res.payout)} coins · x${res.mult}` : "Round over"}</div>
              </div></motion.div>
            )}
          </AnimatePresence>
        </div>

        <button onClick={start} disabled={phase !== "idle" && phase !== "result"}
          className={`mx-auto mt-4 flex h-16 w-full max-w-[720px] items-center justify-center gap-2 rounded-xl font-display text-xl font-bold uppercase tracking-[.14em] disabled:opacity-50 ${stake > coins ? "border border-dashed border-amber-300/50 text-amber-200" : "bg-gradient-to-b from-amber-200 to-amber-500 text-black shadow-[0_12px_36px_-12px_#fcd34d]"}`}>
          {stake > coins ? "Not enough coins · Add demo coins" : phase === "reveal" ? "Hiding the ball…" : phase === "shuffle" ? "Shuffling…" : phase === "pick" ? "Pick a cup" : <><Play className="h-5 w-5" />{phase === "result" ? "Play again" : "Start round"} · {fmt(stake)} coins</>}
        </button>
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><TrophyIcon className="h-5 w-5 text-amber-300" />Payouts</div>
          <ul className="space-y-1.5 text-sm">
            {[3, 5].map(c => (
              <li key={c} className={`flex items-center justify-between rounded-lg px-3 py-1.5 ${n === c ? "bg-amber-300/10 ring-1 ring-amber-300/40" : "bg-white/[.03]"}`}>
                <span>{c} cups · golden ball</span><span className="font-bold text-amber-200">x{SHUFFLE_MODES[c]} · {fmt(Math.round(stake * SHUFFLE_MODES[c]))}</span>
              </li>
            ))}
            <li className="flex items-center justify-between rounded-lg bg-white/[.03] px-3 py-1.5"><span>Red card</span><span className="text-slate-500">—</span></li>
          </ul>
          <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />The golden ball goes under a random cup each round, so every pick wins 1 in {n} ({Math.round(1000 / n) / 10}%). The shuffle is just for show: following the cups doesn't change the odds.</p>
        </div>
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-[12px] leading-relaxed text-slate-400">
          Arcade coins are the same free demo currency as the rest of Z1-FUT. They have no real value, can't be bought with money and can't be cashed out.
        </div>
      </aside>
    </section>
  );
}
