import { useEffect, useRef, useState } from "react";
import CrossbarGame from "./CrossbarGame.jsx";
import PlinkoGame from "./PlinkoGame.jsx";
import EvolutionRush from "./EvolutionRush.jsx";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { Plus, Lock, Volume2, VolumeX, Trophy as TrophyIcon, History, Info, Play, RotateCcw, ChevronRight, LayoutGrid } from "lucide-react";
import { Ball, Goal, Trophy } from "./FootballArt.jsx";
import { CoinIcon } from "./Icons.jsx";
import PenaltyGame from "./PenaltyGame.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { ARCADE_ECONOMY_CONFIG, jackpotFactor, penaltyChance, rtpOf } from "../arcadeEconomy.js";
import { useMuted } from "../sfx.js";
import { useBank, maxStake, evoCap, logLimit } from "../bank.js";
import { useAuth } from "../auth.js";
import { isAdminView } from "../live.js";

export const STAKES = [10000, 25000, 50000, 100000, 250000];
const short = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);

function PlinkoArt({ className = "" }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      {[0, 1, 2, 3, 4].map(r => Array.from({ length: r + 2 }, (_, i) => <circle key={`${r}-${i}`} cx={40 - (r + 1) * 6 + i * 12} cy={14 + r * 11} r="2.6" fill="#e2e8f0" opacity=".85" />))}
      {[0, 1, 2, 3, 4, 5].map(i => <rect key={i} x={5 + i * 12} y="68" width="10" height="7" rx="2" fill={["#f43f5e", "#f59e0b", "#19f5a6", "#19f5a6", "#f59e0b", "#f43f5e"][i]} opacity=".85" />)}
      <circle cx="46" cy="30" r="4.5" fill="#fff" stroke="#111827" strokeWidth="1.2" />
    </svg>
  );
}
function CrossbarArt({ className = "" }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <path d="M8 66 V20 H72 V66" fill="none" stroke="#f8fafc" strokeWidth="5" strokeLinejoin="round" />
      <path d="M10 22 H70" stroke="#fcd34d" strokeWidth="2" strokeDasharray="3 3" />
      <circle cx="52" cy="20" r="7" fill="#fff" stroke="#111827" strokeWidth="1.5" /><path d="M52 15 l3 3 -1.5 4 h-3 L49 18 Z" fill="#111827" />
      {[0, 1, 2].map(i => <path key={i} d={`M${44 - i * 6} ${10 - i} l-5 -4`} stroke="#fcd34d" strokeWidth="2" strokeLinecap="round" />)}
    </svg>
  );
}

function EvoArt({ className = "" }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs><linearGradient id="evoArtG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset=".5" stopColor="#22d3ee" /><stop offset="1" stopColor="#a855f7" /></linearGradient></defs>
      <path d="M24 10h32l6 6v44l-6 6H24l-6-6V16z" fill="#0b1220" stroke="url(#evoArtG)" strokeWidth="3" />
      <path d="M44 18L32 42h9l-5 18 14-26h-9z" fill="url(#evoArtG)" />
      <path d="M8 70 L22 58 L32 64 L46 48 L58 54 L72 36" fill="none" stroke="#19f5a6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const GAMES = [
  { id: "evolution", name: "Evolution Rush", ru: "Эволюция на поле", desc: "Lock in the upgrade before offside", art: <EvoArt className="w-full" />, accent: "#22d3ee", ready: true, isNew: true },
  { id: "penalty", name: "Penalty Shootout", ru: "Серия пенальти", desc: "One shot, pick your corner", art: <div className="relative w-full"><Goal className="w-full" /><Ball className="absolute bottom-[-6%] left-1/2 w-[22%] -translate-x-1/2" /></div>, accent: "#19f5a6", ready: true },
  { id: "crossbar", name: "Crossbar Challenge", ru: "Удар в перекладину", desc: "Hit the bar, not the net", art: <CrossbarArt className="w-full" />, accent: "#fcd34d", ready: true },
  { id: "plinko", name: "Pitch Plinko", ru: "Футбольный Плинко", desc: "Drop the ball through the pegs", art: <PlinkoArt className="w-full" />, accent: "#22d3ee", ready: true },
];

