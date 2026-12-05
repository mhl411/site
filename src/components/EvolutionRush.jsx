import { memo, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Coins, Shirt, Info, RotateCcw, Flag, Lock, TrendingUp } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { CoinIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { useMedia } from "../ui/index.js";
import { RARITY } from "../players.js";
import { marketPrice } from "../sbc.js";
import DB from "../db/players.json";
import { ARCADE_ECONOMY_CONFIG, drawWhistle, evoReach, evoAt, rtpOf } from "../arcadeEconomy.js";

// Evolution Rush: a round on the training pitch.
//
// - Start with a stake of demo coins (the hub's stake) or put one of your own club cards on the
//   pitch (its market value is the stake, and the card is used up when the round starts).
// - The multiplier climbs from x1.00 (slowly at first) and the prize grows with it. The card in the
//   centre is always the most valuable card of our database whose market value fits the prize, so
//   it changes to other players as the prize climbs.
// - "Lock in upgrade" before the referee's whistle (offside) to win: take the coins, or that card
//   (Club only). Auto lock-in stops at a target multiplier for you.
// - The whistle point is drawn when the round starts (arcadeEconomy.js drawWhistle); the chances
//   shown are the real ones.
const E = ARCADE_ECONOMY_CONFIG.evolution;
const HIST_KEY = "pp_evo_hist";

// The value ladder: every database card, plus a black-gold Star of the Week version of the gold
// rares rated 85+ (one rating higher) to fill the gap between gold and Season Star prices.
const LADDER = (() => {
  const out = DB.map(p => ({ ...p }));
  DB.filter(p => p.tier === "gold" && p.rare && p.rating >= 85).forEach(p => {
    out.push({ ...p, pid: `${p.pid}-sotw`, tier: "weekly", rating: p.rating + 1, rare: true, stats: p.stats.map(([k, v]) => [k, Math.min(99, v + 1)]) });
  });
  return out.map(p => ({ ...p, value: marketPrice(p) })).sort((a, b) => a.value - b.value);
})();
// the most valuable card that fits `prize` and is worth more than `floor` (ties: the round's seed)
function cardFor(prize, seed, floor = 0) {
  let hi = -1;
  for (let i = 0; i < LADDER.length; i++) if (LADDER[i].value <= prize) hi = i; else break;
  if (hi < 0 || LADDER[hi].value <= floor) return null;
  const v = LADDER[hi].value, same = LADDER.filter(p => p.value === v);
  return same[seed % same.length];
}
const nextCard = (prize, floor = 0) => LADDER.find(p => p.value > Math.max(prize, floor)) || null;

const badgeOf = m => (m < 1.1 ? { label: "Offside", color: "#f43f5e" } : m < 2 ? { label: "Gold", color: "#fcd34d" } : m < 5 ? { label: "Weekly", color: "#facc15" } : m < 10 ? { label: "Season", color: "#22d3ee" } : { label: "Legend", color: "#fde68a" });
const loadHist = () => { try { return JSON.parse(localStorage.getItem(HIST_KEY)) || []; } catch { return []; } };
const short = n => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : `${n}`);
const pct = x => `${Math.round(x * 1000) / 10}%`;

const LiveCard = memo(function LiveCard({ p, w }) { return <PlayerCard p={p} w={w} glow />; });

