// Admin panel: Pack Builder / Player Odds — an exact, per-player drop chance for every
// database card, pack by pack. Reuses the same generator (odds.js's weighted/poolFor/openPack)
// as every other drop table: once a pack has any active ("p:<pid>") entry here, its SLOTS are
// built purely from this matrix (see live.js's slotsFromPlayerOdds), so what this screen shows
// is exactly what the pack draws and exactly what the store's own "Pack probabilities" modal
// reports back (grouped into bands — see odds.js's packOddsDisplay).
import { useEffect, useMemo, useState } from "react";
import { Target, Search, RotateCcw, Shuffle, Eraser, PlayCircle, ArrowRightLeft, Trash2, Package, Check } from "lucide-react";
import { PACKS } from "../data.js";
import DB from "../db/players.json";
import { packEV, sellValue, simulateOpenings, rarityBucketOf, SLOTS } from "../odds.js";
import { slotsFromPlayerOdds } from "../live.js";
import { Panel, Field, Btn, Select, Text, Num, Pill, fmtK } from "./kit.jsx";
import { Dialog } from "./AdminCatalog.jsx";

const BUCKET_LABEL = { bronze: "Bronze", bronzeRare: "Bronze (rare)", silver: "Silver", silverRare: "Silver (rare)", gold: "Gold", rareGold: "Gold (rare)", eliteGold: "Elite Gold", weekly: "Star of the Week", legend: "Legend", icon: "Icon" };

const RARITY_FILTERS = [["all", "All"], ["silver", "Silver / Bronze"], ["gold", "Gold"], ["eliteGold", "Elite Gold"], ["star", "Star of the Week"], ["icon", "Icon"]];
const POS_GROUPS = { GK: ["GK"], DEF: ["CB", "LB", "RB"], MID: ["CDM", "CM", "CAM"], ATT: ["LW", "RW", "ST"] };
const rarityOf = p => (p.icon || p.tier === "legend" ? "icon" : p.tier === "weekly" ? "star" : p.tier);
const RARITY_COLOR = { bronze: "#c06a33", silver: "#94a3b8", gold: "#fcd34d", eliteGold: "#ffd84d", star: "#22d3ee", icon: "#eab308" };
const RARITY_LABEL = { bronze: "Bronze", silver: "Silver", gold: "Gold", eliteGold: "Elite Gold", star: "Star of the Week", icon: "Icon" };