const PZ = ARCADE_ECONOMY_CONFIG.penalty.zones;
const pct = x => `${(Math.round(x * 1000) / 10).toString()}%`;

// One shot per round: aim at a zone, the zone's chance decides goal or save, the zone's multiplier pays.
function PenaltyPanel({ stake, coins, onSpend, onWin, onRecord, onAddDemo, onBusy, factor = 1 }) {
  const [round, setRound] = useState(null); // { stake, f, done, zone, goal, mult, payout }
  const active = !!round && !round.done;
  useEffect(() => { onBusy(active); }, [active]);

  const start = () => {
    if (active || stake > coins) return;
    onSpend(stake);
    setRound({ stake, f: factor, done: false });
  };
  const ref = useRef(null); ref.current = round;
  const onShot = (goal, zone) => {
    const s = ref.current;
    if (!s || s.done) return;
    const mult = goal && zone ? PZ[zone].mult : 0, payout = Math.round(s.stake * mult);
    const next = { ...s, done: true, zone, goal, mult, payout };
    ref.current = next; setRound(next);
    if (payout) { onWin(payout); setTimeout(() => sfx.whistle(), 200); } else sfx.lose();
    onRecord({ game: "penalty", stake: s.stake, score: goal ? "Goal" : zone ? "Saved" : "Miss", mult, payout, at: Date.now() });
  };

  return (
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
          <div className="mb-4">
            <div className="font-display text-3xl font-black uppercase italic leading-none">Penalty <span className="text-neon-mint">Shootout</span></div>
            <div className="mt-1 text-xs text-slate-400">One shot per round. Pick a zone: the harder the corner, the bigger the multiplier and the better the keeper's chance.</div>
          </div>
          <div className="relative">
            <PenaltyGame arcade={{ active, onShot, chance: z => penaltyChance(z, round?.f ?? factor), idleText: round?.done ? null : stake > coins ? "Not enough coins" : `Start a round · ${short(stake)}` }} />
            <AnimatePresence>
              {round?.done && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 grid place-items-center rounded-2xl bg-black/60">
                  <motion.div initial={{ scale: .7, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="px-4 text-center">
                    <div className="text-xs font-semibold uppercase tracking-[.3em] text-slate-300">{round.zone ? PZ[round.zone].label : "Off target"}</div>
                    <div className={`font-display text-5xl font-black italic leading-none sm:text-6xl ${round.goal ? "text-neon-mint" : "text-white"}`}>{round.goal ? "GOAL" : round.zone ? "SAVED" : "MISS"}</div>
                    <div className={`mt-1 font-display text-xl font-bold sm:mt-2 sm:text-3xl ${round.payout ? "text-amber-300" : "text-slate-400"}`}>{round.payout ? `+${fmt(round.payout)} coins · x${round.mult}` : "No win this time"}</div>
                    <div className="mt-3 flex justify-center gap-2 sm:mt-5">
                      <button onClick={() => { setRound(null); }} className="flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-white/10"><RotateCcw className="h-4 w-4" />Close</button>
                      <button onClick={() => { setRound(null); setTimeout(start, 0); }} disabled={stake > coins} className="flex items-center gap-1.5 rounded-xl bg-neon-mint px-5 py-2.5 font-display text-lg font-bold uppercase tracking-wider text-black disabled:opacity-40"><Play className="h-4 w-4" />Again · {short(stake)}</button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {!active && !round?.done && (
            <button onClick={stake > coins ? onAddDemo : start}
              className={`mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl font-display text-xl font-bold uppercase tracking-[.14em] ${stake > coins ? "border border-dashed border-amber-300/50 text-amber-200" : "bg-neon-mint text-black shadow-[0_12px_36px_-12px_#19f5a6] hover:brightness-110"}`}>
              {stake > coins ? "Not enough coins · Add demo coins" : <><Play className="h-5 w-5" />Start round · {fmt(stake)} coins</>}
            </button>
          )}
          {active && <div className="mt-4 text-center text-sm text-slate-400">Drag a shot line into a zone and release · stake {fmt(round.stake)} coins</div>}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
            <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><TrophyIcon className="h-5 w-5 text-amber-300" />Payouts</div>
            <ul className="space-y-1.5 text-sm">
              {["top", "low", "center"].map(z => (
                <li key={z} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 ${round?.done && round.zone === z ? "bg-neon-mint/15 ring-1 ring-neon-mint/50" : "bg-white/[.03]"}`}>
                  <span>{PZ[z].label} <span className="text-slate-500">· {pct(penaltyChance(z, factor))}</span></span>
                  <span className="font-bold text-amber-200">x{PZ[z].mult.toFixed(2)} · {short(Math.round(stake * PZ[z].mult))}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />The percentage is the chance to score from that zone. A shot outside the frame is a miss. Every zone returns about {Math.round(rtpOf("penalty") * 100)}% of stakes over many rounds.</p>
          </div>
          <div className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 text-[12px] leading-relaxed text-slate-400">
            Arcade coins are the same free demo currency as the rest of Z1-FUT. They have no real value, can't be bought with money and can't be cashed out.
          </div>
        </aside>
      </section>
  );
}

export default function ArcadeHub({ coins, history = [], players = [], protectedIds = [], onTakeCard, onGiveCard, onSpend, onWin, onAddDemo, onRecord, onRace }) {
  const [stake, setStake] = useState(25000), [game, setGame] = useState(null);
  const G = GAMES.find(g => g.id === game) || null;
  // opening a game scrolls the page to the top so the game sits in the middle of the screen
  const openGame = id => { if (active) return; setGame(id); requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" })); };
  const [active, setActive] = useState(false), [muted, setMuted] = useMuted();
  // net result of this browser session (stakes out, wins in); drives the jackpot cooldown
  const [sessionNetProfit, setNet] = useState(() => { try { return +sessionStorage.getItem("pp_arcade_session_net") || 0; } catch { return 0; } });
  const bump = d => setNet(n => { const v = n + d; try { sessionStorage.setItem("pp_arcade_session_net", String(v)); } catch {} return v; });
  const factor = jackpotFactor(sessionNetProfit);
  const spend = v => { onSpend(v); bump(-v); }, win = v => { onWin(v); bump(v); };
  // Prize pool: a stake is offered only if its top win keeps the pool above the reserve (shown before the round)
  const bank = useBank(), { user } = useAuth();
  // visitors play exactly as before; the bank guard runs only in the admin's test mode
  const guard = false; // no stake limits or caps in play; the bank only keeps the books
  const limited = guard && game && game !== "evolution";
  const lim = limited ? maxStake(game, bank) : Infinity;
  const allowed = v => v <= lim;
  const paused = limited ? lim < STAKES[0] : guard && game === "evolution" && evoCap(STAKES[0], bank) < 1.1;
  useEffect(() => {
    if (!limited || active || allowed(stake)) return;
    const best = [...STAKES].reverse().find(allowed);
    logLimit({ nick: user?.nickname, game, asked: stake, allowed: best || 0, kind: "stake" });
    if (best) setStake(best);
  }, [game, lim, stake, active]);
  const bankCap = st => evoCap(st, bank);
  const onLimit = (st, cap) => logLimit({ nick: user?.nickname, game: "evolution", asked: Math.round(st * ARCADE_ECONOMY_CONFIG.evolution.cap), allowed: Math.round(st * cap), kind: "cap" });
  const panel = { stake, coins, onSpend: spend, onWin: win, onRecord, onAddDemo, onBusy: setActive, factor };

  return (
    <div className="space-y-6">
      <LayoutGroup>
      {!G ? (
        <>
      {/* top bar: balance + stake */}
      <section className="relative overflow-hidden rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(25,245,166,.18),transparent_65%)]" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-neon-mint">Arcade Hub</div>
            <h1 className="font-display text-5xl font-black uppercase italic leading-none sm:text-6xl">Football <span className="bg-gradient-to-r from-neon-mint to-cyan-300 bg-clip-text text-transparent">Arcade</span></h1>
            <p className="mt-2 max-w-xl text-sm text-slate-400">Quick skill games for demo coins. Pick a stake, it's taken from your balance when a round starts, and win bonus coins back.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-amber-300/25 bg-black/40 px-4 py-2.5">
              <CoinIcon className="h-8 w-8" />
              <div className="leading-none"><div className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Balance</div>
                <AnimatePresence mode="popLayout" initial={false}><motion.div key={coins} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} className="font-display text-2xl font-bold tabular-nums text-amber-200">{fmt(coins)}</motion.div></AnimatePresence>
              </div>
            </div>
            <button onClick={() => setMuted(!muted)} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"} title={muted ? "Sound off" : "Sound on"}
              className={`grid h-[52px] w-[52px] place-items-center rounded-xl border transition ${muted ? "border-white/10 text-slate-500 hover:text-slate-300" : "border-neon-mint/40 bg-neon-mint/10 text-neon-mint"}`}>
              {muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button onClick={onAddDemo} className="flex h-[52px] items-center gap-1.5 rounded-xl border border-dashed border-amber-300/50 px-4 text-sm font-semibold text-amber-200 hover:bg-amber-300/10"><Plus className="h-4 w-4" />Add demo coins</button>
          </div>
        </div>
        <div className="relative mt-6">
          <div className="mb-2 text-xs font-semibold uppercase tracking-[.2em] text-slate-400">Stake per round</div>
          <div className="flex flex-wrap gap-2">
            {STAKES.map(v => {
              const on = stake === v, poor = v > coins;
              return (
                <button key={v} disabled={active} onClick={() => setStake(v)}
                  className={`relative min-w-[76px] rounded-xl border px-4 py-2.5 font-display text-xl font-bold transition disabled:cursor-not-allowed ${on ? "border-neon-mint bg-neon-mint/15 text-white shadow-[0_0_20px_-6px_#19f5a6]" : "border-white/10 bg-white/[.03] text-slate-300 hover:border-white/25"} ${poor ? "opacity-45" : ""}`}>
                  {short(v)}
                  {on && <motion.span layoutId="stakeDot" className="absolute -top-1 right-2 h-2 w-2 rounded-full bg-neon-mint" />}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* game menu */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {GAMES.map(g => {
          const on = game === g.id;
          return (
            <motion.button key={g.id} layoutId={`game-${g.id}`} onClick={() => openGame(g.id)} whileHover={{ y: -3 }}
              className={`group relative overflow-hidden rounded-2xl border p-3 text-left transition disabled:opacity-50 ${on ? "bg-white/[.07]" : "border-white/[.08] bg-[#11151f]/80 hover:border-white/20"}`}
              style={on ? { borderColor: g.accent, boxShadow: `0 0 0 1px ${g.accent}55, 0 16px 40px -20px ${g.accent}` } : undefined}>
              <div className="relative mx-auto grid h-24 w-28 place-items-center">
                <div className="absolute inset-0 rounded-full opacity-40 blur-xl" style={{ background: `radial-gradient(closest-side, ${g.accent}, transparent)` }} />
                <motion.div layoutId={`art-${g.id}`} className="relative w-24">{g.art}</motion.div>
              </div>
              <div className="mt-2 font-display text-lg font-bold uppercase leading-tight">{g.name}</div>
              <div className="text-[11px] text-slate-400">{g.desc}</div>
              {g.isNew && <span className="absolute right-2 top-2 rounded-md bg-neon-mint px-1.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-black">New</span>}
              {!g.ready && <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300"><Lock className="h-3 w-3" />Soon</span>}
            </motion.button>
          );
        })}
      </section>

      {factor < 1 && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-300/30 bg-amber-300/[.07] px-4 py-3 text-sm text-amber-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>Hot streak cooldown: you are {fmt(sessionNetProfit)} coins up this session, so jackpot chances (top corners, crossbar) are {Math.round((1 - factor) * 1000) / 10}% lower. It resets when your session result drops under {short(ARCADE_ECONOMY_CONFIG.antiDrain.from)}.</span>
        </div>
      )}

        </>
      ) : (
        <>
      {/* play mode: the chosen game in the middle, the other games on a slim rail */}
      <div className="grid gap-4 lg:grid-cols-[96px_minmax(0,1fr)]">
        <nav aria-label="Games" className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:flex-col lg:self-start lg:overflow-visible lg:pb-0">
          <button onClick={() => !active && setGame(null)} disabled={active} title="All games"
            className="pressable flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-[11px] font-semibold text-slate-300 hover:text-white disabled:opacity-40 lg:flex-col lg:px-1 lg:py-2.5">
            <LayoutGrid className="h-4 w-4" />All games
          </button>
          {GAMES.map(g => {
            const on = game === g.id;
            return (
              <motion.button key={g.id} layoutId={`game-${g.id}`} onClick={() => !active && openGame(g.id)} disabled={active && !on} title={g.name} aria-current={on ? "true" : undefined}
                className={`relative flex shrink-0 items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition-colors disabled:opacity-40 lg:flex-col lg:gap-1 lg:px-1 lg:py-2 lg:text-center ${on ? "bg-white/[.07]" : "border-white/[.08] bg-[#11151f]/80 opacity-70 hover:opacity-100"}`}
                style={on ? { borderColor: g.accent, boxShadow: `0 0 0 1px ${g.accent}55, 0 10px 30px -16px ${g.accent}` } : undefined}>
                <motion.div layoutId={`art-${g.id}`} className="w-9 lg:w-12">{g.art}</motion.div>
                <span className="text-[10px] font-bold uppercase leading-tight">{g.name}</span>
              </motion.button>
            );
          })}
        </nav>
        <div className="min-w-0 space-y-3">
          {/* compact stake + balance bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/[.08] bg-[#11151f]/90 px-3 py-2">
            <span className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Stake</span>
            {STAKES.map(v => (
              <button key={v} disabled={active || !allowed(v)} onClick={() => setStake(v)} title={allowed(v) ? undefined : "Over the prize pool limit right now"}
                className={`rounded-lg border px-2.5 py-1 font-display text-base font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${!allowed(v) ? "border-white/5 text-slate-600 line-through" : stake === v ? "border-neon-mint bg-neon-mint/15 text-white" : "border-white/10 text-slate-300 hover:border-white/25"}`}>{short(v)}</button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-lg border border-amber-300/25 bg-black/40 px-2.5 py-1 font-display text-base font-bold text-amber-200"><CoinIcon className="h-4 w-4" />{fmt(coins)}</span>
              <button onClick={() => setMuted(!muted)} aria-pressed={!muted} aria-label={muted ? "Turn sound on" : "Turn sound off"} className={`grid h-8 w-8 place-items-center rounded-lg border ${muted ? "border-white/10 text-slate-500" : "border-neon-mint/40 text-neon-mint"}`}>{muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}</button>
              <button onClick={onAddDemo} aria-label="Add demo coins" title="Add demo coins" className="grid h-8 w-8 place-items-center rounded-lg border border-dashed border-amber-300/50 text-amber-200"><Plus className="h-4 w-4" /></button>
            </div>
          </div>
          {factor < 1 && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-300/30 bg-amber-300/[.07] px-4 py-3 text-sm text-amber-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>Hot streak cooldown: you are {fmt(sessionNetProfit)} coins up this session, so jackpot chances (top corners, crossbar) are {Math.round((1 - factor) * 1000) / 10}% lower. It resets when your session result drops under {short(ARCADE_ECONOMY_CONFIG.antiDrain.from)}.</span>
        </div>
      )}

          {limited && !paused && lim < STAKES[STAKES.length - 1] && (
            <div role="status" className="flex items-start gap-2 rounded-xl border border-amber-300/25 bg-amber-300/[.06] px-3 py-2 text-xs text-amber-100">
              <Info className="mt-px h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span>Prize pool limit: the top win of a round must fit in the Arcade prize pool, so stakes up to {short([...STAKES].reverse().find(allowed))} are open right now. Every round you start pays exactly what the game shows.</span>
            </div>
          )}
          <motion.div key={game} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .3 }}>
      {paused ? (
        <section role="status" className="grid place-items-center rounded-2xl border border-dashed border-amber-300/30 bg-[#0d1119]/70 px-6 py-16 text-center">
          <div className="w-24 opacity-80">{G.art}</div>
          <div className="mt-4 font-display text-3xl font-black uppercase italic">{G.name} is paused</div>
          <p className="mt-1 max-w-md text-sm text-slate-400">The Arcade prize pool is at its payout reserve, so new rounds can't be covered right now. It refills as rounds are played in the other games. Nothing was taken from your balance.</p>
        </section>
      ) : game === "evolution" ? <EvolutionRush {...panel} bankCap={guard ? bankCap : undefined} onLimit={onLimit} players={players} protectedIds={protectedIds} onTakeCard={onTakeCard} onGiveCard={onGiveCard} /> : game === "penalty" ? <PenaltyPanel {...panel} /> : game === "crossbar" ? <CrossbarGame {...panel} /> : game === "plinko" ? <PlinkoGame {...panel} /> : G.ready ? null : (
        <section className="grid place-items-center rounded-2xl border border-dashed border-white/15 bg-[#0d1119]/70 px-6 py-16 text-center">
          <div className="w-28 opacity-80">{G.art}</div>
          <div className="mt-4 font-display text-3xl font-black uppercase italic">{G.name}</div>
          <p className="mt-1 text-sm text-slate-400">{G.desc}. Coming in the next update.</p>
        </section>
      )}

          </motion.div>
        </div>
      </div>
        </>
      )}
      </LayoutGroup>

      {/* the weekly race moved to its own screen */}
      {onRace && (
        <button type="button" onClick={onRace}
          className="pressable group flex w-full items-center gap-4 rounded-2xl border border-amber-300/25 bg-gradient-to-r from-amber-300/[.12] via-transparent to-rose-500/[.08] p-4 text-left transition-colors hover:border-amber-300/50 sm:p-5">
          <TrophyIcon className="h-9 w-9 shrink-0 text-amber-300" />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-2xl font-black uppercase italic leading-none">Weekly Turnover Race</span>
            <span className="mt-1 block text-xs text-slate-400">Every stake here counts towards your weekly turnover. See the podium and the prizes.</span>
          </span>
          <ChevronRight className="h-5 w-5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1" />
        </button>
      )}

      {/* recent rounds */}
      <section className="rounded-2xl border border-white/[.08] bg-[#11151f]/90 p-5">
        <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold uppercase"><History className="h-5 w-5 text-cyan-300" />Last rounds</div>
        {history.length ? (
          <ul className="grid gap-2 sm:grid-cols-5">
            {history.filter(h => GAMES.some(g => g.id === h.game)).slice(0, 5).map(h => {
              const g = GAMES.find(x => x.id === h.game), net = h.payout - h.stake;
              return (
                <motion.li key={h.at} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-white/[.07] bg-black/30 px-3 py-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400"><span className="truncate">{g?.name}</span><span>{new Date(h.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span></div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="font-display text-2xl font-bold">{h.score}</span>
                    <span className={`text-sm font-bold ${net > 0 ? "text-neon-mint" : net === 0 ? "text-slate-300" : "text-rose-400"}`}>{net > 0 ? "+" : net === 0 ? "±" : ""}{fmt(net)}</span>
                  </div>
                  <div className="text-[11px] text-slate-500">Stake {short(h.stake)} · x{h.mult}</div>
                </motion.li>
              );
            })}
          </ul>
        ) : <p className="text-sm text-slate-500">No rounds yet. Your last 5 results will show here.</p>}
      </section>
    </div>
  );
}
