// Admin panel: Pack Builder / Player Odds — an exact, per-player drop chance for every
// database card, pack by pack. Reuses the same generator (odds.js's weighted/poolFor/openPack)
// as every other drop table: once a pack has any active ("p:<pid>") entry here, its SLOTS are
// built purely from this matrix (see live.js's slotsFromPlayerOdds), so what this screen shows
// is exactly what the pack draws and exactly what the store's own "Pack probabilities" modal
// reports back (grouped into bands — see odds.js's packOddsDisplay).
import { useEffect, useMemo, useState } from "react";
import { Target, Search, RotateCcw, Shuffle, Eraser, PlayCircle, ArrowRightLeft, Trash2 } from "lucide-react";
import { PACKS } from "../data.js";
import DB from "../db/players.json";
import { packEV, sellValue, simulateOpenings, rarityBucketOf, SLOTS } from "../odds.js";
import { slotsFromPlayerOdds } from "../live.js";
import { Panel, Field, Btn, Select, Text, Num, Pill, fmtK } from "./kit.jsx";

const BUCKET_LABEL = { bronze: "Bronze", bronzeRare: "Bronze (rare)", silver: "Silver", silverRare: "Silver (rare)", gold: "Gold", rareGold: "Gold (rare)", eliteGold: "Elite Gold", weekly: "Star of the Week", legend: "Legend", icon: "Icon" };

const RARITY_FILTERS = [["all", "All"], ["silver", "Silver / Bronze"], ["gold", "Gold"], ["eliteGold", "Elite Gold"], ["star", "Star of the Week"], ["icon", "Icon"]];
const POS_GROUPS = { GK: ["GK"], DEF: ["CB", "LB", "RB"], MID: ["CDM", "CM", "CAM"], ATT: ["LW", "RW", "ST"] };
const rarityOf = p => (p.icon || p.tier === "legend" ? "icon" : p.tier === "weekly" ? "star" : p.tier);
const RARITY_COLOR = { bronze: "#c06a33", silver: "#94a3b8", gold: "#fcd34d", eliteGold: "#ffd84d", star: "#22d3ee", icon: "#eab308" };
const RARITY_LABEL = { bronze: "Bronze", silver: "Silver", gold: "Gold", eliteGold: "Elite Gold", star: "Star of the Week", icon: "Icon" };

