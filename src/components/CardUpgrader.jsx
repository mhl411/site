// Card Upgrader Lab: stake a club card and/or coins, pick a pricier target card, and spin for it.
// Honest outcome-first round: the chance shown is the exact chance resolveGameRound uses, and the
// needle's stop position is decided before it starts spinning (see arcadeEconomy.js).
import { useMemo, useRef, useState } from "react";
import { Wand2, Coins, Shirt, Search, X, ArrowLeftRight, Sparkles, ShieldQuestion, RotateCcw } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { PlayButton, GlassButton, TopUpButton } from "./ArcadeButton.jsx";
import { CoinIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { RARITY } from "../players.js";
import { sellValue, livePool } from "../odds.js";
import { ARCADE_ECONOMY_CONFIG, resolveGameRound } from "../arcadeEconomy.js";
import DB from "../db/players.json";

const CHANCE_MIN = 0.05, CHANCE_MAX = 0.85;
const COIN_PRESETS = [10000, 25000, 50000, 100000, 250000];
const RARITY_FILTERS = [
  { id: "all", label: "All" },
  { id: "gold", label: "Gold", test: p => p.tier === "gold" },
  { id: "eliteGold", label: "Elite", test: p => p.tier === "eliteGold" },
  { id: "star", label: "TOTW/TOTS", test: p => p.tier === "star" || p.tier === "weekly" },
  { id: "icon", label: "ICON", test: p => p.tier === "legend" || p.icon },
];
const MULT_FILTERS = [
  { id: "x1.5", label: "x1.5", lo: 1.3, hi: 1.8 },
  { id: "x2", label: "x2", lo: 1.8, hi: 2.6 },
  { id: "x5", label: "x5", lo: 4, hi: 6.5 },
  { id: "x10", label: "x10", lo: 8, hi: 13 },
  { id: "icon", label: "ICON", icon: true },
];
const short = n => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : `${n}`);
const chanceColor = c => (c >= 0.5 ? "#19f5a6" : c >= 0.25 ? "#fcd34d" : "#f43f5e");

function targetCatalog() {
  const src = livePool() || DB;
  return src.map(p => ({ ...p, _price: sellValue(p) }));
}

