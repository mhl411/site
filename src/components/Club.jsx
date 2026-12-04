import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PackVisual from "./PackVisual.jsx";
import PlayerCard from "./PlayerCard.jsx";
import { CoinIcon } from "./Icons.jsx";
import { Scarf, Trophy, Whistle } from "./FootballArt.jsx";
import { PACKS, fmt } from "../data.js";
import { RARITY } from "../players.js";
import { sellValue, cardKey, DB_SIZE } from "../odds.js";

const RANK = { legend: 4, star: 3, gold: 2, silver: 1, bronze: 0 };
const FILTERS = [["all", "All"], ["legend", "Legends"], ["star", "Season Stars"], ["rare", "Rare gold"], ["gold", "Gold"], ["other", "Silver & bronze"], ["dupes", "Duplicates"]];

export default function Club({ owned, players, onOpen, onSell }) {
  const byId = Object.fromEntries(PACKS.map(p => [p.id, p]));
  const [filter, setFilter] = useState("all");

  // Sort best first; the first copy of a card is kept, later copies are duplicates.
  const { list, dupes, counts, unique } = useMemo(() => {
    const sorted = [...players].sort((a, b) => b.rating - a.rating || RANK[b.tier] - RANK[a.tier] || a.name.localeCompare(b.name));
    const seen = new Set(), counts = {}, dupes = [];
    for (const p of players) counts[cardKey(p)] = (counts[cardKey(p)] || 0) + 1;
    const list = sorted.map(p => { const k = cardKey(p), dup = seen.has(k); seen.add(k); if (dup) dupes.push(p); return { p, dup }; });
    return { list, dupes, counts, unique: new Set(players.filter(p => p.pid).map(p => p.pid)).size };
  }, [players]);
  const dupeValue = dupes.reduce((a, p) => a + sellValue(p), 0);
  const clubValue = players.reduce((a, p) => a + sellValue(p), 0);
  const shown = list.filter(({ p, dup }) => filter === "all" || (filter === "dupes" ? dup : filter === "rare" ? p.tier === "gold" && p.rare : filter === "gold" ? p.tier === "gold" && !p.rare : filter === "other" ? p.tier === "silver" || p.tier === "bronze" : p.tier === filter));

  return (
    <div className="space-y-12">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-3xl border border-white/[.06] bg-[linear-gradient(120deg,rgba(14,58,138,.35),rgba(10,14,26,.9)_55%)] px-6 py-7 sm:px-10">
        <div className="flex flex-wrap items-center gap-6">
          <Trophy className="w-20 drop-shadow-[0_10px_20px_rgba(0,0,0,.6)] sm:w-24" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold uppercase tracking-[.3em] text-slate-400">Your trophy room</div>
            <div className="font-display text-5xl font-black uppercase italic leading-none">My <span className="text-neon-mint">Club</span></div>
            <div className="mt-2 text-sm text-slate-400">{players.length} cards · {owned.length} unopened packs</div>
          </div>
          <motion.div className="w-full max-w-[380px] origin-left" initial={{ rotate: -4, scaleX: .9, opacity: 0 }} animate={{ rotate: -3, scaleX: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 120, damping: 12, delay: .2 }}>
            <Scarf className="w-full drop-shadow-[0_8px_14px_rgba(0,0,0,.5)]" />
          </motion.div>
        </div>
      </motion.div>
      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><h2 className="font-display text-4xl font-bold uppercase tracking-wide">Unopened packs</h2>
            <p className="text-sm text-slate-400">Packs you bought wait here. Open one to start the walkout.</p></div>
          <span className="font-display text-2xl font-bold text-neon-mint">{owned.length}</span>
        </div>
        {owned.length ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {owned.map((o, i) => (
              <motion.div key={o.uid} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .04 }}
                className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-ink-900/70 p-5 [perspective:900px]">
                <PackVisual pack={byId[o.id]} w={120} particles={false} />
                <div className="text-center"><div className="font-display text-lg font-bold uppercase leading-none">{byId[o.id].name}</div>
                  <div className="mt-1 text-[11px] text-slate-500">Bought with {o.currency}</div></div>
                <button onClick={() => onOpen(o.uid)} className="w-full rounded-lg py-2 font-display text-base font-bold uppercase tracking-[.2em] text-black transition hover:brightness-110 active:scale-[.97]" style={{ background: `linear-gradient(135deg, #fff, ${byId[o.id].theme.a})`, boxShadow: `0 8px 24px -10px ${byId[o.id].theme.a}` }}>Open</button>
              </motion.div>
            ))}
          </div>
        ) : <Empty text="No packs yet. Buy one in the store and it will appear here." />}
      </section>

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><h2 className="font-display text-4xl font-bold uppercase tracking-wide">My club</h2>
            <p className="text-sm text-slate-400">Every card you pulled, highest rated first. Sell duplicates for coins to open more packs.</p></div>
          <AnimatePresence>
            {dupes.length > 0 && (
              <motion.button key="sell" onClick={() => onSell(dupes.map(p => p.uid))} initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: .9 }} whileTap={{ scale: .96 }}
                className="relative flex items-center gap-3 overflow-hidden rounded-xl bg-gradient-to-b from-amber-200 via-amber-300 to-amber-500 px-5 py-3 font-display text-lg font-bold uppercase tracking-wider text-amber-950 shadow-[0_10px_30px_-10px_rgba(252,211,77,.9)] hover:brightness-110">
                <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/60 to-transparent" />
                <span className="relative">Quick sell {dupes.length} duplicate{dupes.length > 1 ? "s" : ""}</span>
                <span className="relative flex items-center gap-1 rounded-lg bg-black/15 px-2 py-0.5"><CoinIcon className="h-5 w-5" />+{fmt(dupeValue)}</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Cards", players.length], ["Collection", `${unique} / ${DB_SIZE}`], ["Duplicates", dupes.length], ["Quick-sell value", fmt(clubValue)]].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/[.07] bg-white/[.03] px-4 py-3">
              <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">{k}</div>
              <div className="font-display text-2xl font-bold tabular-nums">{v}</div>
              {k === "Collection" && <div className="mt-1.5 h-1 overflow-hidden rounded bg-white/10"><motion.div className="h-full bg-neon-mint" animate={{ width: `${(unique / DB_SIZE) * 100}%` }} /></div>}
            </div>
          ))}
        </div>

        {players.length > 0 && (
          <div className="mb-6 flex flex-wrap gap-2">
            {FILTERS.map(([id, label]) => (
              <button key={id} onClick={() => setFilter(id)} className={`relative rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors ${filter === id ? "text-ink-950" : "text-slate-400 hover:text-white"}`}>
                {filter === id && <motion.span layoutId="clubFilter" className="absolute inset-0 rounded-lg bg-neon-mint" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <span className="relative">{label}{id === "dupes" && dupes.length ? ` · ${dupes.length}` : ""}</span>
              </button>
            ))}
          </div>
        )}

        {players.length ? (
          <motion.div layout className="flex flex-wrap gap-4">
            <AnimatePresence mode="popLayout">
              {shown.map(({ p, dup }, i) => (
                <motion.div key={p.uid} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 24) * .02 } }}
                  exit={{ opacity: 0, scale: .6, y: -30, transition: { duration: .3 } }} className="group relative">
                  <PlayerCard p={p} w={150} glow={RARITY[p.tier].neon} interactive />
                  {dup ? <span className="absolute left-1/2 top-[-6px] -translate-x-1/2 rounded-full bg-orange-500 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[.18em] text-black shadow">Duplicate</span>
                    : counts[cardKey(p)] > 1 && <span className="absolute left-1/2 top-[-6px] -translate-x-1/2 rounded-full bg-white px-2 py-0.5 text-[9px] font-bold uppercase tracking-[.18em] text-black shadow">×{counts[cardKey(p)]}</span>}
                  <button onClick={() => onSell([p.uid])}
                    className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 rounded-lg bg-black/85 py-1.5 text-xs font-bold uppercase tracking-wider text-amber-200 opacity-0 ring-1 ring-amber-300/40 transition-opacity hover:bg-black focus:opacity-100 group-hover:opacity-100">
                    Sell <CoinIcon className="h-4 w-4" />{fmt(sellValue(p))}
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        ) : <Empty text="Your squad is empty. Players from opened packs will be kept here." />}
        {players.length > 0 && !shown.length && <Empty text="No cards match this filter." />}
      </section>
    </div>
  );
}
const Empty = ({ text }) => <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/10 bg-white/[.02] px-6 py-12 text-center text-slate-400"><Whistle className="w-20 opacity-80" />{text}</div>;
