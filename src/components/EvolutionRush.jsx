import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Zap, Coins, Shirt, Info, RotateCcw, Flag, Timer, Lock } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { CoinIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { useMedia } from "../ui/index.js";
import { makePlayer, stats, RARITY } from "../players.js";
import { marketPrice } from "../sbc.js";
import { ARCADE_ECONOMY_CONFIG, drawWhistle, evoReach, evoAt } from "../arcadeEconomy.js";

// Evolution Rush: an evolution round on the training pitch.
//
// - Start with a stake of demo coins (the hub's stake) or put one of your own club cards on the
//   pitch (its market value is the stake, and the card is used up when the round starts).
// - The multiplier climbs from x1.00 and the card evolves live: Gold Rare -> Star of the Week ->
//   Season Star -> Legend, with OVR and the coin prize counting up.
// - "Lock in upgrade" before the referee's whistle (offside) to win: take the coins, or send the
//   evolved card to your club (Club only). Auto lock-in stops at a target multiplier for you.
// - The whistle point is drawn when the round starts (arcadeEconomy.js drawWhistle); the chances
//   in the side panel are the real ones.
const E = ARCADE_ECONOMY_CONFIG.evolution;
const HIST_KEY = "pp_evo_hist";

// stage of the evolution for a multiplier
const STAGES = [
  { from: 1.1, to: 1.5, tier: "gold", lo: 82, hi: 84, name: "Gold Rare", short: "Gold", color: "#fcd34d" },
  { from: 1.5, to: 2.5, tier: "weekly", lo: 87, hi: 89, name: "Star of the Week", short: "Weekly", color: "#facc15" },
  { from: 2.5, to: 5, tier: "star", lo: 92, hi: 94, name: "Season Star", short: "Season", color: "#22d3ee" },
  { from: 5, to: 20, tier: "legend", lo: 96, hi: 98, name: "Legend", short: "Legend", color: "#f5e6b8" },
];
const stageOf = m => { for (let i = STAGES.length - 1; i >= 0; i--) if (m >= STAGES[i].from) return i; return -1; };
function ratingAt(m, base) {
  const i = stageOf(m); if (i < 0) return base.rating;
  const st = STAGES[i], k = Math.min(1, Math.log(m / st.from) / Math.log(st.to / st.from));
  return Math.max(base.rating, Math.round(st.lo + (st.hi - st.lo) * k));
}
// the base card evolved to multiplier m (same player, new tier and rating)
function evolve(base, m) {
  const i = stageOf(m); if (i < 0) return base;
  const rating = ratingAt(m, base);
  return { ...base, tier: STAGES[i].tier, rating, rare: true, stats: (base.stats || stats(base.pos, base.rating)).map(([k, v]) => [k, Math.min(99, v + (rating - base.rating))]) };
}
const badgeOf = m => (m < 1.1 ? { label: "Offside", color: "#f43f5e" } : m < 1.5 ? { label: "Gold", color: "#fcd34d" } : m < 2.5 ? { label: "Weekly", color: "#facc15" } : m < 5 ? { label: "Season", color: "#22d3ee" } : { label: "Legend", color: "#fde68a" });
const loadHist = () => { try { return JSON.parse(localStorage.getItem(HIST_KEY)) || []; } catch { return []; } };
const short = n => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : `${n}`);
const pct = x => `${Math.round(x * 1000) / 10}%`;

const LiveCard = memo(function LiveCard({ p, w }) { return <PlayerCard p={p} w={w} glow />; });

