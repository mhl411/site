// Admin panel sections 4–7: packs & store, cards & SBC, promo codes, users.
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Plus, Star, RotateCcw, Trash2, UserPlus, Puzzle, TicketPercent, Shuffle, Users, Search, KeyRound, Ban, Crown, Coins, Check, Copy, X, Eye, EyeOff, Target, Sparkles, History, Wallet, Gift, Activity, Download } from "lucide-react";
import { getUserLog, userSummary, exportUserLog, CATEGORIES as ACTIVITY_CATEGORIES } from "../activityLog.js";
import { PACKS } from "../data.js";
import DB from "../db/players.json";
import { packOdds, fmtPct, categoryInfo, DROP_BUCKETS, weeklyFeatured, packEV, SLOTS, simulateOpenings } from "../odds.js";
import { bucketsOf, slotsFromBuckets, THEMES } from "../live.js";
import { CHALLENGES, FORMATIONS, marketPrice } from "../sbc.js";
import { NATIONS, CLUBS, RARITY, stats as statLine } from "../players.js";
import { backend, TIERS } from "../auth.js";
import { fmt } from "../data.js";
import PlayerCard from "../components/PlayerCard.jsx";
import PackVisual from "../components/PackVisual.jsx";
import { Panel, Switch, Field, Num, Select, Slider, Btn, Pill, Table, Text, Area, fmtK } from "./kit.jsx";

const uid = p => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const TABS = [["promo", "Promo"], ["classic", "Classic"], ["foryou", "For you"], ["lightning", "Lightning"]];
// The Drop Rate Matrix buckets, in display order, each tied to a real rating/tier band.
const BUCKET_META = {
  silver:   ["Silver (< 80 OVR)", "#94a3b8"],
  gold:     ["Gold (80–84 OVR)", "#fcd34d"],
  rareGold: ["Rare Gold (85–89 OVR)", "#fde047"],
  topStars: ["Top Stars (90–92 OVR)", "#ffd84d"],
  special:  ["Special (Star of the Week / Promo)", "#22d3ee"],
  icon:     ["Icons (91+)", "#eab308"],
};