// The radial gauge: a conic-gradient ring for the honest success/fail split (flips side with
// rollMode), plus a needle on top. The needle's final stop is decided before it starts turning.
function Gauge({ chance, rollMode, spinDeg, spinning, outcome, ready, children }) {
  const pct = Math.round(chance * 1000) / 10;
  const arcDeg = ready ? chance * 360 : 0;
  // the success arc is always the same green->gold glow (win chance is honest either way); only
  // its position flips with Roll Under/Over.
  const bg = rollMode === "under"
    ? `conic-gradient(from 0deg, #19f5a6 0deg, #fcd34d ${arcDeg}deg, #1b1230 ${arcDeg}deg 360deg)`
    : `conic-gradient(from 0deg, #1b1230 0deg ${360 - arcDeg}deg, #fcd34d ${360 - arcDeg}deg, #19f5a6 360deg)`;
  return (
    <div className="relative mx-auto grid h-56 w-56 place-items-center sm:h-64 sm:w-64">
      <div className="absolute inset-0 rounded-full opacity-60 blur-2xl" style={{ background: `radial-gradient(closest-side, ${chanceColor(chance)}55, transparent)` }} />
      <div className="absolute inset-0 rounded-full p-[10px]" style={{ background: bg }}>
        <div className="h-full w-full rounded-full bg-[#0b0914]" />
      </div>
      {/* needle */}
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div
          className="h-[46%] w-[3px] origin-bottom rounded-full bg-gradient-to-t from-fuchsia-300 via-white to-transparent"
          style={{ transform: `rotate(${spinDeg}deg)`, transition: spinning ? "transform 3.2s cubic-bezier(.11,.78,.16,1)" : "none" }}
        />
      </div>
      <div className="absolute h-3 w-3 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,.8)]" />
      <div className="relative text-center">
        <div className="font-display text-4xl font-black italic leading-none text-white sm:text-5xl" style={{ color: outcome ? (outcome === "success" ? "#19f5a6" : "#f43f5e") : undefined }}>
          {outcome === "success" ? "WON" : outcome === "fail" ? "LOST" : ready ? `${pct.toFixed(2)}%` : "—"}
        </div>
        {!outcome && <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-[.2em] text-slate-400">success chance</div>}
      </div>
      {children}
    </div>
  );
}

export default function CardUpgrader({ coins, history = [], players = [], protectedIds = [], excludeUids, onSpend, onTakeCard, onGiveCard, onRecord, onAddDemo, onBusy }) {
  const prot = useMemo(() => new Set(protectedIds), [protectedIds]);
  const excl = useMemo(() => new Set(excludeUids || []), [excludeUids]);
  const eligible = useMemo(() => players.filter(p => !prot.has(p.uid) && !excl.has(p.uid)).sort((a, b) => b.rating - a.rating), [players, prot, excl]);

  const [tab, setTab] = useState(eligible.length ? "card" : "coins");
  const [cardUid, setCardUid] = useState(null);
  const [coinSlider, setCoinSlider] = useState(0);
  const [rollMode, setRollMode] = useState("under");
  const [query, setQuery] = useState(""), [rarityF, setRarityF] = useState("all"), [multF, setMultF] = useState(null);
  const [targetPid, setTargetPid] = useState(null);
  const [spinDeg, setSpinDeg] = useState(0), [spinning, setSpinning] = useState(false), [outcome, setOutcome] = useState(null);
  const totalSpin = useRef(0);

  const inputCard = cardUid ? eligible.find(p => p.uid === cardUid) : null;
  const inputCardValue = inputCard ? sellValue(inputCard) : 0;
  const coinPart = tab === "card" ? coinSlider : coinSlider;
  const inputValue = inputCardValue + coinPart;

  const catalog = useMemo(() => targetCatalog(), []);
  const target = targetPid ? catalog.find(p => p.pid === targetPid) : null;
  const targetValue = target ? target._price : 0;

  const rawChance = inputValue > 0 && targetValue > 0 ? (inputValue / targetValue) * ARCADE_ECONOMY_CONFIG.targetRtp : 0;
  const chance = Math.max(CHANCE_MIN, Math.min(CHANCE_MAX, rawChance || 0));
  const mult = inputValue > 0 ? targetValue / inputValue : 0;

  const filtered = useMemo(() => {
    let list = catalog.filter(p => p._price > Math.max(inputValue, 1));
    if (query.trim()) { const q = query.trim().toLowerCase(); list = list.filter(p => p.name.toLowerCase().includes(q)); }
    const rf = RARITY_FILTERS.find(r => r.id === rarityF);
    if (rf?.test) list = list.filter(rf.test);
    if (multF) {
      const mf = MULT_FILTERS.find(m => m.id === multF);
      if (mf?.icon) list = list.filter(p => p.tier === "legend" || p.icon);
      else if (mf) list = list.filter(p => p._price >= inputValue * mf.lo && p._price <= inputValue * mf.hi);
    }
    return list.sort((a, b) => a._price - b._price).slice(0, 60);
  }, [catalog, query, rarityF, multF, inputValue]);

  const canStart = !spinning && target && inputValue > 0 && (tab === "coins" ? coinSlider <= coins : coinPart <= coins) && !(tab === "card" && !inputCard);
  const recent = history.filter(h => h.game === "upgrade").slice(0, 6);

  const start = async () => {
    if (!canStart) return;
    setOutcome(null);
    const card = inputCard, coinSpend = coinPart;
    if (card) onTakeCard(card.uid);
    if (coinSpend > 0) onSpend(coinSpend);
    setCardUid(null);
    onBusy?.(true);
    sfx.whistle();
    const res = await resolveGameRound("upgrade", 0, { chance });
    // pick an angle inside (success) or outside (fail) the honest zone, matching the gauge's side
    const arc = chance * 360;
    const angle = rollMode === "under"
      ? (res.success ? Math.random() * arc : arc + Math.random() * (360 - arc))
      : (res.success ? (360 - arc) + Math.random() * arc : Math.random() * (360 - arc));
    totalSpin.current += 360 * 4 + ((angle - (totalSpin.current % 360)) + 360) % 360;
    setSpinning(true);
    setSpinDeg(totalSpin.current);
    setTimeout(() => {
      setSpinning(false);
      onBusy?.(false);
      setOutcome(res.success ? "success" : "fail");
      if (res.success) {
        const { _price, ...card } = target;
        onGiveCard({ ...card, uid: `upg${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, clubOnly: true, upgraded: true });
        sfx.crowd(); sfx.fanfare(mult >= 5);
      } else sfx.lose();
      onRecord({ game: "upgrade", stake: Math.round(inputValue), score: `${target.rating} ${target.name} · ${(chance * 100).toFixed(1)}% · ${res.success ? "SUCCESS" : "FAIL"}`, mult: res.success ? mult : 0, payout: res.success ? Math.round(targetValue) : 0, at: Date.now() });
      setTargetPid(null);
    }, 3250);
  };

  return (
    <section className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)_300px] lg:items-start">
      {/* left: what you're putting in */}
      <div className="order-1 min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4">
        <div className="mb-3 font-display text-lg font-black uppercase italic text-white">Your input</div>
        <div role="radiogroup" aria-label="Input type" className="mb-3 grid grid-cols-2 rounded-xl border border-white/10 bg-black/30 p-1">
          {[["card", "Club card", Shirt], ["coins", "Coins", Coins]].map(([k, l, I]) => (
            <button key={k} role="radio" aria-checked={tab === k} onClick={() => setTab(k)}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors ${tab === k ? "bg-white text-black" : "text-slate-300 hover:text-white"}`}><I className="h-3.5 w-3.5" />{l}</button>
          ))}
        </div>
        {tab === "card" && (
          eligible.length ? (
            <div className="max-h-56 overflow-y-auto pr-1">
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 lg:grid-cols-3">
                {eligible.slice(0, 48).map(p => (
                  <button key={p.uid} onClick={() => setCardUid(cardUid === p.uid ? null : p.uid)} aria-pressed={cardUid === p.uid}
                    className={`rounded-lg p-0.5 transition ${cardUid === p.uid ? "bg-fuchsia-400/20 ring-2 ring-fuchsia-400" : "hover:bg-white/5"}`}>
                    <PlayerCard p={p} w={46} glow={false} />
                    <div className="text-center text-[9px] font-bold text-amber-200">{short(sellValue(p))}</div>
                  </button>
                ))}
              </div>
            </div>
          ) : <div className="rounded-lg border border-dashed border-white/15 px-3 py-4 text-center text-xs text-slate-500">No free club cards (not in an SBC).</div>
        )}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[.15em] text-slate-400">
            <span>{tab === "card" ? "Add coins on top" : "Coins"}</span>
            <span className="flex items-center gap-1 text-amber-200"><CoinIcon className="h-3.5 w-3.5" />{fmt(coinSlider)}</span>
          </div>
          <input type="range" min={0} max={Math.min(coins, 2000000)} step={1000} value={coinSlider} onChange={e => setCoinSlider(+e.target.value)}
            className="w-full accent-fuchsia-400" />
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {COIN_PRESETS.map(v => (
              <button key={v} onClick={() => setCoinSlider(Math.min(v, coins))} disabled={v > coins}
                className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] font-semibold text-slate-300 hover:text-white disabled:opacity-30">{short(v)}</button>
            ))}
            <button onClick={() => setCoinSlider(0)} className="rounded-md border border-white/10 bg-black/30 px-2 py-1 text-[10px] font-semibold text-slate-400 hover:text-white">Clear</button>
          </div>
        </div>
        <div className="mt-3 rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-center">
          <div className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400">Total staked</div>
          <div className="font-display text-xl font-bold text-white">{short(inputValue)}</div>
        </div>
      </div>

      {/* center: gauge + button */}
      <div className="order-2 flex min-w-0 flex-col items-center gap-4 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4 sm:p-6">
        <button onClick={() => setRollMode(m => m === "under" ? "over" : "under")} disabled={spinning}
          className="flex items-center gap-1.5 self-center rounded-full border border-white/15 bg-black/30 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300 hover:text-white disabled:opacity-40">
          <ArrowLeftRight className="h-3 w-3" />Roll {rollMode === "under" ? "Under" : "Over"}
        </button>
        <Gauge chance={chance} rollMode={rollMode} spinDeg={spinDeg} spinning={spinning} outcome={outcome} ready={!!target && inputValue > 0} />
        <div className="text-center text-xs text-slate-400">multiplier <span className="font-bold text-amber-200">x{mult ? mult.toFixed(2) : "—"}</span></div>
        {spinning ? (
          <PlayButton size="md" tone="mint" icon={Wand2} disabled label="Spinning…" hint="Deciding the result" />
        ) : !target || inputValue <= 0 ? (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-white/15 px-3 py-2 text-xs text-slate-500"><ShieldQuestion className="h-4 w-4" />Pick an input and a target card</div>
        ) : coins < coinPart ? <TopUpButton onClick={onAddDemo} size="md" /> : (
          <PlayButton size="md" tone="mint" icon={Wand2} onClick={start} disabled={!canStart} label="UPGRADE CARD" hint={outcome ? "Spin again" : "Deducts input now"} />
        )}
        {recent.length > 0 && (
          <div className="w-full">
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500"><Sparkles className="h-3 w-3" />Last attempts</div>
            <ul className="space-y-1">
              {recent.map((h, i) => (
                <li key={h.at ?? i} className={`truncate rounded-md px-2 py-1 text-[11px] ${h.payout > 0 ? "bg-neon-mint/10 text-neon-mint" : "bg-rose-500/10 text-rose-300"}`}>{h.score}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* right: target picker */}
      <div className="order-3 min-w-0 rounded-2xl border border-white/[.08] bg-[#0d1119]/90 p-4">
        <div className="mb-3 font-display text-lg font-black uppercase italic text-white">Target card</div>
        <div className="mx-auto mb-3 grid place-items-center">
          {target ? (
            <div className="relative">
              <PlayerCard p={target} w={92} glow />
              <button onClick={() => setTargetPid(null)} className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-black/80 text-slate-300 hover:text-white"><X className="h-3.5 w-3.5" /></button>
            </div>
          ) : (
            <div className="grid h-32 w-24 place-items-center rounded-xl border-2 border-dashed border-white/15 text-slate-600"><ShieldQuestion className="h-10 w-10" /></div>
          )}
        </div>
        <div className="mb-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-black/30 px-2 py-1.5">
          <Search className="h-3.5 w-3.5 text-slate-500" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search name…" className="w-full bg-transparent text-xs text-white placeholder:text-slate-600 focus:outline-none" />
        </div>
        <div className="mb-2 flex flex-wrap gap-1">
          {MULT_FILTERS.map(m => (
            <button key={m.id} onClick={() => setMultF(multF === m.id ? null : m.id)} aria-pressed={multF === m.id}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${multF === m.id ? "border-fuchsia-400 bg-fuchsia-400/20 text-white" : "border-white/10 text-slate-400 hover:text-white"}`}>{m.label}</button>
          ))}
        </div>
        <div className="mb-2 flex flex-wrap gap-1">
          {RARITY_FILTERS.map(r => (
            <button key={r.id} onClick={() => setRarityF(r.id)} aria-pressed={rarityF === r.id}
              className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${rarityF === r.id ? "border-white/40 bg-white/10 text-white" : "border-white/10 text-slate-500 hover:text-white"}`}>{r.label}</button>
          ))}
        </div>
        <div className="max-h-72 space-y-1 overflow-y-auto pr-1">
          {filtered.length === 0 && <div className="px-2 py-4 text-center text-xs text-slate-500">{inputValue > 0 ? "No cards match." : "Stake something to see prices."}</div>}
          {filtered.map(p => {
            const c = inputValue > 0 ? Math.max(CHANCE_MIN, Math.min(CHANCE_MAX, (inputValue / p._price) * ARCADE_ECONOMY_CONFIG.targetRtp)) : null;
            return (
              <button key={p.pid} onClick={() => setTargetPid(p.pid)} aria-pressed={targetPid === p.pid}
                className={`flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${targetPid === p.pid ? "border-fuchsia-400 bg-fuchsia-400/10" : "border-white/[.06] bg-white/[.02] hover:bg-white/[.05]"}`}>
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-black" style={{ background: RARITY[p.tier]?.light || "#333", color: RARITY[p.tier]?.ink || "#fff" }}>{p.rating}</span>
                <span className="min-w-0 flex-1 truncate text-xs font-semibold text-white">{p.name}</span>
                <span className="shrink-0 text-[10px] font-bold text-amber-200">{short(p._price)}</span>
                {c != null && <span className="shrink-0 text-[10px] font-bold" style={{ color: chanceColor(c) }}>{(c * 100).toFixed(0)}%</span>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