export default function EvolutionRush({ stake, coins, players = [], protectedIds = [], onSpend, onWin, onRecord, onAddDemo, onBusy, onTakeCard, onGiveCard }) {
  const [mode, setMode] = useState("coins");
  const [pickUid, setPickUid] = useState(null);
  const [autoOn, setAutoOn] = useState(false), [auto, setAuto] = useState("2.00");
  const [round, setRound] = useState(null); // { base, stake, whistle, start, phase: run|won|lost|done, m, choice }
  const [m, setM] = useState(1);
  const [hist, setHist] = useState(loadHist);
  const sm = useMedia("(min-width: 640px)"), cw = sm ? 150 : 96;
  const raf = useRef(0), live = useRef(null);
  live.current = round;

  const prot = useMemo(() => new Set(protectedIds), [protectedIds]);
  const eligible = useMemo(() => players.filter(p => ["bronze", "silver", "gold"].includes(p.tier) && !prot.has(p.uid)).sort((a, b) => b.rating - a.rating).slice(0, 40), [players, prot]);
  const picked = eligible.find(p => p.uid === pickUid) || null;
  const cardStake = picked ? marketPrice(picked) : 0;
  const running = round?.phase === "run";
  useEffect(() => { onBusy?.(!!round && round.phase !== "done"); }, [round?.phase]);
  useEffect(() => { try { localStorage.setItem(HIST_KEY, JSON.stringify(hist.slice(0, 8))); } catch {} }, [hist]);
  useEffect(() => () => {
    cancelAnimationFrame(raf.current);
    // leaving the page with a won round still open: take the coins
    const r = live.current; if (r?.phase === "won") onWin(Math.floor(r.stake * r.m));
  }, []);

  const autoVal = Math.max(E.minAuto, Math.min(E.cap, parseFloat(auto) || 0));
  const canStart = mode === "coins" ? stake <= coins : !!picked;

  const finishLoss = r => {
    cancelAnimationFrame(raf.current);
    const next = { ...r, phase: "lost", m: r.whistle };
    live.current = next; setRound(next); setM(r.whistle);
    setHist(h => [r.whistle, ...h].slice(0, 8));
    sfx.whistle(); setTimeout(() => sfx.lose(), 350);
    onRecord({ game: "evolution", stake: r.stake, score: `Offside x${r.whistle.toFixed(2)}`, mult: 0, payout: 0, at: Date.now() });
  };
  const lockIn = (at) => {
    const r = live.current; if (!r || r.phase !== "run") return;
    const mm = Math.floor((at ?? Math.max(1, evoAt(Math.max(0, performance.now() - r.start) / 1000))) * 100) / 100;
    if (mm >= r.whistle) { finishLoss(r); return; }
    cancelAnimationFrame(raf.current);
    const next = { ...r, phase: "won", m: mm };
    live.current = next; setRound(next); setM(mm);
    setHist(h => [r.whistle, ...h].slice(0, 8));
    sfx.crowd(); sfx.fanfare(mm >= 2.5);
  };
  const tick = () => {
    const r = live.current; if (!r || r.phase !== "run") return;
    const now = Math.max(1, evoAt(Math.max(0, performance.now() - r.start) / 1000));
    if (r.auto && r.auto < r.whistle && now >= r.auto) { lockIn(r.auto); return; }
    if (now >= r.whistle) { finishLoss(r); return; }
    setM(now);
    raf.current = requestAnimationFrame(tick);
  };
  const start = () => {
    if (running || !canStart) return;
    let base, st;
    if (mode === "coins") { base = makePlayer("gold", 78, 78); st = stake; onSpend(stake); }
    else { base = picked; st = cardStake; onTakeCard(picked.uid); setPickUid(null); }
    const r = { base, stake: st, mode, whistle: drawWhistle(), start: performance.now() + 900, auto: autoOn ? autoVal : null, phase: "run", m: 1 };
    live.current = r; setRound(r); setM(1);
    sfx.whistle();
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(tick);
  };
  const take = kind => {
    const r = live.current; if (!r || r.phase !== "won") return;
    const payout = Math.floor(r.stake * r.m);
    if (kind === "coins") { onWin(payout); sfx.coin(); }
    else {
      const card = { ...evolve(r.base, r.m), uid: `evo${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, clubOnly: true, evolved: true };
      card.stats = card.stats || stats(card.pos, card.rating);
      onGiveCard(card);
    }
    onRecord({ game: "evolution", stake: r.stake, score: `x${r.m.toFixed(2)} ${kind === "card" ? "card" : "coins"}`, mult: r.m, payout: kind === "coins" ? payout : r.stake, at: Date.now() });
    const next = { ...r, phase: "done", choice: kind };
    live.current = next; setRound(next);
  };

  // what the pitch shows
  const base = round?.base || (mode === "cards" && picked) || null;
  const shownM = round ? (round.phase === "run" ? m : round.m) : 1;
  const evolved = base ? evolve(base, shownM) : null;
  const cardKey = evolved ? `${evolved.tier}-${evolved.rating}` : "none";
  const cardP = useMemo(() => evolved, [cardKey, base?.uid]);
  const si = stageOf(shownM), stage = STAGES[si];
  const heat = Math.min(1, Math.log(shownM) / Math.log(10));
  const prize = round ? Math.floor(round.stake * shownM) : 0;
  const counting = round && round.phase === "run" && performance.now() < round.start;
  const trackPos = m2 => `${Math.min(100, (Math.log(m2) / Math.log(10)) * 100)}%`;

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="font-display text-3xl font-black uppercase italic leading-none">Evolution <span className="text-neon-mint">Rush</span></div>
            <div className="mt-1 text-xs text-slate-400">An evolution round on the training pitch. Lock in the upgrade before the referee blows for offside.</div>
          </div>
        </div>

        {/* last 8 whistles */}
        <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1" aria-label="Last rounds">
          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">Last 8</span>
          {hist.length === 0 && <span className="text-[11px] text-slate-500">No rounds yet</span>}
          {hist.slice(0, 8).map((x, i) => { const b = badgeOf(x); return (
            <motion.span key={`${hist.length - i}`} initial={i === 0 ? { scale: .6, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }}
              className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold" style={{ background: `${b.color}22`, color: b.color, boxShadow: `inset 0 0 0 1px ${b.color}55` }}>
              {b.label} x{x.toFixed(2)}
            </motion.span>
          ); })}
        </div>

        {/* the pitch */}
        <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#050912] sm:aspect-[16/9]" style={{ "--heat": heat }}>
          {/* night stadium: floodlights, stands, pitch */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,#13203a,transparent_60%)]" />
          {[12, 88].map(x => (
            <div key={x} className="absolute top-0 h-full w-[38%] -translate-x-1/2 opacity-40" style={{ left: `${x}%`, background: `conic-gradient(from ${x < 50 ? 160 : 200}deg at 50% 0%, transparent 0deg, rgba(220,235,255,.18) 12deg, transparent 26deg)` }} />
          ))}
          {[12, 30, 70, 88].map(x => <div key={x} className="absolute top-[4%] h-2 w-8 -translate-x-1/2 rounded-sm bg-white/90 shadow-[0_0_24px_8px_rgba(220,235,255,.45)]" style={{ left: `${x}%` }} />)}
          <div className="absolute inset-x-0 top-[14%] h-[22%] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.05)_0_3px,transparent_3px_9px)] opacity-60" />
          <div className="absolute inset-x-0 bottom-0 top-[42%] bg-[repeating-linear-gradient(90deg,#0f3d23_0_10%,#124a2a_10%_20%)]" />
          <div className="absolute inset-x-0 bottom-0 top-[42%] bg-gradient-to-b from-black/70 via-black/20 to-black/60" />
          {/* pitch glow that builds with the multiplier */}
          <div className={`absolute inset-x-[-10%] bottom-[-20%] top-[40%] rounded-[50%] ${running && !counting ? "evo-pulse" : ""}`}
            style={{ background: `radial-gradient(closest-side, ${stage?.color || "#19f5a6"}, transparent)`, opacity: .12 + heat * .45 }} />
          <svg className="absolute inset-x-0 bottom-0 top-[42%] h-[58%] w-full" viewBox="0 0 160 58" preserveAspectRatio="none" aria-hidden="true">
            <g fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".5"><path d="M10 2H150L158 56H2Z" /><path d="M80 2V56" /><ellipse cx="80" cy="26" rx="14" ry="8" /></g>
          </svg>
          {/* particles: faster as the round heats up */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} className="evo-spark absolute bottom-[-6%] h-1.5 w-1.5 rounded-full"
                style={{ left: `${(i * 61) % 100}%`, background: stage?.color || "#19f5a6", animationDuration: `${(running ? 4.2 - (si + 1) * .8 : 5) + (i % 4) * .4}s`, animationDelay: `${-(i * .37)}s`, opacity: running ? .5 + heat * .5 : .25 }} />
            ))}
          </div>

          {/* neon progress track (log scale x1 -> x10) */}
          <div className="absolute inset-x-[6%] bottom-[6%] h-2 rounded-full bg-white/10">
            <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#fcd34d] via-[#22d3ee] to-[#fde68a] shadow-[0_0_14px_rgba(34,211,238,.7)]" style={{ width: trackPos(shownM) }} />
            {STAGES.map(st => <span key={st.tier} className="absolute -top-4 -translate-x-1/2 text-[9px] font-bold uppercase tracking-wider" style={{ left: trackPos(st.from), color: st.color }}>x{st.from}</span>)}
            {round?.auto && <span className="absolute -bottom-1 h-4 w-0.5 -translate-x-1/2 bg-neon-mint" style={{ left: trackPos(round.auto) }} title="Auto lock-in" />}
          </div>

          {/* card + multiplier */}
          <div className="absolute inset-0 flex items-center justify-center gap-[4%] px-[4%] pb-[8%]">
            <div className="relative grid place-items-center">
              {cardP ? (
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div key={cardP.tier} initial={{ rotateY: 90, scale: .9, opacity: 0 }} animate={{ rotateY: 0, scale: 1, opacity: 1 }} exit={{ rotateY: -90, opacity: 0 }} transition={{ duration: .28 }}>
                    <motion.div key={cardP.rating} initial={{ scale: 1.06 }} animate={{ scale: 1 }} transition={{ duration: .2 }}>
                      <LiveCard p={cardP} w={cw} />
                    </motion.div>
                  </motion.div>
                </AnimatePresence>
              ) : (
                <div style={{ width: cw, height: cw * 1.47 }} className="grid place-items-center rounded-2xl border-2 border-dashed border-white/15 text-center text-[11px] text-slate-500">Your card<br />appears here</div>
              )}
            </div>
            <div className="min-w-0 text-left">
              <div className="text-[10px] font-semibold uppercase tracking-[.25em] text-slate-400">{round ? (stage ? stage.name : "Base card") : mode === "coins" ? "Starts as Gold 78" : picked ? "Base card" : "Pick a card"}</div>
              <div className={`num font-display text-[clamp(2.6rem,8vw,4.75rem)] font-black italic leading-none ${round?.phase === "lost" ? "text-rose-400" : round?.phase === "won" || round?.phase === "done" ? "text-neon-mint" : "text-white"}`}
                style={{ textShadow: `0 0 ${10 + heat * 30}px ${stage?.color || "#19f5a6"}88` }}>
                x{shownM.toFixed(2)}
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-display text-xl font-bold text-amber-200 sm:text-2xl"><CoinIcon className="h-5 w-5" />{round ? fmt(prize) : fmt(mode === "coins" ? stake : cardStake)}</div>
              {evolved && <div className="mt-1 text-[11px] text-slate-400">{RARITY[evolved.tier].label} · OVR <b className="text-white">{evolved.rating}</b></div>}
            </div>
          </div>

          {/* kick-off countdown */}
          {counting && <div className="pointer-events-none absolute inset-x-0 top-[16%] text-center font-display text-sm font-bold uppercase tracking-[.3em] text-white/80">Kick-off…</div>}

          {/* offside */}
          <AnimatePresence>
            {round?.phase === "lost" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center bg-rose-700/35">
                <motion.div initial={{ opacity: .9 }} animate={{ opacity: 0 }} transition={{ duration: .5 }} className="absolute inset-0 bg-rose-500/60" />
                <div className="relative flex flex-col items-center px-4 text-center">
                  <div className="flex items-end gap-3">
                    <motion.div initial={{ y: 40, rotate: -30, opacity: 0 }} animate={{ y: 0, rotate: -8, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}
                      className="h-20 w-14 rounded-md bg-gradient-to-br from-rose-500 to-rose-700 shadow-[0_0_30px_rgba(244,63,94,.8)] ring-2 ring-white/70" />
                    <motion.div initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: .1 }} className="text-amber-300"><Flag className="h-14 w-14" fill="currentColor" /></motion.div>
                  </div>
                  <div className="mt-3 font-display text-5xl font-black italic leading-none text-white sm:text-6xl">OFFSIDE!</div>
                  <div className="mt-1 text-sm text-rose-100">Whistle at x{round.whistle.toFixed(2)} · {round.mode === "cards" ? "the card is lost" : `${fmt(round.stake)} coins lost`}</div>
                  <button onClick={() => setRound(null)} className="mt-4 flex items-center gap-1.5 rounded-xl border border-white/25 bg-black/40 px-4 py-2 text-sm font-semibold text-white hover:bg-black/60"><RotateCcw className="h-4 w-4" />New round</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* locked in: coins or card */}
          <AnimatePresence>
            {(round?.phase === "won" || round?.phase === "done") && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center bg-black/65 px-4">
                <motion.div initial={{ scale: .85, y: 16 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="w-full max-w-md text-center">
                  <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-neon-mint">Upgrade locked in · x{round.m.toFixed(2)}</div>
                  {round.phase === "won" ? (
                    <>
                      <div className="mt-1 font-display text-3xl font-black uppercase italic text-white sm:text-4xl">Take your reward</div>
                      <div className="mt-4 grid gap-2 sm:grid-cols-2">
                        <button onClick={() => take("coins")} className="pressable flex flex-col items-center gap-1 rounded-xl bg-gold px-3 py-3 text-[#3b2300] shadow-[0_10px_30px_-10px_rgba(252,211,77,.8)]">
                          <span className="flex items-center gap-1.5 font-display text-2xl font-black"><CoinIcon className="h-5 w-5" />{fmt(Math.floor(round.stake * round.m))}</span>
                          <span className="text-[11px] font-bold uppercase tracking-wider">Coins to balance</span>
                        </button>
                        <button onClick={() => take("card")} className="pressable flex flex-col items-center gap-1 rounded-xl border border-neon-mint/50 bg-neon-mint/10 px-3 py-3 text-white">
                          <span className="flex items-center gap-1.5 font-display text-2xl font-black"><Shirt className="h-5 w-5 text-neon-mint" />{evolve(round.base, round.m).rating} {STAGES[stageOf(round.m)]?.short || "Base"}</span>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-neon-mint">Card to your club · Club only</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="mt-1 font-display text-3xl font-black uppercase italic text-white sm:text-4xl">{round.choice === "card" ? "Card sent to your club" : `+${fmt(Math.floor(round.stake * round.m))} coins`}</div>
                      <div className="mt-1 text-xs text-slate-300">The whistle would have come at x{round.whistle.toFixed(2)}.</div>
                      <button onClick={() => setRound(null)} className="mx-auto mt-4 flex items-center gap-1.5 rounded-xl bg-neon-mint px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-black"><Play className="h-4 w-4" />New round</button>
                    </>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* controls */}
        {running ? (
          <button onClick={() => lockIn()} disabled={counting}
            className="evo-cta mt-4 flex min-h-[64px] w-full flex-col items-center justify-center rounded-xl bg-neon-mint px-4 py-2 text-black shadow-[0_14px_40px_-12px_#19f5a6] disabled:opacity-60">
            <span className="flex items-center gap-2 font-display text-xl font-black uppercase tracking-[.12em] sm:text-2xl"><Lock className="h-5 w-5" />Lock in upgrade</span>
            <span className="text-[12px] font-bold">{fmt(prize)} coins / {evolved ? `${RARITY[evolved.tier].label} ${evolved.rating}` : ""}{round.auto ? ` · auto at x${round.auto.toFixed(2)}` : ""}</span>
          </button>
        ) : !round && (
          <div className="mt-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label="Enter with" className="flex rounded-xl border border-white/10 bg-black/30 p-1">
                {[["coins", "Stake coins", Coins], ["cards", "Card from Club", Shirt]].map(([k, l, I]) => (
                  <button key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${mode === k ? "bg-white text-black" : "text-slate-300 hover:text-white"}`}><I className="h-4 w-4" />{l}</button>
                ))}
              </div>
              <label className="ml-auto flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-1.5 text-sm text-slate-300">
                <input type="checkbox" checked={autoOn} onChange={e => setAutoOn(e.target.checked)} className="h-4 w-4 accent-[#19f5a6]" />
                Auto lock-in at x
                <input type="number" inputMode="decimal" min={E.minAuto} max={E.cap} step="0.1" value={auto} onChange={e => setAuto(e.target.value)} onBlur={() => setAuto(autoVal.toFixed(2))}
                  className="w-16 rounded-md border border-white/15 bg-black/40 px-1.5 py-0.5 text-right font-bold text-white" aria-label="Auto lock-in multiplier" />
              </label>
            </div>
            {mode === "cards" && (
              eligible.length ? (
                <div>
                  <div className="mb-1.5 text-[11px] text-slate-400">Pick a Bronze, Silver or Gold card. Its market value is the stake, and it is used up when the round starts. Protected cards are hidden.</div>
                  <ul className="flex gap-2 overflow-x-auto pb-2">
                    {eligible.map(p => (
                      <li key={p.uid} className="shrink-0">
                        <button onClick={() => setPickUid(p.uid)} aria-pressed={pickUid === p.uid} className={`rounded-xl p-1 transition ${pickUid === p.uid ? "bg-neon-mint/20 ring-2 ring-neon-mint" : "hover:bg-white/5"}`}>
                          <PlayerCard p={p} w={62} glow={false} />
                          <div className="mt-0.5 text-center text-[10px] font-bold text-amber-200">{short(marketPrice(p))}</div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : <div className="rounded-xl border border-dashed border-white/15 px-4 py-3 text-sm text-slate-400">No Bronze, Silver or Gold cards in your club yet. Open a pack first, or play with coins.</div>
            )}
            <button onClick={mode === "coins" && stake > coins ? onAddDemo : start} disabled={mode === "cards" && !picked}
              className={`flex h-14 w-full items-center justify-center gap-2 rounded-xl font-display text-xl font-bold uppercase tracking-[.14em] disabled:opacity-40 ${mode === "coins" && stake > coins ? "border border-dashed border-amber-300/50 text-amber-200" : "bg-neon-mint text-black shadow-[0_12px_36px_-12px_#19f5a6] hover:brightness-110"}`}>
              {mode === "coins" && stake > coins ? "Not enough coins · Add demo coins" : <><Zap className="h-5 w-5" />Start evolution round · {mode === "coins" ? `${fmt(stake)} coins` : picked ? `${picked.name} (${short(cardStake)})` : "pick a card"}</>}
            </button>
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><Timer className="h-5 w-5 text-neon-mint" />Evolution path</div>
          <ul className="space-y-1.5 text-sm">
            {STAGES.map((st, i) => (
              <li key={st.tier} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 ${si === i && round ? "ring-1" : ""}`} style={{ background: `${st.color}12`, ...(si === i && round ? { boxShadow: `inset 0 0 0 1px ${st.color}` } : {}) }}>
                <span><b style={{ color: st.color }}>{st.name}</b> <span className="text-slate-500">· {st.lo}–{st.hi}</span></span>
                <span className="text-[12px] text-slate-300">from x{st.from.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 mb-1.5 text-[11px] font-semibold uppercase tracking-[.18em] text-slate-400">Chance to reach</div>
          <ul className="grid grid-cols-3 gap-1.5 text-center text-[12px]">
            {[1.5, 2, 2.5, 5, 10, 20].map(x => (
              <li key={x} className="rounded-lg bg-white/[.04] px-1 py-1.5"><div className="font-bold text-white">x{x}</div><div className="text-slate-400">{pct(evoReach(x))}</div></li>
            ))}
          </ul>
          <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />The whistle point is drawn when the round starts. {Math.round(E.instant * 100)}% of rounds are whistled at once (x1.00–x{E.instantMax.toFixed(2)}); the rest follow 1 / (1 − r), capped at x{E.cap}. Any lock-in target returns {Math.round(ARCADE_ECONOMY_CONFIG.targetRtp * 100)}% of stakes over many rounds.</p>
        </div>
        <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-[12px] leading-relaxed text-slate-400">
          Evolved cards join your club as Club only (they can't be quick sold). Coins are free demo currency with no real value and can't be cashed out.
        </div>
      </aside>
    </section>
  );
}