export function Dialog({ open, onClose, title, children, width = 720 }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div data-admin-modal initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[140] grid place-items-center bg-black/70 p-3" onMouseDown={e => e.target === e.currentTarget && onClose()}>
          <motion.div initial={{ y: 20, scale: 0.98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 10, opacity: 0 }} role="dialog" aria-modal="true" aria-label={title}
            className="max-h-[92svh] w-full overflow-y-auto rounded-[20px] border border-line-strong bg-bg-1 p-5 shadow-2xl sm:p-6" style={{ maxWidth: width }}>
            <div className="mb-4 flex items-center gap-3"><h3 className="flex-1 font-display text-[1.6rem] font-bold uppercase leading-none">{title}</h3>
              <button type="button" onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg border border-line hover:bg-white/5" aria-label="Close"><X className="h-4 w-4" /></button></div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// The Admin panel's Drop Rate Matrix: 6 rating-band buckets (per-card chance in %), up to 3
// individually-boosted players, an auto-normalize-to-100% button, and a live expected-value /
// RTP readout — the same numbers the store's own "Pack probabilities" modal will show once saved.
function DropRateMatrix({ buckets, boosts, onBuckets, onBoosts, items, price, pick, minRating = 0 }) {
  const bucketSum = DROP_BUCKETS.reduce((a, k) => a + (+buckets[k] || 0), 0);
  const boostSum = (boosts || []).reduce((a, b) => a + (+b.pct || 0), 0);
  const total = bucketSum + boostSum;
  const slots = useMemo(() => slotsFromBuckets(buckets, boosts, items), [buckets, boosts, items]);
  const ev = useMemo(() => packEV(slots, { pick, minRating }), [slots, pick, minRating]);
  const rtp = price > 0 ? +(100 * ev / price).toFixed(1) : null;
  const normalize = () => {
    if (bucketSum <= 0) return;
    const scale = Math.max(0, 100 - boostSum) / bucketSum;
    onBuckets(Object.fromEntries(DROP_BUCKETS.map(k => [k, +((+buckets[k] || 0) * scale).toFixed(2)])));
  };
  const [q, setQ] = useState("");
  const results = q.trim().length >= 2 ? DB.filter(p => `${p.first} ${p.name}`.toLowerCase().includes(q.toLowerCase()) && !(boosts || []).some(b => b.pid === p.pid)).slice(0, 6) : [];
  const addBoost = p => { if ((boosts || []).length >= 3) return; onBoosts([...(boosts || []), { pid: p.pid, name: `${p.first ? p.first + " " : ""}${p.name}`, rating: p.rating, pct: 1 }]); setQ(""); };
  const setPct = (pid, pct) => onBoosts((boosts || []).map(b => (b.pid === pid ? { ...b, pct } : b)));
  const removeBoost = pid => onBoosts((boosts || []).filter(b => b.pid !== pid));
  const rtpTone = rtp == null ? "text-fg-3" : rtp >= 85 && rtp <= 90 ? "text-emerald" : rtp > 90 ? "text-danger" : "text-gold";

  return (
    <div className="space-y-3 rounded-[14px] border border-line bg-bg-2/40 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-fg-1"><Target className="h-4 w-4 text-brand" />Drop Rate Matrix</div>
        <div className="flex items-center gap-2 text-[12px]">
          <span className={total > 100.3 || total < 99.7 ? "text-danger" : "text-emerald"}>{total.toFixed(1)}% total</span>
          <Btn size="sm" onClick={normalize}>Normalize to 100%</Btn>
        </div>
      </div>
      {DROP_BUCKETS.map(k => {
        const [label, color] = BUCKET_META[k];
        return <Slider key={k} label={label} min={0} max={100} step={0.1} value={+buckets[k] || 0} color={color} onChange={v => onBuckets({ ...buckets, [k]: v })} />;
      })}
      <div className="border-t border-line pt-3">
        <div className="mb-2 flex items-center gap-2 text-[12.5px] font-semibold text-fg-2"><Sparkles className="h-3.5 w-3.5 text-pink-400" />Featured Boost — up to 3 players at an exact chance</div>
        {(boosts || []).map(b => (
          <div key={b.pid} className="mb-1.5 flex items-center gap-2 rounded-lg bg-white/[.04] px-2.5 py-1.5">
            <span className="flex-1 truncate text-[12.5px] text-fg-1">{b.name} <span className="text-fg-3">{b.rating} OVR</span></span>
            <Num value={b.pct} min={0.01} max={50} step={0.1} className="h-7 w-20 text-[12px]" onChange={v => setPct(b.pid, v)} /><span className="text-[11px] text-fg-3">%</span>
            <button type="button" onClick={() => removeBoost(b.pid)} className="text-fg-3 hover:text-danger" aria-label="Remove boost"><X className="h-3.5 w-3.5" /></button>
          </div>
        ))}
        {(boosts || []).length < 3 && (
          <div className="relative">
            <Text value={q} onChange={e => setQ(e.target.value)} placeholder="Search a player to boost…" className="h-8 text-[12.5px]" />
            {results.length > 0 && (
              <div className="absolute z-10 mt-1 w-full rounded-lg border border-line-strong bg-bg-1 shadow-xl">
                {results.map(p => (
                  <button key={p.pid} type="button" onClick={() => addBoost(p)} className="flex w-full items-center justify-between px-3 py-1.5 text-left text-[12.5px] hover:bg-white/5">
                    <span>{p.first} {p.name}</span><span className="text-fg-3">{p.rating} OVR</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/25 bg-gold/[.06] px-3 py-2 text-[12.5px]">
        <span className="text-fg-2">Pack price: <b className="text-fg-1">{fmt(price)}</b> · Average drop: <b className="text-fg-1">{fmt(ev)}</b></span>
        <span className={rtpTone}>RTP: <b>{rtp == null ? "—" : `${rtp}%`}</b>{rtp != null && <span className="ml-1 text-fg-3">(site margin {(100 - rtp).toFixed(1)}%)</span>}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 4. packs & store
export function PacksSection({ L, save }) {
  const [edit, setEdit] = useState(null), [create, setCreate] = useState(false);
  const shop = PACKS.filter(p => !p.hidden);
  const featured = weeklyFeatured();
  return (
    <div className="space-y-5">
      <Panel title="Store packs" icon={Package} desc="Price, description, purchase limit and drop rates. Changes show in the store and its odds modal at once."
        right={<Btn tone="brand" icon={Plus} onClick={() => setCreate(true)}>Create new pack</Btn>}>
        <Table head={["", "Pack", "Tab", "Coins", "Points", "Limit", "Min OVR", "Top odds", ""]} min={940}>
          {shop.map(p => {
            const o = L.packs[p.id] || {}, top = packOdds(p.id).filter(([k]) => ["icon", "legend", "special", "featured", "topStars", "rareGold"].includes(k) || k.startsWith("p:")).slice(0, 2);
            return (
              <tr key={p.id}>
                <td className="w-12"><PackVisual pack={p} w={34} particles={false} /></td>
                <td><b className="text-fg-1">{p.name}</b>{p.custom && <Pill tone="brand">New</Pill>}{o.odds && <span className="ml-1"><Pill tone="gold">Custom odds</Pill></span>}<div className="max-w-[260px] truncate text-[11.5px] text-fg-3">{p.blurb}</div></td>
                <td className="text-fg-2">{TABS.find(t => t[0] === p.tab)?.[1] || p.tab}</td>
                <td className="num text-gold">{p.free ? "Free" : fmt(p.coins)}</td>
                <td className="num text-emerald">{p.free ? "—" : fmt(p.points)}</td>
                <td className="num text-fg-2">{p.perAccount || "∞"}</td>
                <td className="num text-fg-1">{p.floor ? `${p.floor}+` : "—"}</td>
                <td className="text-[11.5px] text-fg-2">{top.map(([k, v]) => `${categoryInfo(k).label} ${fmtPct(v)}`).join(" · ")}</td>
                <td className="text-right"><Btn size="sm" onClick={() => setEdit(p.id)}>Edit</Btn>
                  {p.custom && <Btn size="sm" tone="danger" icon={Trash2} className="ml-1.5" onClick={() => save(c => ({ ...c, customPacks: c.customPacks.filter(x => x.id !== p.id) }))} aria-label="Delete pack" />}</td>
              </tr>
            );
          })}
        </Table>
      </Panel>

      <Panel title="Stars of the Week banner" icon={Star} desc="Pick the 4 cards the store banner shows; the Matchday Stars pack's guaranteed slot drops exactly these."
        right={L.weekly ? <Btn size="sm" icon={RotateCcw} onClick={() => save({ weekly: null })}>Back to weekly rotation</Btn> : <Pill tone="emerald">Weekly rotation</Pill>}>
        <WeeklyPicker current={featured.map(p => p.pid)} pinned={!!L.weekly} onSave={ids => save({ weekly: ids })} />
      </Panel>

      <PackEditor id={edit} L={L} save={save} onClose={() => setEdit(null)} />
      <PackCreator open={create} save={save} onClose={() => setCreate(false)} />
    </div>
  );
}

function PackEditor({ id, L, save, onClose }) {
  const p = PACKS.find(x => x.id === id);
  const custom = p?.custom ? L.customPacks.find(x => x.id === id) : null;
  const [f, setF] = useState(null);
  if (p && (!f || f.id !== id)) {
    const o = L.packs[id] || {};
    setF({ id, coins: p.coins, points: p.points, blurb: p.blurb, perAccount: p.perAccount || "", useOdds: !!(o.dropRates || custom),
      dropRates: o.dropRates || custom?.dropRates || bucketsOf(id), boosts: o.boosts || custom?.boosts || [],
      minRating: custom ? (custom.minRating || "") : (o.minRating ?? (p.floor || "")),
      vipOnly: !!o.vipOnly, earlyAccessUntil: o.earlyAccessUntil ? o.earlyAccessUntil.slice(0, 16) : "", maxVipOpensPerDay: o.maxVipOpensPerDay ?? "" });
  }
  const minRating = +f?.minRating || 0;
  // Live EV/RTP + a quick "Run 200 openings" check, for a built-in pack's own slot table
  // (not shown when Custom drop rates is on — DropRateMatrix already shows its own readout).
  const builtinSlots = p && !custom && !f?.useOdds ? SLOTS[id] : null;
  const builtinEv = useMemo(() => (builtinSlots ? packEV(builtinSlots, { pick: !!p?.pick, minRating }) : null), [builtinSlots, p, minRating]);
  const builtinRtp = builtinEv != null && +f?.coins > 0 ? +(100 * builtinEv / +f.coins).toFixed(1) : null;
  const [check, setCheck] = useState(null);
  const runCheck = () => setCheck(simulateOpenings(builtinSlots, { pick: !!p.pick, price: +f.coins, trials: 1000, minRating }));
  const apply = () => {
    if (custom) save(c => ({ ...c, customPacks: c.customPacks.map(x => (x.id === id ? { ...x, coins: +f.coins, points: +f.points, blurb: f.blurb, perAccount: +f.perAccount || 0, dropRates: f.dropRates, boosts: f.boosts, minRating: f.minRating === "" ? 0 : +f.minRating } : x)) }));
    else save(c => ({ ...c, packs: { ...c.packs, [id]: { ...(c.packs[id] || {}), coins: +f.coins, points: +f.points, blurb: f.blurb, perAccount: f.perAccount === "" ? null : +f.perAccount, dropRates: f.useOdds ? f.dropRates : null, boosts: f.useOdds ? f.boosts : null, minRating: f.minRating === "" ? null : +f.minRating,
      vipOnly: !!f.vipOnly, earlyAccessUntil: f.earlyAccessUntil ? new Date(f.earlyAccessUntil).toISOString() : null, maxVipOpensPerDay: f.maxVipOpensPerDay === "" ? null : +f.maxVipOpensPerDay } } }));
    onClose();
  };
  return (
    <Dialog open={!!p && !!f} onClose={onClose} title={p ? `Edit · ${p.name}` : ""} width={820}>
      {p && f && (
        <div className="grid gap-5 md:grid-cols-[180px_1fr]">
          <div className="hidden justify-center md:flex"><PackVisual pack={p} w={170} /></div>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Price · coins"><Num value={f.coins} min={0} step={500} onChange={v => setF({ ...f, coins: v })} /></Field>
              <Field label="Price · points"><Num value={f.points} min={0} onChange={v => setF({ ...f, points: v })} /></Field>
              <Field label="Limit / account" hint="Empty = default"><Num value={f.perAccount} min={0} onChange={v => setF({ ...f, perAccount: v })} /></Field>
            </div>
            <Field label="Description"><Area value={f.blurb} maxLength={200} onChange={e => setF({ ...f, blurb: e.target.value })} /></Field>
            <Field label="Guaranteed min. rating (OVR)" hint="A real floor the generator enforces on every card this pack draws — not just the store's guarantee text.">
              <Num value={f.minRating} min={0} max={99} step={1} placeholder="No floor" onChange={v => setF({ ...f, minRating: v })} />
            </Field>
            {!custom && (
              <div className="rounded-[10px] border border-gold/25 bg-gold/[.05] p-3">
                <div className="mb-2 text-[12px] font-semibold uppercase tracking-wide text-gold">FC-ZONE VIP access (see supabase/vip.sql's check_vip_pack_access)</div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Switch on={f.vipOnly} onChange={v => setF({ ...f, vipOnly: v })} label="VIP-only pack" desc="Only an active subscriber may open it." />
                  <Field label="Early access until" hint="Empty = no early-access window"><input type="datetime-local" value={f.earlyAccessUntil} onChange={e => setF({ ...f, earlyAccessUntil: e.target.value })} className="h-9 w-full rounded-field border border-line bg-bg-0/60 px-2 text-[13px] text-fg-1" /></Field>
                  <Field label="Max VIP opens / day" hint="Empty = no limit"><Num value={f.maxVipOpensPerDay} min={0} placeholder="No limit" onChange={v => setF({ ...f, maxVipOpensPerDay: v })} /></Field>
                </div>
              </div>
            )}
            {(L.packs[id]?.playerOdds && Object.keys(L.packs[id].playerOdds).length) || custom?.playerOdds && Object.keys(custom.playerOdds).length ? (
              <p className="rounded-[10px] border border-gold/30 bg-gold/10 px-3 py-2 text-[12px] text-gold">
                This pack has an active Pack Builder / Player Odds matrix — it draws from that, not these buckets. Clear it in "Pack Builder / Player Odds" → Reset to pack defaults to use buckets again.
              </p>
            ) : null}
            {!custom && <Switch on={f.useOdds} onChange={v => setF({ ...f, useOdds: v })} label="Custom drop rates" desc="Off = the built-in slot table (with its guarantees)." />}
            {(f.useOdds || custom) && <DropRateMatrix buckets={f.dropRates} boosts={f.boosts} onBuckets={v => setF({ ...f, dropRates: v })} onBoosts={v => setF({ ...f, boosts: v })} items={p.items} price={+f.coins} pick={!!p.pick} minRating={minRating} />}
            {builtinSlots && (
              <div className="space-y-2 rounded-[14px] border border-line bg-bg-2/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                  <span className="text-fg-2">Average drop: <b className="text-fg-1">{fmt(builtinEv)}</b></span>
                  <span className={builtinRtp == null ? "text-fg-3" : builtinRtp >= 85 && builtinRtp <= 90 ? "text-emerald" : builtinRtp > 90 ? "text-danger" : "text-gold"}>
                    RTP: <b>{builtinRtp == null ? "—" : `${builtinRtp}%`}</b>
                  </span>
                  <Btn size="sm" onClick={runCheck}>Run 1,000 openings</Btn>
                </div>
                {check && (
                  <p className="text-[12px] text-fg-2">
                    {check.trials} opened · avg {fmt(check.ev)} · RTP {check.rtp == null ? "—" : `${check.rtp}%`}
                    {minRating > 0 && <span className={check.belowFloor ? "text-danger" : "text-emerald"}> · {check.belowFloor ? `${check.belowFloor} below ${minRating}+ (floor couldn't always be met from the current pool)` : `every card met the ${minRating}+ floor`}</span>}
                  </p>
                )}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2"><Btn onClick={onClose}>Cancel</Btn><Btn tone="brand" icon={Check} onClick={apply}>Save · live</Btn></div>
          </div>
        </div>
      )}
    </Dialog>
  );
}

function PackCreator({ open, save, onClose }) {
  const blank = { name: "", coins: 50000, points: 600, items: 6, tab: "promo", theme: "gold", perAccount: "", blurb: "", guarantee: "", dropRates: { silver: 50, gold: 35, rareGold: 12, topStars: 2, special: 0.9, icon: 0.1 }, boosts: [] };
  const [f, setF] = useState(blank);
  const preview = { id: "__preview", name: f.name || "New Pack", theme: THEMES[f.theme].theme };
  const ok = f.name.trim().length >= 3 && f.items >= 1;
  const create = () => {
    const id = uid("custom");
    save(c => ({ ...c, customPacks: [...(c.customPacks || []), { id, name: f.name.trim(), coins: +f.coins || 0, points: +f.points || 0, items: Math.min(12, Math.max(1, +f.items)), tab: f.tab, theme: f.theme, perAccount: +f.perAccount || 0, blurb: f.blurb.trim(), guarantee: f.guarantee.trim(), dropRates: f.dropRates, boosts: f.boosts }] }));
    setF(blank); onClose();
  };
  return (
    <Dialog open={open} onClose={onClose} title="Create a new pack" width={820}>
      <div className="grid gap-5 md:grid-cols-[200px_1fr]">
        <div className="flex flex-col items-center gap-3">
          <PackVisual pack={{ ...preview, id: THEMES[f.theme].look }} w={180} />
          <p className="text-center text-[11.5px] text-fg-3">Theme preview. The pack shows in the store tab you choose as soon as you create it.</p>
        </div>
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Pack name"><Text value={f.name} maxLength={28} placeholder="e.g. Derby Day Heroes" onChange={e => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Store tab"><Select value={f.tab} onChange={e => setF({ ...f, tab: e.target.value })}>{TABS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="Coins"><Num value={f.coins} min={0} step={1000} onChange={v => setF({ ...f, coins: v })} /></Field>
            <Field label="Points"><Num value={f.points} min={0} onChange={v => setF({ ...f, points: v })} /></Field>
            <Field label="Items (1–12)"><Num value={f.items} min={1} max={12} onChange={v => setF({ ...f, items: v })} /></Field>
            <Field label="Limit / account"><Num value={f.perAccount} min={0} placeholder="∞" onChange={v => setF({ ...f, perAccount: v })} /></Field>
          </div>
          <Field label="Colour theme">
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(THEMES).map(([k, t]) => (
                <button key={k} type="button" onClick={() => setF({ ...f, theme: k })}
                  className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-[13px] font-semibold ${f.theme === k ? "border-brand/60 bg-brand/10 text-fg-1" : "border-line text-fg-2 hover:border-line-strong"}`}>
                  <span className="h-4 w-4 rounded-full" style={{ background: `linear-gradient(135deg, ${t.theme.a}, ${t.theme.b})` }} />{t.label}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Guarantee line"><Text value={f.guarantee} maxLength={40} placeholder="e.g. 1 rare player 84+" onChange={e => setF({ ...f, guarantee: e.target.value })} /></Field>
            <Field label="Description"><Text value={f.blurb} maxLength={160} placeholder="Short store text" onChange={e => setF({ ...f, blurb: e.target.value })} /></Field>
          </div>
          <DropRateMatrix buckets={f.dropRates} boosts={f.boosts} onBuckets={v => setF({ ...f, dropRates: v })} onBoosts={v => setF({ ...f, boosts: v })} items={f.items} price={+f.coins} pick={false} />
          <div className="flex justify-end gap-2 pt-2"><Btn onClick={onClose}>Cancel</Btn><Btn tone="brand" icon={Plus} disabled={!ok} onClick={create}>Create pack</Btn></div>
        </div>
      </div>
    </Dialog>
  );
}

function WeeklyPicker({ current, pinned, onSave }) {
  const [sel, setSel] = useState(current);
  const [q, setQ] = useState("");
  const pool = DB.filter(p => p.tier === "star" || p.tier === "legend" || p.tier === "weekly" || p.tier === "eliteGold" || (p.rare && p.rating >= 85))
    .filter(p => !q || `${p.first} ${p.name}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.rating - a.rating);
  const toggle = id => setSel(s => (s.includes(id) ? s.filter(x => x !== id) : s.length >= 4 ? [...s.slice(1), id] : [...s, id]));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Text placeholder="Search card" value={q} onChange={e => setQ(e.target.value)} className="sm:w-56" />
        <span className="text-[12.5px] text-fg-3">{sel.length}/4 selected{pinned ? " · pinned by admin" : ""}</span>
        <Btn tone="brand" className="ml-auto" disabled={sel.length !== 4} onClick={() => onSave(sel)}>Show on banner</Btn>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {pool.slice(0, 40).map(p => {
          const on = sel.includes(p.pid);
          return (
            <button key={p.pid} type="button" onClick={() => toggle(p.pid)} className={`relative shrink-0 rounded-[12px] p-1.5 transition-colors ${on ? "bg-brand/15 ring-2 ring-brand" : "hover:bg-white/5"}`} aria-pressed={on}>
              <PlayerCard p={p} w={78} glow={false} />
              {on && <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-brand text-[11px] font-black text-bg-0">{sel.indexOf(p.pid) + 1}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- 5. cards & SBC
const POS = ["GK", "CB", "LB", "RB", "CDM", "CM", "CAM", "LW", "RW", "ST"];
const STAT_KEYS = ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"];
const TIER_OPTS = [["gold", "Rare Gold"], ["eliteGold", "Elite Gold (90-92)"], ["weekly", "Star of the Week"], ["star", "Season Star"], ["legend", "Legend / Icon"]];

export function ContentSection({ L, save }) {
  return (
    <div className="space-y-5">
      <CardCreator L={L} save={save} />
      <SbcCreator L={L} save={save} />
    </div>
  );
}

function CardCreator({ L, save }) {
  const base = { first: "", name: "", rating: 88, pos: "ST", tier: "star", nation: "ES", club: "hcf", stats: statLine("ST", 88).map(([, v]) => v), mv: "" };
  const [f, setF] = useState(base);
  const keys = f.pos === "GK" ? ["DIV", "HAN", "KIC", "REF", "SPD", "POS"] : STAT_KEYS;
  const card = { pid: "preview", uid: "preview", first: f.first || "New", name: f.name || "Player", rating: +f.rating || 75, pos: f.pos, tier: f.tier, rare: true, nation: f.nation, club: f.club, stats: keys.map((k, i) => [k, +f.stats[i] || 50]) };
  const auto = () => setF({ ...f, stats: statLine(f.pos, +f.rating || 75).map(([, v]) => v) });
  const ok = f.name.trim().length >= 2 && f.rating >= 45 && f.rating <= 99;
  const add = () => {
    const pid = uid("c");
    save(c => ({ ...c, players: [...(c.players || []), { ...card, pid, uid: undefined, custom: true, first: f.first.trim(), name: f.name.trim(), ...(f.mv ? { mv: +f.mv } : {}) }] }));
    setF(base);
  };
  return (
    <Panel title="Add a player card" icon={UserPlus} desc="The card joins the site's database at once: packs of its rarity, the Draft, Evolution Rush and the SBC market.">
      <div className="grid gap-6 lg:grid-cols-[1fr_200px]">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="First name"><Text value={f.first} maxLength={14} onChange={e => setF({ ...f, first: e.target.value })} /></Field>
            <Field label="Last name"><Text value={f.name} maxLength={16} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="OVR"><Num value={f.rating} min={45} max={99} onChange={v => setF({ ...f, rating: v })} /></Field>
            <Field label="Position"><Select value={f.pos} onChange={e => setF({ ...f, pos: e.target.value })}>{POS.map(p => <option key={p}>{p}</option>)}</Select></Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Rarity"><Select value={f.tier} onChange={e => setF({ ...f, tier: e.target.value })}>{TIER_OPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
            <Field label="Nation"><Select value={f.nation} onChange={e => setF({ ...f, nation: e.target.value })}>{NATIONS.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}</Select></Field>
            <Field label="Club"><Select value={f.club} onChange={e => setF({ ...f, club: e.target.value })}>{CLUBS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
            <Field label="Market value" hint={`Auto: ${fmt(marketPrice({ ...card, mv: 0 }))}`}><Num value={f.mv} min={0} step={1000} placeholder="auto" onChange={v => setF({ ...f, mv: v })} /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {keys.map((k, i) => <Field key={k} label={k}><Num value={f.stats[i]} min={1} max={99} onChange={v => setF({ ...f, stats: f.stats.map((x, j) => (j === i ? v : x)) })} /></Field>)}
          </div>
          <div className="flex flex-wrap justify-end gap-2"><Btn icon={Shuffle} onClick={auto}>Auto stats from OVR</Btn><Btn tone="brand" icon={Plus} disabled={!ok} onClick={add}>Add to database</Btn></div>
        </div>
        <div className="flex justify-center"><PlayerCard p={card} w={190} /></div>
      </div>
      {(L.players || []).length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3">Cards added here ({L.players.length})</div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {L.players.map(p => (
              <div key={p.pid} className="relative shrink-0">
                <PlayerCard p={{ ...p, uid: p.pid }} w={86} glow={false} />
                <button type="button" onClick={() => save(c => ({ ...c, players: c.players.filter(x => x.pid !== p.pid), weekly: c.weekly?.includes(p.pid) ? null : c.weekly }))}
                  className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-danger text-white shadow" aria-label={`Delete ${p.name}`}><X className="h-3.5 w-3.5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

function SbcCreator({ L, save }) {
  const cards90 = DB.filter(p => p.rating >= 90).sort((a, b) => b.rating - a.rating);
  const base = { name: "", formation: "4-3-3", ovr: 84, chem: 0, rewardKind: "coins", coins: 100000, card: cards90[0]?.pid || "", repeat: false, blurb: "" };
  const [f, setF] = useState(base);
  const ok = f.name.trim().length >= 3 && (f.rewardKind === "coins" ? f.coins > 0 : !!f.card);
  const add = () => {
    const c = cards90.find(p => p.pid === f.card);
    const reward = f.rewardKind === "coins" ? { kind: "coins", coins: +f.coins } : { kind: "card", card: f.card, label: `${RARITY[c.tier]?.label || "Card"} ${c.first} ${c.name} · ${c.rating} OVR` };
    save(x => ({ ...x, sbcs: [...(x.sbcs || []), { id: uid("sbc"), name: f.name.trim(), formation: f.formation, ovr: +f.ovr, chem: +f.chem, reward, repeat: f.repeat, blurb: f.blurb.trim() }] }));
    setF(base);
  };
  return (
    <Panel title="Create a squad challenge (SBC)" icon={Puzzle} desc="Shows in Challenges → Challenges right away. The requirements are checked by the same squad builder as the built-in ones.">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Challenge name"><Text value={f.name} maxLength={28} placeholder="e.g. Derby Day" onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Formation"><Select value={f.formation} onChange={e => setF({ ...f, formation: e.target.value })}>{Object.keys(FORMATIONS).filter(k => FORMATIONS[k].slots.length >= 5).map(k => <option key={k}>{k}</option>)}</Select></Field>
        <Field label="Min. team rating (OVR)"><Num value={f.ovr} min={60} max={95} onChange={v => setF({ ...f, ovr: v })} /></Field>
        <Field label="Min. chemistry" hint="0 = no chemistry rule"><Num value={f.chem} min={0} max={33} onChange={v => setF({ ...f, chem: v })} /></Field>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Reward"><Select value={f.rewardKind} onChange={e => setF({ ...f, rewardKind: e.target.value })}><option value="coins">Demo coins</option><option value="card">A 90+ card</option></Select></Field>
        {f.rewardKind === "coins"
          ? <Field label="Coins"><Num value={f.coins} min={1000} step={10000} onChange={v => setF({ ...f, coins: v })} /></Field>
          : <Field label="Card"><Select value={f.card} onChange={e => setF({ ...f, card: e.target.value })}>{cards90.map(p => <option key={p.pid} value={p.pid}>{p.rating} {p.pos} {p.first} {p.name} · {RARITY[p.tier]?.label}</option>)}</Select></Field>}
        <Field label="Description"><Text value={f.blurb} maxLength={90} placeholder="optional" onChange={e => setF({ ...f, blurb: e.target.value })} /></Field>
        <Field label="Repeat"><Select value={f.repeat ? "1" : "0"} onChange={e => setF({ ...f, repeat: e.target.value === "1" })}><option value="0">Once per account</option><option value="1">Repeatable ∞</option></Select></Field>
      </div>
      <div className="mt-3 flex justify-end"><Btn tone="brand" icon={Plus} disabled={!ok} onClick={add}>Publish challenge</Btn></div>
      <div className="mt-5 border-t border-line pt-4">
        <Table head={["Challenge", "Formation", "Requirements", "Reward", ""]} min={640} empty={CHALLENGES.length ? null : ""}>
          {CHALLENGES.map(c => (
            <tr key={c.id}>
              <td><b>{c.name}</b> {c.custom ? <Pill tone="brand">Admin</Pill> : <Pill>Built-in</Pill>}</td>
              <td className="text-fg-2">{c.formation}</td>
              <td className="text-[12px] text-fg-2">{c.req.map(r => r.label).join(" · ")}</td>
              <td className="text-[12px] text-gold">{c.reward.label}</td>
              <td className="text-right">{c.custom && <Btn size="sm" tone="danger" icon={Trash2} onClick={() => save(x => ({ ...x, sbcs: x.sbcs.filter(s => s.id !== c.id) }))}>Delete</Btn>}</td>
            </tr>
          ))}
        </Table>
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------- 6. promo codes
const PROMO_TYPES = [["discount", "% off in the Coin Shop"], ["coins", "Coins to the balance"], ["draft", "Free Draft ticket"], ["spin", "Free wheel spin"]];
const genCode = () => { const A = ["Z1", "GOAL", "KICK", "DERBY", "VIP", "MATCH", "PITCH", "LEGEND"], B = ["WIN", "BOOST", "STAR", "GOLD", "PLUS", "RUSH"]; return A[Math.floor(Math.random() * A.length)] + B[Math.floor(Math.random() * B.length)] + Math.floor(10 + Math.random() * 90); };

export function PromosSection({ L, save }) {
  const base = { code: "", type: "discount", value: 10, limit: 50, days: 7 };
  const [f, setF] = useState(base), [err, setErr] = useState("");
  const promos = L.promos || [];
  const add = () => {
    const code = f.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,16}$/.test(code)) return setErr("4–16 letters or digits.");
    if (promos.some(p => p.code === code) || ["START", "LUCKY5", "SPIN10", "VIP20", "CUP10"].includes(code)) return setErr("This code already exists.");
    save(c => ({ ...c, promos: [{ code, type: f.type, value: f.type === "discount" ? Math.min(90, Math.max(1, +f.value)) : f.type === "coins" ? Math.max(1000, +f.value) : Math.max(1, +f.value || 1), limit: +f.limit || 0, used: 0, expires: +f.days ? Date.now() + f.days * 864e5 : 0, active: true, createdAt: Date.now() }, ...(c.promos || [])] }));
    setF(base); setErr("");
  };
  const valueLabel = { discount: "Discount %", coins: "Coins", draft: "Tickets", spin: "Spins" }[f.type];
  const show = p => (p.type === "discount" ? `−${p.value}%` : p.type === "coins" ? `+${fmtK(p.value)} coins` : p.type === "draft" ? `${p.value} Draft ticket${p.value > 1 ? "s" : ""}` : `${p.value} wheel spin${p.value > 1 ? "s" : ""}`);
  return (
    <div className="space-y-5">
      <Panel title="New promo code" icon={TicketPercent} desc="Players type it in the Coin Shop promo field. Discounts apply to the order; coins, Draft tickets and spins are credited at once (once per browser).">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.3fr_1.2fr_.8fr_.8fr_.8fr]">
          <Field label="Code"><div className="flex gap-2"><Text value={f.code} maxLength={16} placeholder="FC26VIP" className="uppercase" onChange={e => { setF({ ...f, code: e.target.value.toUpperCase() }); setErr(""); }} />
            <Btn icon={Shuffle} onClick={() => setF({ ...f, code: genCode() })} aria-label="Generate a random code" /></div></Field>
          <Field label="Reward type"><Select value={f.type} onChange={e => setF({ ...f, type: e.target.value, value: e.target.value === "discount" ? 10 : e.target.value === "coins" ? 100000 : 1 })}>{PROMO_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
          <Field label={valueLabel}><Num value={f.value} min={1} step={f.type === "coins" ? 10000 : 1} onChange={v => setF({ ...f, value: v })} /></Field>
          <Field label="Activations" hint="0 = unlimited"><Num value={f.limit} min={0} onChange={v => setF({ ...f, limit: v })} /></Field>
          <Field label="Valid (days)" hint="0 = no end"><Num value={f.days} min={0} onChange={v => setF({ ...f, days: v })} /></Field>
        </div>
        {err && <p className="mt-2 text-[12.5px] text-danger">{err}</p>}
        <div className="mt-3 flex justify-end"><Btn tone="brand" icon={Plus} disabled={!f.code} onClick={add}>Create code</Btn></div>
      </Panel>
      <Panel title="Promo codes" icon={TicketPercent} desc="Built-in codes (START, LUCKY5, SPIN10, VIP20, CUP10) stay as they are.">
        <Table head={["Code", "Reward", "Used", "Expires", "Status", ""]} min={680} empty={promos.length ? null : "No codes yet."}>
          {promos.map(p => {
            const expired = p.expires && Date.now() > p.expires, full = p.limit && p.used >= p.limit;
            return (
              <tr key={p.code}>
                <td><span className="num rounded-md bg-white/[.06] px-2 py-1 font-mono text-[13px] font-bold tracking-wider">{p.code}</span>
                  <button type="button" className="ml-1.5 align-middle text-fg-3 hover:text-fg-1" onClick={() => navigator.clipboard?.writeText(p.code)} aria-label="Copy code"><Copy className="inline h-3.5 w-3.5" /></button></td>
                <td className="text-gold">{show(p)}</td>
                <td className="num">
                  <div className="flex items-center gap-2"><b>{p.used || 0}</b><span className="text-fg-3">/ {p.limit || "∞"}</span>
                    {p.limit > 0 && <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10"><span className="block h-full rounded-full bg-brand" style={{ width: `${Math.min(100, (p.used / p.limit) * 100)}%` }} /></span>}</div>
                </td>
                <td className="whitespace-nowrap text-fg-2">{p.expires ? new Date(p.expires).toLocaleDateString() : "No end"}</td>
                <td>{!p.active ? <Pill>Off</Pill> : expired ? <Pill tone="danger">Expired</Pill> : full ? <Pill tone="gold">Used up</Pill> : <Pill tone="emerald">Active</Pill>}</td>
                <td className="whitespace-nowrap text-right">
                  <Btn size="sm" onClick={() => save(c => ({ ...c, promos: c.promos.map(x => (x.code === p.code ? { ...x, active: !x.active } : x)) }))}>{p.active ? "Deactivate" : "Activate"}</Btn>
                  <Btn size="sm" tone="danger" icon={Trash2} className="ml-1.5" onClick={() => save(c => ({ ...c, promos: c.promos.filter(x => x.code !== p.code) }))} aria-label="Delete code" />
                </td>
              </tr>
            );
          })}
        </Table>
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------- 7. users & balances
const TX_LABEL = { DEPOSIT: "Deposit", BONUS: "Bonus", WELCOME_BONUS: "Welcome bonus", GAME_BET: "Bet", GAME_WIN: "Win", WITHDRAW_HOLD: "Withdrawal", ADMIN_ADJUST: "Admin", TOURNAMENT_PRIZE: "Race prize" };

// One user's activity timeline: a vertical list of everything activityLog.js recorded for
// them on this browser, with a summary, a category filter and a .json/.txt export.
function ActivityLogDialog({ user: u, onClose }) {
  const [cat, setCat] = useState("all");
  if (!u) return null;
  const log = getUserLog(u.id), sum = userSummary(u.id);
  const shown = cat === "all" ? log : log.filter(e => e.category === cat);
  const download = format => {
    const blob = new Blob([exportUserLog(u.id, format)], { type: format === "txt" ? "text/plain" : "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${u.nickname}-activity.${format}`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <Dialog open={!!u} onClose={onClose} title={`Activity log · ${u.nickname}`} width={640}>
      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center text-[12px]">
          <div className="rounded-[10px] border border-line-strong bg-bg-0 px-2 py-2"><b className="block font-display text-[1.3rem] text-fg-1">{sum.total}</b>Total steps</div>
          <div className="rounded-[10px] border border-line-strong bg-bg-0 px-2 py-2"><b className="block font-display text-[1.1rem] capitalize text-fg-1">{sum.topCategory || "—"}</b>Favorite section</div>
          <div className="rounded-[10px] border border-line-strong bg-bg-0 px-2 py-2"><b className="block font-display text-[1.1rem] text-fg-1">{sum.lastAt ? new Date(sum.lastAt).toLocaleTimeString() : "—"}</b>Last seen</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={cat} onChange={e => setCat(e.target.value)} className="h-8 w-auto text-[12.5px]">
            <option value="all">All categories</option>
            {ACTIVITY_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Btn size="sm" icon={Download} onClick={() => download("json")}>.json</Btn>
          <Btn size="sm" icon={Download} onClick={() => download("txt")}>.txt</Btn>
          <span className="ml-auto text-[11px] text-fg-3">This browser only — a real backend would keep the full cross-device history.</span>
        </div>
        {shown.length === 0 ? <div className="rounded-[12px] border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-3">No activity recorded for this filter yet.</div> : (
          <ol className="max-h-[420px] space-y-0 overflow-y-auto border-l border-line pl-4 pr-1">
            {shown.map(e => (
              <li key={e.id} className="relative pb-3">
                <span className="absolute -left-[21px] top-1 h-2 w-2 rounded-full bg-brand" />
                <div className="flex items-center gap-2 text-[11px] text-fg-3"><span className="font-mono">{new Date(e.t).toLocaleTimeString()}</span><Pill>{e.category}</Pill></div>
                <div className="text-[13px] text-fg-1">{e.title}</div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Dialog>
  );
}

export function UsersSection({ user: me, s, onToast }) {
  const [tick, setTick] = useState(0), refresh = () => setTick(t => t + 1);
  const [q, setQ] = useState(""), [amount, setAmount] = useState({}), [tmp, setTmp] = useState(null), [ledgerUser, setLedgerUser] = useState(null), [logUser, setLogUser] = useState(null);
  const users = useMemo(() => backend.listUsers(), [tick]);
  const list = users.filter(u => !q || `${u.nickname} ${u.email} ${u.telegram}`.toLowerCase().includes(q.toLowerCase()));
  const grant = (u, sign, wallet) => {
    const n = Math.abs(+amount[u.id] || 0); if (!n) return;
    backend.adminGrant(u.id, sign * n, "admin", wallet); setAmount(a => ({ ...a, [u.id]: "" })); refresh();
    onToast?.(`${sign > 0 ? "+" : "−"}${fmt(n)} coins (${wallet === "bonus" ? "bonus" : "main"} balance) for ${u.nickname}${u.id === me?.id ? "" : " (credited at their next sign-in here)"}`);
  };
  return (
    <div className="space-y-5">
      <Panel title="Portal accounts" icon={Users} desc="Accounts registered on the portal in this browser. Main/Bonus balances are a last-synced snapshot from that account's own browser — this demo has no real server wallet to read live. Coins credited here go to that account's wallet: at once for the signed-in account, otherwise at its next sign-in."
        right={<div className="relative w-full sm:w-72"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-3" /><Text value={q} onChange={e => setQ(e.target.value)} placeholder="Search nickname, email or Telegram" className="pl-9" /></div>}>
        <Table head={["User", "Contact", "Registered", "VIP", "Status", "Main balance", "Bonus balance", "Amount", "Actions"]} min={1320} empty={list.length ? null : "No accounts found."}>
          {list.map(u => {
            const pending = (u.grants || []).reduce((a, g) => a + g.coins, 0), self = u.id === me?.id;
            const w = u.wallet || {};
            return (
              <tr key={u.id} className={u.banned ? "opacity-60" : ""}>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white/[.06] text-[13px] font-bold">{u.nickname[0].toUpperCase()}</span>
                    <div><b className="text-fg-1">{u.nickname}</b> {u.role === "admin" && <Pill tone="gold"><Crown className="h-3 w-3" />Admin</Pill>} {self && <Pill tone="brand">You</Pill>}
                      <div className="text-[11px] text-fg-3">{u.provider === "email" ? "Email / password" : `OAuth · ${u.provider}`}</div></div>
                  </div>
                </td>
                <td className="text-fg-2">{u.email || u.telegram || "—"}<div>{u.verified ? <Pill tone="emerald">Verified</Pill> : <Pill>Unverified</Pill>}</div></td>
                <td className="whitespace-nowrap text-fg-3">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td><Select value={u.vipTier || "auto"} className="h-8 w-[150px] text-[12.5px]" onChange={e => { backend.adminPatch(u.id, { vipTier: e.target.value }); refresh(); }}>
                  <option value="auto">Auto</option>{TIERS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></td>
                <td>{u.banned ? <Pill tone="danger">Banned</Pill> : <Pill tone="emerald">Active</Pill>}{pending !== 0 && <div className="mt-1 text-[11px] text-gold">Pending {pending > 0 ? "+" : ""}{fmtK(pending)}</div>}</td>
                <td className="whitespace-nowrap"><b className="text-fg-1">{w.mainBalance != null ? fmtK(w.mainBalance) : "—"}</b><div className="text-[10px] text-fg-3">withdrawable</div></td>
                <td className="whitespace-nowrap"><b className="text-gold">{w.bonusBalance != null ? fmtK(w.bonusBalance) : "—"}</b><div className="text-[10px] text-fg-3">site-only</div></td>
                <td><Num value={amount[u.id] ?? ""} placeholder="100000" min={0} step={10000} className="h-8 w-28 text-[12.5px]" onChange={v => setAmount(a => ({ ...a, [u.id]: v }))} /></td>
                <td className="whitespace-nowrap">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Btn size="sm" tone="emerald" icon={Wallet} onClick={() => grant(u, 1, "main")}>+ Main</Btn>
                    <Btn size="sm" tone="danger" onClick={() => grant(u, -1, "main")} aria-label="Remove from main">−</Btn>
                    <Btn size="sm" tone="gold" icon={Gift} onClick={() => grant(u, 1, "bonus")}>+ Bonus</Btn>
                    <Btn size="sm" tone="danger" onClick={() => grant(u, -1, "bonus")} aria-label="Remove from bonus">−</Btn>
                    <Btn size="sm" icon={History} onClick={() => setLedgerUser(u)}>Ledger</Btn>
                    <Btn size="sm" icon={Activity} onClick={() => setLogUser(u)}>Activity log</Btn>
                    <Btn size="sm" icon={KeyRound} disabled={!u.passwordHash} onClick={async () => { const pw = await backend.adminResetPassword(u.id); setTmp({ nick: u.nickname, pw }); refresh(); }}>Reset password</Btn>
                    <Btn size="sm" tone={u.banned ? "emerald" : "danger"} icon={Ban} disabled={u.role === "admin"} onClick={() => { backend.adminPatch(u.id, { banned: !u.banned }); refresh(); }}>{u.banned ? "Unban" : "Ban"}</Btn>
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      </Panel>
      <Dialog open={!!tmp} onClose={() => setTmp(null)} title="Temporary password" width={460}>
        {tmp && <div className="space-y-3">
          <p className="text-[13.5px] text-fg-2">New password for <b className="text-fg-1">{tmp.nick}</b>. It is shown only once; the old password no longer works.</p>
          <div className="flex items-center gap-2 rounded-[12px] border border-gold/30 bg-gold/[.07] px-4 py-3"><span className="num flex-1 font-mono text-[1.3rem] font-bold tracking-wider text-gold">{tmp.pw}</span>
            <Btn size="sm" icon={Copy} onClick={() => navigator.clipboard?.writeText(tmp.pw)}>Copy</Btn></div>
          <div className="flex justify-end"><Btn tone="brand" onClick={() => setTmp(null)}>Done</Btn></div>
        </div>}
      </Dialog>
      <Dialog open={!!ledgerUser} onClose={() => setLedgerUser(null)} title={ledgerUser ? `Transaction ledger · ${ledgerUser.nickname}` : "Transaction ledger"} width={640}>
        {ledgerUser && (() => {
          const tail = ledgerUser.wallet?.ledgerTail || [];
          return (
            <div className="space-y-3">
              <p className="text-[12.5px] text-fg-3">Last {tail.length} transactions this account's own browser has synced (most recent first). Immutable: nothing here can be edited, only appended to by new activity.</p>
              {tail.length === 0 ? <div className="rounded-[12px] border border-line-strong bg-bg-0 px-4 py-6 text-center text-[13px] text-fg-3">No synced transactions yet.</div> : (
                <div className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
                  {tail.map(tx => (
                    <div key={tx.id} className="flex items-center justify-between gap-3 rounded-[10px] border border-line-strong bg-bg-0 px-3 py-2 text-[12.5px]">
                      <div className="flex items-center gap-2">
                        <Pill tone={tx.wallet === "bonus" ? "gold" : "brand"}>{tx.wallet === "bonus" ? "Bonus" : "Main"}</Pill>
                        <span className="text-fg-2">{TX_LABEL[tx.type] || tx.type}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={tx.amount >= 0 ? "text-emerald-400" : "text-rose-400"}>{tx.amount >= 0 ? "+" : ""}{fmt(tx.amount)}</span>
                        <span className="text-fg-3">bal. {fmt(tx.balanceAfter)}</span>
                        <span className="w-[72px] text-right text-[10.5px] text-fg-3">{new Date(tx.timestamp).toLocaleTimeString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </Dialog>
      <ActivityLogDialog user={logUser} onClose={() => setLogUser(null)} />
    </div>
  );
}