// live growth chart next to the multiplier: m over time on a log scale
function GrowthChart({ pts, color, lost }) {
  const W = 150, H = 64;
  if (pts.length < 2) return <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-[150px]" aria-hidden="true"><path d={`M0 ${H - 2}H${W}`} stroke="rgba(255,255,255,.15)" strokeDasharray="3 4" /></svg>;
  const tMax = Math.max(6, pts[pts.length - 1][0]), mMax = Math.max(2, pts[pts.length - 1][1] * 1.15), lm = Math.log(mMax);
  const X = t => (t / tMax) * (W - 6), Y = m => H - 3 - (Math.log(m) / lm) * (H - 8);
  const d = pts.map(([t, m], i) => `${i ? "L" : "M"}${X(t).toFixed(1)} ${Y(m).toFixed(1)}`).join("");
  const [lt, lmv] = pts[pts.length - 1], c = lost ? "#f43f5e" : color;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-16 w-[150px] overflow-visible" aria-hidden="true">
      <defs><linearGradient id="evoArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".45" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
      {[2, 5, 10].filter(m => m < mMax).map(m => <g key={m}><path d={`M0 ${Y(m)}H${W}`} stroke="rgba(255,255,255,.12)" strokeDasharray="2 4" /><text x={W} y={Y(m) - 2} textAnchor="end" fontSize="8" fill="rgba(255,255,255,.4)">x{m}</text></g>)}
      <path d={`${d}L${X(lt)} ${H}L0 ${H}Z`} fill="url(#evoArea)" />
      <path d={d} fill="none" stroke={c} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={X(lt)} cy={Y(lmv)} r="3.5" fill={c} />
      <circle cx={X(lt)} cy={Y(lmv)} r="7" fill={c} opacity=".25" />
    </svg>
  );
}