export default function PlayerDropMatrix({ L, save, onToast }) {
  const shop = useMemo(() => PACKS.filter(p => !p.hidden), []);
  const [packId, setPackId] = useState(shop[0]?.id);
  const pack = PACKS.find(x => x.id === packId) || shop[0];
  const custom = pack?.custom ? L.customPacks.find(x => x.id === pack.id) : null;
  const odds = (custom ? custom.playerOdds : L.packs[pack?.id]?.playerOdds) || {};
  const n = pack?.items || 1;
  // Pack price, editable right here — written through the exact same save() shape PackEditor
  // (AdminCatalog.jsx) already uses for a built-in pack's `coins` override, so both screens read
  // and write the same place and never fight each other. `pack.coins` already reflects any such
  // override (live.js's applyLive copies it onto the live PACKS entry), so this just writes it.
  // Items-per-pack is only ever truly live for a custom pack — a built-in pack's item count isn't
  // part of the override surface live.js reads (its slot count comes straight from the base slot
  // table), so we only offer that field for custom packs to avoid a control that silently no-ops.
  const setPrice = v => {
    if (!pack) return;
    const coins = Math.max(0, +v || 0);
    if (custom) save(c => ({ ...c, customPacks: c.customPacks.map(x => (x.id === pack.id ? { ...x, coins } : x)) }));
    else save(c => ({ ...c, packs: { ...c.packs, [pack.id]: { ...(c.packs[pack.id] || {}), coins } } }));
  };
  const setItems = v => {
    if (!pack || !custom) return;
    const n2 = Math.max(1, Math.min(12, Math.round(+v || 1)));
    save(c => ({ ...c, customPacks: c.customPacks.map(x => (x.id === pack.id ? { ...x, items: n2 } : x)) }));
  };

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
  // Bulk/destructive actions (normalize, zero-everyone) go through a lightweight confirm dialog
  // first — the same Dialog component AdminCatalog.jsx's PackEditor/PackCreator already use —
  // showing a plain-language before/after instead of applying instantly.
  const [confirmAction, setConfirmAction] = useState(null); // { title, body, run }
  const askNormalize = () => {
    if (sum <= 0) return;
    const scale = 100 / sum;
    setConfirmAction({
      title: "Auto-normalize to 100%?",
      body: `The sum of chances is currently ${sum.toFixed(2)}%. Every active player's % will be scaled by ×${scale.toFixed(3)} so the total becomes exactly 100.00%. Nothing else changes.`,
      run: () => { const next = {}; for (const [pid, v] of Object.entries(odds)) if (+v > 0) next[pid] = +((+v) * scale).toFixed(2); setOdds(next); onToast?.(`${pack.name}: chances normalized to 100%`); },
    });
  };
  const resetDefaults = () => setOdds({}); // empty matrix = this pack falls back to its built-in bucket drop rates
  const askZeroAll = () => {
    if (!activeCount) return;
    setConfirmAction({
      title: "Zero everyone in this pack?",
      body: `This clears every active player's chance in "${pack.name}" (${activeCount} player${activeCount === 1 ? "" : "s"} currently set). The pack will fall back to its built-in bucket drop rates until you set chances again. This cannot be undone.`,
      run: () => { setOdds({}); onToast?.(`${pack.name}: all player chances cleared — back to bucket drop rates`); },
      danger: true,
    });
  };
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

  // Rarity composition of the "sum of chances" bar — so the admin sees not just one scalar
  // number but what kind of card that total is made of (bronze-heavy? one icon eating it all?).
  const composition = useMemo(() => {
    const by = {};
    for (const [pid, v] of Object.entries(odds)) {
      if (!(+v > 0)) continue;
      const p = DB.find(x => x.pid === pid); if (!p) continue;
      const r = rarityOf(p); by[r] = (by[r] || 0) + +v;
    }
    return Object.entries(RARITY_LABEL).map(([k]) => [k, by[k] || 0]).filter(([, v]) => v > 0);
  }, [odds]);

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
          <Field label="Price · coins" hint={pack.free ? "This pack is free — set a price to start charging for it." : "Same field as Store packs → Edit · stays in sync."}>
            <Num value={pack.free ? 0 : pack.coins} min={0} step={500} onChange={setPrice} aria-label="Pack price in coins" />
          </Field>
          {custom ? (
            <Field label="Items per pack">
              <Num value={pack.items} min={1} max={12} step={1} onChange={setItems} aria-label="Items per pack" />
            </Field>
          ) : (
            <Stat label="Items" value={pack.items} />
          )}
          <Stat label="Active players" value={`${activeCount} / ${DB.length}`} tone={activeCount ? "brand" : "neutral"} />
          <Pill tone={rtp == null ? "neutral" : rtp > 100 ? "danger" : rtp < 60 ? "gold" : "emerald"}>
            {rtp == null ? "No matrix set — using bucket drop rates" : `Matrix RTP ${rtp}%`}
          </Pill>
        </div>

        <div className="mt-4">
          <ChancesBar sum={sum} composition={composition} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <Btn size="sm" icon={Shuffle} onClick={askNormalize} disabled={sum <= 0}>Auto-normalize to 100%</Btn>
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
        <div className="mb-3 rounded-[10px] border border-line bg-bg-0/60 px-3 py-2">
          <PackBadge pack={pack} sum={sum} />
        </div>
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
          <Btn size="sm" tone="danger" icon={Eraser} onClick={askZeroAll} disabled={!activeCount}>Zero everyone (0%)</Btn>
          <Btn size="sm" tone="gold" onClick={fillDefaults}>Fill with defaults (equal share)</Btn>
          <span className="ml-1 text-[11.5px] text-fg-3">Transfer / copy to:</span>
          <Select value={moveTarget} onChange={e => setMoveTarget(e.target.value)} className="h-8 w-auto text-[12.5px]">
            {shop.filter(p => p.id !== pack.id).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <span className="ml-auto self-center text-[11.5px] text-fg-3">{filtered.length} shown</span>
        </div>

        <div className="max-h-[560px] space-y-1.5 overflow-y-auto pr-1" style={{ WebkitOverflowScrolling: "touch" }}>
          <div className="sticky top-0 z-10 -mx-px mb-1.5 rounded-[10px] border border-line bg-bg-1 px-3 py-1.5">
            <PackBadge pack={pack} sum={sum} compact />
          </div>
          {visible.map(p => (
            <PlayerRow key={p.pid} p={p} pack={pack} pct={+odds[p.pid] || 0} price={pack.coins} onPct={v => setOne(p.pid, v)} sell={sellValue(p)} onSell={v => setSell(p.pid, v)}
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

      <Dialog open={!!confirmAction} onClose={() => setConfirmAction(null)} title={confirmAction?.title || ""} width={480}>
        {confirmAction && (
          <div className="space-y-4">
            <p className="text-[13.5px] leading-snug text-fg-2">{confirmAction.body}</p>
            <div className="flex justify-end gap-2">
              <Btn onClick={() => setConfirmAction(null)}>Cancel</Btn>
              <Btn tone={confirmAction.danger ? "danger" : "brand"} icon={Check} onClick={() => { confirmAction.run(); setConfirmAction(null); }}>Confirm</Btn>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

// A small "which pack is this?" chip — pack icon, name and price — reused as a sticky header
// above the player list and on every single player row, so a screenshot of either still shows
// unambiguously which pack the chances belong to (the user's core ask: a clear Pack → Players tie).
function PackBadge({ pack, sum, compact }) {
  return (
    <div className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 ${compact ? "text-[10.5px]" : "text-[12.5px]"}`}>
      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-brand/15 font-bold uppercase tracking-wide text-brand ${compact ? "px-1.5 py-0.5" : "px-2 py-0.5"}`}>
        <Package className={compact ? "h-2.5 w-2.5" : "h-3 w-3"} />{pack.name}
      </span>
      {!compact && <span className="text-fg-3">{pack.free ? "Free" : `${fmtK(pack.coins)} coins`} · {pack.items} item{pack.items === 1 ? "" : "s"}</span>}
      {sum != null && <span className={Math.abs(sum - 100) < 0.05 ? "text-emerald" : sum > 0 ? "text-danger" : "text-fg-3"}>{compact ? "Σ " : "Sum of chances: "}<b>{sum.toFixed(2)}%</b></span>}
    </div>
  );
}

// Real visual progress for "sum of chances across the whole pack" — not a bare number. Segments
// are colored and sized by rarity composition so the admin also sees what the total is made of;
// a marker line always sits at the true 100% mark, even when the admin has over-allocated past
// it, so over/under is obvious at a glance rather than inferred from a color on a stat tile.
function ChancesBar({ sum, composition }) {
  const visualMax = Math.max(100, sum);
  const markerPct = (100 / visualMax) * 100;
  const over = sum > 100.05, under = sum < 99.95 && sum > 0;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3">Sum of chances across this pack</span>
        <span className={`num font-display text-[1.1rem] leading-none ${over ? "text-danger" : under ? "text-gold" : sum > 0 ? "text-emerald" : "text-fg-3"}`}>{sum.toFixed(2)}%</span>
      </div>
      <div className="relative h-5 w-full overflow-hidden rounded-full bg-white/[.06]">
        <div className="flex h-full w-full">
          {composition.map(([k, v]) => {
            const w = Math.max(v > 0 ? 0.6 : 0, (v / visualMax) * 100); // a thin visible nub even at 0.05%
            return <span key={k} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${w}%`, background: RARITY_COLOR[k], opacity: 0.85 }} title={`${RARITY_LABEL[k]}: ${v.toFixed(2)}%`} />;
          })}
        </div>
        <span className="absolute inset-y-0 w-px bg-fg-1/70" style={{ left: `${Math.min(100, markerPct)}%` }} />
      </div>
      <div className="mt-1 flex items-center justify-between text-[10.5px] text-fg-3">
        <span>0%</span>
        <span className={over ? "text-danger" : under ? "text-gold" : "text-emerald"}>
          {composition.length
            ? over ? "Over 100% — the draw still auto-normalizes to 100%, but your raw numbers no longer read as real %"
              : under ? "Under 100% — the draw still auto-normalizes to 100%, but your raw numbers no longer read as real %"
              : "Exactly 100% · what you type is exactly what the store shows"
            : "No players set yet"}
        </span>
        <span>{visualMax === 100 ? "100%" : `${Math.round(visualMax)}%`}</span>
      </div>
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

function PlayerRow({ p, pack, pct, price, onPct, sell, onSell, onRemove, onMove, onCopy }) {
  const r = rarityOf(p), color = RARITY_COLOR[r] || "#999";
  const contribution = (pct / 100) * sell;
  const jackpot = price > 0 && sell > price * 0.12;
  // A visible fill nub even at a tiny %, so e.g. a 0.05% row doesn't look identical to a true 0%
  // one — min() keeps a 20%+ row from overshooting its own track, max() keeps a >0 row visible.
  const fillPct = pct <= 0 ? 0 : Math.min(100, Math.max(3, (pct / 20) * 100));
  return (
    <div className="grid grid-cols-[1fr] gap-2 rounded-[12px] border border-line bg-bg-0/40 p-2.5 sm:grid-cols-[1.7fr_0.7fr_0.9fr_1.4fr] sm:items-center sm:gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex shrink-0 flex-col items-start gap-1">
          <span className="rounded-[6px] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider" style={{ background: `${color}26`, color }}>{RARITY_LABEL[r]}</span>
          <PackBadge pack={pack} compact />
        </div>
        <div className="min-w-0 leading-tight">
          <div className="truncate text-[13.5px] font-semibold text-fg-1">{p.first ? `${p.first} ` : ""}{p.name}</div>
          <div className="truncate text-[11px] text-fg-3">{p.pos} · {p.clubName || p.nationName}</div>
        </div>
      </div>
      <div className="num text-center font-display text-[1.15rem]" style={{ color }}>{p.rating}</div>
      <div>
        <Num value={sell} onChange={v => onSell(Math.max(0, +v || 0))} step={100} aria-label={`${p.name} quick-sell price`} />
        {pct > 0 && <div className="mt-0.5 truncate text-[10.5px] text-fg-3">adds {fmtK(contribution)} to avg. draw value{price > 0 && <span> ({(100 * contribution / price).toFixed(2)}% of price)</span>}</div>}
      </div>
      <div className="flex items-center gap-2">
        <input type="range" min={0} max={20} step={0.01} value={pct} onChange={e => onPct(+e.target.value)} aria-label={`${p.name} drop chance`}
          className="admin-range h-2 flex-1 cursor-pointer appearance-none rounded-full"
          style={{ background: `linear-gradient(90deg, ${jackpot ? "#eab308" : "#19f5a6"} ${fillPct}%, rgb(255 255 255 / .1) ${fillPct}%)` }} />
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