export default function PlayerDropMatrix({ L, save }) {
  const shop = useMemo(() => PACKS.filter(p => !p.hidden), []);
  const [packId, setPackId] = useState(shop[0]?.id);
  const pack = PACKS.find(x => x.id === packId) || shop[0];
  const custom = pack?.custom ? L.customPacks.find(x => x.id === pack.id) : null;
  const odds = (custom ? custom.playerOdds : L.packs[pack?.id]?.playerOdds) || {};
  const n = pack?.items || 1;

  const [q, setQ] = useState(""), [rarity, setRarity] = useState("all"), [posf, setPosf] = useState("all"), [activeOnly, setActiveOnly] = useState(false);
  // The database has grown well past a couple hundred players, so rendering every filtered row
  // at once got noticeably heavier each time a slider moved. Shown in pages of 30 instead, with
  // a "Show more" button for the rest; resets whenever a filter narrows the list.
  const PAGE = 30;
  const [shown, setShown] = useState(PAGE);
  const [sim, setSim] = useState(null), [simBusy, setSimBusy] = useState(false);
  const [moveTarget, setMoveTarget] = useState(shop[0]?.id);
  useEffect(() => setSim(null), [packId]);

  const setOdds = next => {
    if (!pack) return;
    if (custom) save(c => ({ ...c, customPacks: c.customPacks.map(x => (x.id === pack.id ? { ...x, playerOdds: next } : x)) }));
    else save(c => ({ ...c, packs: { ...c.packs, [pack.id]: { ...(c.packs[pack.id] || {}), playerOdds: next } } }));
  };
  const setOne = (pid, pct) => { const next = { ...odds }; if (pct > 0) next[pid] = pct; else delete next[pid]; setOdds(next); };
  const setSell = (pid, v) => save(c => ({ ...c, sellOverrides: { ...(c.sellOverrides || {}), [pid]: v } }));

  const sum = +Object.values(odds).reduce((a, v) => a + (+v || 0), 0).toFixed(2);
  const activeCount = Object.values(odds).filter(v => +v > 0).length;
  const slots = useMemo(() => slotsFromPlayerOdds(odds, n), [odds, n]);
  const ev = useMemo(() => (activeCount ? packEV(slots, { pick: !!pack?.pick }) : 0), [slots, activeCount, pack]);
  const rtp = pack?.coins > 0 && activeCount ? +(100 * ev / pack.coins).toFixed(1) : null;

  const runSim = () => {
    setSimBusy(true);
    // Simulate the REAL draw: this pack's own matrix only once it has active entries, otherwise
    // its built-in bucket drop rates (SLOTS[id], kept live by live.js) — never an empty matrix.
    const realSlots = activeCount ? slots : SLOTS[pack.id];
    setTimeout(() => {
      const r = simulateOpenings(realSlots, { pick: !!pack.pick, price: pack.coins, trials: 1000 });
      setSim(r); setSimBusy(false);
    }, 20);
  };
  // Move/copy a player's chance into another pack's own matrix, at the same %. Move also
  // clears it from this pack; the player's general database entry is never touched either way.
  const setOddsFor = (targetPackId, next) => {
    const targetPack = PACKS.find(x => x.id === targetPackId);
    const targetCustom = targetPack?.custom ? L.customPacks.find(x => x.id === targetPackId) : null;
    if (targetCustom) save(c => ({ ...c, customPacks: c.customPacks.map(x => (x.id === targetPackId ? { ...x, playerOdds: next } : x)) }));
    else save(c => ({ ...c, packs: { ...c.packs, [targetPackId]: { ...(c.packs[targetPackId] || {}), playerOdds: next } } }));
  };
  const moveOrCopy = (pid, mode) => {
    if (!moveTarget || moveTarget === pack.id) return;
    const targetPack = PACKS.find(x => x.id === moveTarget);
    const targetCustom = targetPack?.custom ? L.customPacks.find(x => x.id === moveTarget) : null;
    const targetOdds = (targetCustom ? targetCustom.playerOdds : L.packs[moveTarget]?.playerOdds) || {};
    setOddsFor(moveTarget, { ...targetOdds, [pid]: +odds[pid] || 1 });
    if (mode === "move") setOne(pid, 0);
  };
  const normalize = () => { if (sum <= 0) return; const scale = 100 / sum; const next = {}; for (const [pid, v] of Object.entries(odds)) if (+v > 0) next[pid] = +((+v) * scale).toFixed(2); setOdds(next); };
  const resetDefaults = () => setOdds({}); // empty matrix = this pack falls back to its built-in bucket drop rates
  const zeroAll = () => setOdds({});
  const fillDefaults = () => { const share = +(100 / DB.length).toFixed(3); const next = {}; for (const p of DB) next[p.pid] = share; setOdds(next); };

  const filtered = useMemo(() => DB.filter(p => {
    if (q && !`${p.first || ""} ${p.name}`.toLowerCase().includes(q.toLowerCase())) return false;
    if (rarity !== "all" && rarityOf(p) !== rarity) return false;
    if (posf !== "all" && !POS_GROUPS[posf].includes(p.pos)) return false;
    if (activeOnly && !(+odds[p.pid] > 0)) return false;
    return true;
  }), [q, rarity, posf, activeOnly, odds]);
  useEffect(() => setShown(PAGE), [q, rarity, posf, activeOnly, packId]);
  const visible = filtered.slice(0, shown);

  if (!pack) return null;

  return (
    <div className="space-y-5">
      <Panel title="Pack Builder / Player Odds" icon={Target}
        desc="An exact drop chance for every player in the database, set pack by pack. As soon as one player here has a chance above 0%, this pack draws purely from this matrix instead of its bucket-based drop rates.">
        <Field label="Pack">
          <Select value={pack.id} onChange={e => setPackId(e.target.value)}>
            {shop.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Stat label="Price" value={pack.free ? "Free" : fmtK(pack.coins)} />
          <Stat label="Items" value={pack.items} />
          <Stat label="Active players" value={`${activeCount} / ${DB.length}`} tone={activeCount ? "brand" : "neutral"} />
          <Stat label="Sum of chances" value={`${sum.toFixed(2)}%`} tone={Math.abs(sum - 100) < 0.05 ? "emerald" : activeCount ? "danger" : "neutral"} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <Pill tone={rtp == null ? "neutral" : rtp > 100 ? "danger" : rtp < 60 ? "gold" : "emerald"}>
            {rtp == null ? "No matrix set — using bucket drop rates" : `Matrix RTP ${rtp}%`}
          </Pill>
          <Btn size="sm" icon={Shuffle} onClick={normalize} disabled={sum <= 0}>Auto-normalize to 100%</Btn>
          <Btn size="sm" icon={RotateCcw} onClick={resetDefaults} disabled={!activeCount}>Reset to pack defaults</Btn>
          <Btn size="sm" tone="brand" icon={PlayCircle} onClick={runSim} disabled={simBusy}>{simBusy ? "Opening…" : "Run 1,000 openings"}</Btn>
        </div>
        {sim && (
          <div className="mt-3 rounded-[12px] border border-line bg-bg-0/50 p-3.5">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
              <span>{sim.trials.toLocaleString()} simulated openings of <b className="text-fg-1">{pack.name}</b> — real RTP <b className="text-fg-1">{sim.rtp == null ? "—" : `${sim.rtp}%`}</b> (avg. value {fmtK(sim.ev)})</span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {Object.entries(sim.counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                <Pill key={k} tone={k === "icon" || k === "legend" ? "gold" : k === "weekly" ? "info" : "neutral"}>{BUCKET_LABEL[k] || k}: {n}</Pill>
              ))}
            </div>
          </div>
        )}
      </Panel>

      <Panel title="All players" icon={Search} desc="Search, filter, and set each player's exact chance in this pack.">
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Text placeholder="Search name…" value={q} onChange={e => setQ(e.target.value)} className="col-span-2 sm:col-span-1" />
          <Select value={rarity} onChange={e => setRarity(e.target.value)}>{RARITY_FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
          <Select value={posf} onChange={e => setPosf(e.target.value)}>
            <option value="all">All positions</option>
            {Object.keys(POS_GROUPS).map(k => <option key={k} value={k}>{k}</option>)}
          </Select>
          <label className="flex h-10 items-center gap-2 rounded-[10px] border border-line bg-bg-0/60 px-3 text-[12.5px] text-fg-2">
            <input type="checkbox" checked={activeOnly} onChange={e => setActiveOnly(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--brand))]" />
            Active in this pack only
          </label>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <Btn size="sm" tone="danger" icon={Eraser} onClick={zeroAll} disabled={!activeCount}>Zero everyone (0%)</Btn>
          <Btn size="sm" tone="gold" onClick={fillDefaults}>Fill with defaults (equal share)</Btn>
          <span className="ml-1 text-[11.5px] text-fg-3">Transfer / copy to:</span>
          <Select value={moveTarget} onChange={e => setMoveTarget(e.target.value)} className="h-8 w-auto text-[12.5px]">
            {shop.filter(p => p.id !== pack.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <span className="ml-auto self-center text-[11.5px] text-fg-3">{filtered.length} shown</span>
        </div>

        <div className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1" style={{ WebkitOverflowScrolling: "touch" }}>
          {visible.map(p => (
            <PlayerRow key={p.pid} p={p} pct={+odds[p.pid] || 0} price={pack.coins} onPct={v => setOne(p.pid, v)} sell={sellValue(p)} onSell={v => setSell(p.pid, v)}
              onRemove={() => setOne(p.pid, 0)} onMove={() => moveOrCopy(p.pid, "move")} onCopy={() => moveOrCopy(p.pid, "copy")} />
          ))}
          {!filtered.length && <p className="rounded-[12px] border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-3">No players match these filters.</p>}
          {shown < filtered.length && (
            <div className="pt-1 text-center">
              <Btn size="sm" onClick={() => setShown(n => n + PAGE)}>Show more ({filtered.length - shown} left)</Btn>
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

function Stat({ label, value, tone = "neutral" }) {
  const color = { neutral: "text-fg-1", brand: "text-brand", emerald: "text-emerald", danger: "text-danger", gold: "text-gold" }[tone];
  return (
    <div className="rounded-[12px] border border-line bg-bg-0/50 px-3 py-2.5">
      <div className="text-[10.5px] font-semibold uppercase tracking-[.14em] text-fg-3">{label}</div>
      <div className={`num mt-0.5 font-display text-[1.3rem] leading-none ${color}`}>{value}</div>
    </div>
  );
}

function PlayerRow({ p, pct, price, onPct, sell, onSell, onRemove, onMove, onCopy }) {
  const r = rarityOf(p), color = RARITY_COLOR[r] || "#999";
  const contribution = (pct / 100) * sell;
  const jackpot = price > 0 && sell > price * 0.12;
  return (
    <div className="grid grid-cols-[1fr] gap-2 rounded-[12px] border border-line bg-bg-0/40 p-2.5 sm:grid-cols-[1.7fr_0.7fr_0.9fr_1.4fr] sm:items-center sm:gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="shrink-0 rounded-[6px] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider" style={{ background: `${color}26`, color }}>{RARITY_LABEL[r]}</span>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13.5px] font-semibold text-fg-1">{p.first ? `${p.first} ` : ""}{p.name}</div>
          <div className="truncate text-[11px] text-fg-3">{p.pos} · {p.clubName || p.nationName}</div>
        </div>
      </div>
      <div className="num text-center font-display text-[1.15rem]" style={{ color }}>{p.rating}</div>
      <Num value={sell} onChange={v => onSell(Math.max(0, +v || 0))} step={100} aria-label={`${p.name} quick-sell price`} />
      <div className="flex items-center gap-2">
        <input type="range" min={0} max={20} step={0.01} value={pct} onChange={e => onPct(+e.target.value)} aria-label={`${p.name} drop chance`}
          className="admin-range h-2 flex-1 cursor-pointer appearance-none rounded-full"
          style={{ background: `linear-gradient(90deg, ${jackpot ? "#eab308" : "#19f5a6"} ${Math.min(100, (pct / 20) * 100)}%, rgb(255 255 255 / .1) ${Math.min(100, (pct / 20) * 100)}%)` }} />
        <Num value={pct} onChange={v => onPct(Math.max(0, +v || 0))} step={0.01} className="w-[88px] shrink-0" aria-label={`${p.name} drop chance %`} />
        <span className={`w-2.5 h-2.5 shrink-0 rounded-full ${jackpot ? "bg-gold" : "bg-emerald"}`} title={jackpot ? `Jackpot card: worth ${fmtK(sell)}, contributes ${fmtK(contribution)} to RTP` : `Cheap filler: worth ${fmtK(sell)}`} />
      </div>
      {pct > 0 && (
        <div className="flex items-center gap-1.5 sm:col-start-4 sm:row-start-2 sm:justify-end">
          <Btn size="sm" tone="danger" icon={Trash2} onClick={onRemove} aria-label={`Remove ${p.name} from this pack`}>Remove from this pack</Btn>
          <Btn size="sm" icon={ArrowRightLeft} onClick={onMove}>Move</Btn>
          <Btn size="sm" onClick={onCopy}>Copy</Btn>
        </div>
      )}
    </div>
  );
}