export default function EvolutionRush({ stake, coins, players = [], protectedIds = [], bankCap, onLimit, onSpend, onWin, onRecord, onAddDemo, onBusy, onTakeCard, onGiveCard }) {
  const [mode, setMode] = useState("coins");
  const [pickUid, setPickUid] = useState(null);
  const [autoOn, setAutoOn] = useState(false), [auto, setAuto] = useState("2.00");
  const [round, setRound] = useState(null); // { base, stake, seed, whistle, start, phase: run|won|lost|done, m, choice }
  const [m, setM] = useState(1);
  const [hist, setHist] = useState(loadHist);
  const sm = useMedia("(min-width: 640px)"), cw = sm ? 138 : 92;
  const raf = useRef(0), live = useRef(null), pts = useRef([]), root = useRef(null);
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
  const elapsed = r => Math.max(0, performance.now() - r.start) / 1000;

  const finishLoss = r => {
    cancelAnimationFrame(raf.current);
    pts.current.push([elapsed(r), r.whistle]);
    const next = { ...r, phase: "lost", m: r.whistle };
    live.current = next; setRound(next); setM(r.whistle);
    setHist(h => [r.whistle, ...h].slice(0, 8));
    sfx.whistle(); setTimeout(() => sfx.lose(), 350);
    onRecord({ game: "evolution", stake: r.stake, score: `Offside x${r.whistle.toFixed(2)}`, mult: 0, payout: 0, at: Date.now() });
  };
  const lockIn = at => {
    const r = live.current; if (!r || r.phase !== "run") return;
    const mm = Math.floor((at ?? Math.max(1, evoAt(elapsed(r)))) * 100) / 100;
    if (mm >= r.whistle) { finishLoss(r); return; }
    cancelAnimationFrame(raf.current);
    const next = { ...r, phase: "won", m: mm };
    live.current = next; setRound(next); setM(mm);
    setHist(h => [r.whistle, ...h].slice(0, 8));
    sfx.crowd(); sfx.fanfare(mm >= 2.5);
  };
  const tick = () => {
    const r = live.current; if (!r || r.phase !== "run") return;
    const t = elapsed(r), now = Math.max(1, evoAt(t));
    if (r.auto && r.auto < r.whistle && now >= r.auto) { lockIn(r.auto); return; }
    if (now >= r.whistle) { finishLoss(r); return; }
    if (performance.now() >= r.start) { const a = pts.current; if (!a.length || t - a[a.length - 1][0] > 0.05) a.push([t, now]); }
    setM(now);
    raf.current = requestAnimationFrame(tick);
  };
  const start = () => {
    if (running || !canStart) return;
    let base = null, st;
    if (mode === "coins") { st = stake; onSpend(stake); }
    else { base = { ...picked, value: cardStake }; st = cardStake; onTakeCard(picked.uid); setPickUid(null); }
    const cap = bankCap ? bankCap(st) : E.cap;
    if (cap < E.cap) onLimit?.(st, cap);
    const lockAt = Math.min(autoOn ? autoVal : Infinity, cap < E.cap ? cap : Infinity);
    const r = { base, stake: st, mode, seed: Math.floor(Math.random() * 1e6), whistle: drawWhistle(), start: performance.now() + 900, auto: Number.isFinite(lockAt) ? lockAt : null, cap, phase: "run", m: 1 };
    pts.current = [[0, 1]];
    live.current = r; setRound(r); setM(1);
    sfx.whistle();
    const box = root.current?.getBoundingClientRect(); if (box && (box.top < 70 || box.bottom > innerHeight)) root.current.scrollIntoView({ behavior: "smooth", block: box.height < innerHeight - 90 ? "center" : "start" });
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(tick);
  };
  // the card at multiplier mm: the club card you entered with, until the prize buys a better one
  const cardAt = (r, mm) => {
    const prize = Math.floor(r.stake * mm), floor = r.base ? r.base.value : 0;
    return cardFor(prize, r.seed, floor) || r.base || cardFor(prize, r.seed) || LADDER[0];
  };
  const take = kind => {
    const r = live.current; if (!r || r.phase !== "won") return;
    const payout = Math.floor(r.stake * r.m);
    if (kind === "coins") { onWin(payout); sfx.coin(); }
    else {
      const { value, ...card } = cardAt(r, r.m);
      onGiveCard({ ...card, uid: `evo${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, clubOnly: true, evolved: true });
    }
    onRecord({ game: "evolution", stake: r.stake, score: `x${r.m.toFixed(2)} ${kind === "card" ? "card" : "coins"}`, mult: r.m, payout: kind === "coins" ? payout : r.stake, at: Date.now() });
    const next = { ...r, phase: "done", choice: kind };
    live.current = next; setRound(next);
  };

  // what the pitch shows
  const shownM = round ? (round.phase === "run" ? m : round.m) : 1;
  const prize = round ? Math.floor(round.stake * shownM) : mode === "coins" ? stake : cardStake;
  const preview = { stake: prize, seed: 7, base: mode === "cards" && picked ? { ...picked, value: cardStake } : null };
  const card = round ? cardAt(round, shownM) : (mode === "cards" ? (picked ? preview.base : null) : cardAt(preview, 1));
  const cardId = card ? `${card.pid || card.uid}-${card.tier}-${card.rating}` : "none";
  const cardP = useMemo(() => card, [cardId]);
  const nxt = running ? nextCard(prize, round.base?.value || 0) : null;
  const color = card ? RARITY[card.tier]?.light || "#19f5a6" : "#19f5a6";
  const heat = Math.min(1, Math.log(shownM) / Math.log(10));
  const counting = running && performance.now() < round.start;
  const trackPos = m2 => `${Math.min(100, (Math.log(m2) / Math.log(10)) * 100)}%`;
  const rate = running && !counting ? (() => { const a = pts.current; if (a.length < 3) return 0; const [t1, m1] = a[Math.max(0, a.length - 6)], [t2, m2] = a[a.length - 1]; return t2 > t1 ? (m2 - m1) / (t2 - t1) : 0; })() : 0;

  const cta = running ? (
    <button onClick={() => lockIn()} disabled={counting}
      className="evo-cta flex min-h-[92px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl bg-neon-mint px-3 py-3 text-black shadow-[0_14px_40px_-12px_#19f5a6] disabled:opacity-60">
      <span className="flex items-center gap-2 font-display text-2xl font-black uppercase leading-none tracking-[.1em]"><Lock className="h-5 w-5" />Lock in upgrade</span>
      <span className="text-[13px] font-bold">{fmt(prize)} coins</span>
      <span className="max-w-full truncate text-[11px] font-semibold opacity-75">{card ? `${RARITY[card.tier].label} ${card.rating} · ${card.name}` : ""}{round.auto ? ` · auto x${round.auto.toFixed(2)}` : ""}</span>
    </button>
  ) : !round ? (
    <button onClick={mode === "coins" && stake > coins ? onAddDemo : start} disabled={mode === "cards" && !picked}
      className={`flex min-h-[92px] w-full flex-col items-center justify-center gap-1 rounded-2xl px-3 py-3 font-display uppercase disabled:opacity-40 ${mode === "coins" && stake > coins ? "border border-dashed border-amber-300/50 text-amber-200" : "bg-neon-mint text-black shadow-[0_12px_36px_-12px_#19f5a6] hover:brightness-110"}`}>
      {mode === "coins" && stake > coins ? <span className="text-lg font-bold">Not enough coins · Add demo coins</span> : <>
        <span className="flex items-center gap-2 text-2xl font-black leading-none tracking-[.1em]"><Zap className="h-5 w-5" />Kick off</span>
        <span className="font-sans text-[12px] font-bold normal-case">{mode === "coins" ? `Stake ${fmt(stake)} coins` : picked ? `Enter ${picked.name} (${short(cardStake)})` : "Pick a card above"}</span>
      </>}
    </button>
  ) : null;

  return (
    <section ref={root} className="scroll-mt-24 grid gap-4 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      {/* left: title, last rounds, pitch */}
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="font-display text-3xl font-black uppercase italic leading-none">Evolution <span className="text-neon-mint">Rush</span></div>
          <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto" aria-label="Last rounds">
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">Last 8</span>
            {hist.length === 0 && <span className="text-[11px] text-slate-500">No rounds yet</span>}
            {hist.slice(0, 8).map((x, i) => { const b = badgeOf(x); return (
              <motion.span key={`${hist.length - i}`} initial={i === 0 ? { scale: .6, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }}
                className="shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-bold" style={{ background: `${b.color}22`, color: b.color, boxShadow: `inset 0 0 0 1px ${b.color}55` }}>
                {b.label} x{x.toFixed(2)}
              </motion.span>
            ); })}
          </div>
        </div>

        <div className="relative aspect-[16/11] w-full overflow-hidden rounded-2xl bg-[#050912] sm:aspect-[16/9]">
          {/* night stadium: floodlights, stands, pitch */}
          <div className="absolute inset-0 bg-[radial-gradient(120%_70%_at_50%_0%,#13203a,transparent_60%)]" />
          {[12, 88].map(x => (
            <div key={x} className="absolute top-0 h-full w-[38%] -translate-x-1/2 opacity-40" style={{ left: `${x}%`, background: `conic-gradient(from ${x < 50 ? 160 : 200}deg at 50% 0%, transparent 0deg, rgba(220,235,255,.18) 12deg, transparent 26deg)` }} />
          ))}
          {[12, 30, 70, 88].map(x => <div key={x} className="absolute top-[4%] h-2 w-8 -translate-x-1/2 rounded-sm bg-white/90 shadow-[0_0_24px_8px_rgba(220,235,255,.45)]" style={{ left: `${x}%` }} />)}
          <div className="absolute inset-x-0 top-[14%] h-[22%] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.05)_0_3px,transparent_3px_9px)] opacity-60" />
          <div className="absolute inset-x-0 bottom-0 top-[42%] bg-[repeating-linear-gradient(90deg,#0f3d23_0_10%,#124a2a_10%_20%)]" />
          <div className="absolute inset-x-0 bottom-0 top-[42%] bg-gradient-to-b from-black/70 via-black/20 to-black/60" />
          <div className={`absolute inset-x-[-10%] bottom-[-20%] top-[40%] rounded-[50%] ${running && !counting ? "evo-pulse" : ""}`}
            style={{ background: `radial-gradient(closest-side, ${color}, transparent)`, opacity: .12 + heat * .45 }} />
          <svg className="absolute inset-x-0 bottom-0 top-[42%] h-[58%] w-full" viewBox="0 0 160 58" preserveAspectRatio="none" aria-hidden="true">
            <g fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth=".5"><path d="M10 2H150L158 56H2Z" /><path d="M80 2V56" /><ellipse cx="80" cy="26" rx="14" ry="8" /></g>
          </svg>
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            {Array.from({ length: 16 }, (_, i) => (
              <span key={i} className="evo-spark absolute bottom-[-6%] h-1.5 w-1.5 rounded-full"
                style={{ left: `${(i * 61) % 100}%`, background: color, animationDuration: `${(running ? 4.2 - heat * 2.6 : 5) + (i % 4) * .4}s`, animationDelay: `${-(i * .37)}s`, opacity: running ? .5 + heat * .5 : .25 }} />
            ))}
          </div>

          {/* neon progress track (log scale x1 -> x10) */}
          <div className="absolute inset-x-[6%] bottom-[6%] h-2 rounded-full bg-white/10">
            <div className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#fcd34d] via-[#22d3ee] to-[#fde68a] shadow-[0_0_14px_rgba(34,211,238,.7)]" style={{ width: trackPos(shownM) }} />
            {[1.5, 2, 5, 10].map(x => <span key={x} className="absolute -top-4 -translate-x-1/2 text-[9px] font-bold uppercase tracking-wider text-white/60" style={{ left: trackPos(x) }}>x{x}</span>)}
            {round?.auto && <span className="absolute -bottom-1 h-4 w-0.5 -translate-x-1/2 bg-neon-mint" style={{ left: trackPos(round.auto) }} title="Auto lock-in" />}
          </div>

          {/* card + multiplier + growth chart */}
          <div className="absolute inset-0 flex items-center justify-center gap-[4%] px-[4%] pb-[8%]">
            <div className="relative grid shrink-0 place-items-center">
              {cardP ? (
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.div key={cardId} initial={{ rotateY: 90, scale: .9, opacity: 0 }} animate={{ rotateY: 0, scale: 1, opacity: 1 }} exit={{ rotateY: -90, opacity: 0 }} transition={{ duration: .22 }}>
                    <LiveCard p={cardP} w={cw} />
                  </motion.div>
                </AnimatePresence>
              ) : (
                <div style={{ width: cw, height: cw * 1.47 }} className="grid place-items-center rounded-2xl border-2 border-dashed border-white/15 text-center text-[11px] text-slate-500">Your card<br />appears here</div>
              )}
              {card && <div className="mt-1.5 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-bold text-amber-200"><CoinIcon className="h-3.5 w-3.5" />value {short(card.value ?? marketPrice(card))}</div>}
            </div>
            <div className="min-w-0 text-left">
              <div className="text-[10px] font-semibold uppercase tracking-[.25em] text-slate-400">{card ? RARITY[card.tier].label : "Pick a card"}</div>
              <div className="flex items-end gap-3">
                <div className={`num font-display text-[clamp(2.4rem,7vw,4.5rem)] font-black italic leading-none ${round?.phase === "lost" ? "text-rose-400" : round?.phase === "won" || round?.phase === "done" ? "text-neon-mint" : "text-white"}`}
                  style={{ textShadow: `0 0 ${10 + heat * 30}px ${color}88` }}>
                  x{shownM.toFixed(2)}
                </div>
                {running && !counting && rate > 0 && (
                  <div className="mb-2 hidden items-center gap-0.5 rounded-md bg-neon-mint/15 px-1.5 py-0.5 text-[11px] font-bold text-neon-mint sm:flex"><TrendingUp className="h-3.5 w-3.5" />+{rate.toFixed(2)}/s</div>
                )}
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-display text-xl font-bold text-amber-200 sm:text-2xl"><CoinIcon className="h-5 w-5" />{fmt(prize)}</div>
              <div className="mt-1.5 hidden sm:block"><GrowthChart pts={round ? pts.current : []} color={color} lost={round?.phase === "lost"} /></div>
              {nxt && <div className="mt-1 text-[11px] text-slate-400">Next: <b className="text-white">{nxt.rating} {nxt.name}</b> at {short(nxt.value)} (x{(nxt.value / round.stake).toFixed(2)})</div>}
            </div>
          </div>

          {counting && <div className="pointer-events-none absolute inset-x-0 top-[16%] text-center font-display text-sm font-bold uppercase tracking-[.3em] text-white/80">Kick-off…</div>}

          {/* offside */}
          <AnimatePresence>
            {round?.phase === "lost" && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center bg-rose-900/55">
                <motion.div initial={{ opacity: .9 }} animate={{ opacity: 0 }} transition={{ duration: .5 }} className="absolute inset-0 bg-rose-500/60" />
                <div className="relative flex flex-col items-center px-4 text-center">
                  <div className="flex items-end gap-3">
                    <motion.div initial={{ y: 40, rotate: -30, opacity: 0 }} animate={{ y: 0, rotate: -8, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 14 }}
                      className="h-16 w-11 rounded-md bg-gradient-to-br from-rose-500 to-rose-700 shadow-[0_0_30px_rgba(244,63,94,.8)] ring-2 ring-white/70 sm:h-20 sm:w-14" />
                    <motion.div initial={{ x: 30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: .1 }} className="text-amber-300"><Flag className="h-12 w-12 sm:h-14 sm:w-14" fill="currentColor" /></motion.div>
                  </div>
                  <div className="mt-3 font-display text-5xl font-black italic leading-none text-white sm:text-6xl">OFFSIDE!</div>
                  <div className="mt-1 text-sm text-rose-100">Whistle at x{round.whistle.toFixed(2)} · {round.mode === "cards" ? "the card is lost" : `${fmt(round.stake)} coins lost`}</div>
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
                  {round.phase === "won" ? (() => { const c = cardAt(round, round.m); return (
                    <>
                      <div className="mt-1 font-display text-2xl font-black uppercase italic text-white sm:text-4xl">Take your reward</div>
                      <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-4">
                        <button onClick={() => take("coins")} className="pressable flex flex-col items-center gap-0.5 rounded-xl bg-gold px-2 py-2 text-[#3b2300] sm:gap-1 sm:px-3 sm:py-3 shadow-[0_10px_30px_-10px_rgba(252,211,77,.8)]">
                          <span className="flex items-center gap-1.5 font-display text-lg font-black sm:text-2xl"><CoinIcon className="h-5 w-5" />{fmt(Math.floor(round.stake * round.m))}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider sm:text-[11px]">Coins to balance</span>
                        </button>
                        <button onClick={() => take("card")} className="pressable flex min-w-0 flex-col items-center gap-0.5 rounded-xl border border-neon-mint/50 bg-neon-mint/10 px-2 py-2 text-white sm:gap-1 sm:px-3 sm:py-3">
                          <span className="flex max-w-full items-center gap-1.5 truncate font-display text-lg font-black sm:text-2xl"><Shirt className="h-5 w-5 shrink-0 text-neon-mint" />{c.rating} {c.name}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-neon-mint sm:text-[11px]">{RARITY[c.tier].label} to your club</span>
                        </button>
                      </div>
                    </>
                  ); })() : (
                    <div className="mt-1 font-display text-3xl font-black uppercase italic text-white sm:text-4xl">{round.choice === "card" ? "Card sent to your club" : `+${fmt(Math.floor(round.stake * round.m))} coins`}</div>
                  )}
                  {round.phase === "done" && <div className="mt-1 text-xs text-slate-300">The whistle would have come at x{round.whistle.toFixed(2)}.</div>}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* right: the action button in the middle, settings and odds around it */}
      <div className="flex min-w-0 flex-col gap-3 lg:justify-center">
        {!round && (
          <>
            <div role="radiogroup" aria-label="Enter with" className="grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
              {[["coins", "Stake coins", Coins], ["cards", "Club card", Shirt]].map(([k, l, I]) => (
                <button key={k} role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold transition-colors ${mode === k ? "bg-white text-black" : "text-slate-300 hover:text-white"}`}><I className="h-4 w-4" />{l}</button>
              ))}
            </div>
            {mode === "cards" && (eligible.length ? (
              <div>
                <ul className="flex gap-1.5 overflow-x-auto pb-1.5">
                  {eligible.map(p => (
                    <li key={p.uid} className="shrink-0">
                      <button onClick={() => setPickUid(p.uid)} aria-pressed={pickUid === p.uid} aria-label={`${p.rating} ${p.name}, value ${short(marketPrice(p))}`} className={`rounded-lg p-0.5 transition ${pickUid === p.uid ? "bg-neon-mint/20 ring-2 ring-neon-mint" : "hover:bg-white/5"}`}>
                        <PlayerCard p={p} w={46} glow={false} />
                        <div className="text-center text-[9px] font-bold text-amber-200">{short(marketPrice(p))}</div>
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="text-[10px] leading-snug text-slate-500">Bronze, Silver or Gold. The card's value is the stake and it's used up at kick-off.</div>
              </div>
            ) : <div className="rounded-xl border border-dashed border-white/15 px-3 py-2 text-[12px] text-slate-400">No Bronze, Silver or Gold cards in your club yet.</div>)}
          </>
        )}

        {(() => { const c = round ? round.cap : bankCap ? bankCap(mode === "coins" ? stake : cardStake) : E.cap; return c < E.cap && (
          <div role="status" className="rounded-xl border border-amber-300/30 bg-amber-300/[.07] px-3 py-2 text-[12px] leading-snug text-amber-100">
            <b>Max x{c.toFixed(2)} this round</b> · prize pool limit. Reach it and the round locks in and pays x{c.toFixed(2)} automatically.
          </div>); })()}
        {cta}
        {(round?.phase === "lost" || round?.phase === "done") && (
          <button onClick={() => setRound(null)} className="flex min-h-[92px] w-full items-center justify-center gap-2 rounded-2xl bg-neon-mint px-3 font-display text-2xl font-black uppercase tracking-[.1em] text-black shadow-[0_12px_36px_-12px_#19f5a6]"><RotateCcw className="h-5 w-5" />New round</button>
        )}
        {round?.phase === "won" && <div className="rounded-2xl border border-neon-mint/30 bg-neon-mint/10 px-3 py-4 text-center text-sm font-semibold text-neon-mint">Choose coins or the card on the pitch</div>}

        <label className={`flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm text-slate-300 ${round ? "opacity-50" : ""}`}>
          <input type="checkbox" disabled={!!round} checked={autoOn} onChange={e => setAutoOn(e.target.checked)} className="h-4 w-4 accent-[#19f5a6]" />
          Auto lock-in at x
          <input type="number" inputMode="decimal" disabled={!!round} min={E.minAuto} max={E.cap} step="0.1" value={auto} onChange={e => setAuto(e.target.value)} onBlur={() => setAuto(autoVal.toFixed(2))}
            className="ml-auto w-16 rounded-md border border-white/15 bg-black/40 px-1.5 py-0.5 text-right font-bold text-white" aria-label="Auto lock-in multiplier" />
        </label>

        <div className="rounded-xl border border-white/[.08] bg-black/20 p-3">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400">Chance to reach</div>
          <ul className="grid grid-cols-3 gap-1 text-center text-[11px]">
            {[1.5, 2, 3, 5, 10, 20].map(x => (
              <li key={x} className="rounded-md bg-white/[.04] px-1 py-1"><div className="font-bold text-white">x{x}</div><div className="text-slate-400">{pct(evoReach(x))}</div></li>
            ))}
          </ul>
          <p className="mt-2 flex gap-1.5 text-[10px] leading-snug text-slate-500"><Info className="mt-px h-3 w-3 shrink-0" />Whistle drawn at kick-off: {(rtpOf("evolution")).toFixed(2)} / (1 − r), max x{E.cap}; {Math.round((1 - rtpOf("evolution")) * 100)}% of rounds are whistled at once (x1.00). Returns {Math.round(rtpOf("evolution") * 100)}% of stakes. The card shown is the best card in our database the prize can buy; won cards are Club only. Demo coins only.</p>
        </div>
      </div>
    </section>
  );
}
