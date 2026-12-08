import { TrophyRoomScene } from "./Scenes.jsx";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { Shield, Lock, Puzzle, CheckSquare, Square, X as XIcon } from "lucide-react";
import PackVisual from "./PackVisual.jsx";
import PlayerCard from "./PlayerCard.jsx";
import { CoinIcon } from "./Icons.jsx";
import { Scarf, Trophy, Whistle } from "./FootballArt.jsx";
import { hexToRgb } from "./PackCard.jsx";
import { Button, Card, Badge, Stat, Segmented, SectionHeader, useMedia } from "../ui/index.js";
import { ease, spring, staggerDelay, usePauseOffscreen } from "../motion.js";
import { PACKS, fmt } from "../data.js";
import { RARITY } from "../players.js";
import { sellValue, cardKey, DB_SIZE } from "../odds.js";

const RANK = { legend: 5, star: 4, weekly: 3, gold: 2, silver: 1, bronze: 0 };
const FILTERS = [
  ["all", "All"], ["legend", "Legends"], ["star", "Season Stars"], ["weekly", "Stars of the Week"], ["rare", "Rare gold"],
  ["gold", "Gold"], ["other", "Silver & bronze"], ["dupes", "Duplicates"],
];
const matches = (filter, p, dup) =>
  filter === "all" ? true
    : filter === "dupes" ? dup
      : filter === "rare" ? p.tier === "gold" && p.rare
        : filter === "gold" ? p.tier === "gold" && !p.rare
          : filter === "other" ? p.tier === "silver" || p.tier === "bronze"
            : p.tier === filter;

// My Club: unopened packs, collection stats and every card pulled.
//
// - Header: trophy, title and four stats that count up the first time they are seen.
// - Unopened packs: a grid of small packs, each with an "Open" button in the pack colour.
// - Squad: filter row (segmented, scrolls sideways on phones), quick-sell for duplicates,
//   and a card grid. Filtering animates with shared layout (transform only); cards that
//   are sold shrink away. The per-card "Sell" button shows on hover with a mouse and is
//   always visible on touch screens, where there is no hover.
const POS = [["all", "All positions"], ["GK", "GK"], ["DEF", "DEF"], ["MID", "MID"], ["ATT", "ATT"]];
const LINE = { GK: ["GK"], DEF: ["CB", "LB", "RB"], MID: ["CM", "CDM", "CAM"], ATT: ["ST", "LW", "RW"] };
const SORTS = [["rating", "Rating: high to low"], ["low", "Rating: low to high"], ["value", "Quick-sell value"], ["new", "Newest first"]];

export default function Club({ owned, players, storage = [], protectedIds = [], onProtect, onOpen, onSell, onStorageToClub, onSellStorage, onInspect, embedded = false, squadIds = null, sbcIds = null, onCard, onSbcMany }) {
  const prot = new Set(protectedIds);
  const xi = squadIds || new Set(), sbc = sbcIds || new Set();
  // Multi-select: tick cards, then quick sell them or send them to a Squad Challenge at once.
  const [multi, setMulti] = useState(false), [sel, setSel] = useState(() => new Set()), [armSel, setArmSel] = useState(false);
  useEffect(() => { if (!multi) { setSel(new Set()); setArmSel(false); } }, [multi]);
  useEffect(() => { setSel(v => { const ids = new Set(players.map(p => p.uid)); const n = new Set([...v].filter(u => ids.has(u))); return n.size === v.size ? v : n; }); }, [players]);
  useEffect(() => { if (!armSel) return undefined; const t = setTimeout(() => setArmSel(false), 4000); return () => clearTimeout(t); }, [armSel]);
  const toggleSel = uid => { setArmSel(false); setSel(v => { const n = new Set(v); if (n.has(uid)) n.delete(uid); else n.add(uid); return n; }); };
  const [pos, setPos] = useState("all"), [sort, setSort] = useState("rating");
  const byId = Object.fromEntries(PACKS.map(p => [p.id, p]));
  const [filter, setFilter] = useState("all");
  const sm = useMedia("(min-width: 640px)");
  // packs and cards share one height so both rows read at the same scale (pack 240x348, card 300x440)
  const cardW = sm ? 116 : 100, packW = Math.round((cardW * 440 / 300) * 240 / 348);
  // "Quick sell all" asks once: the first press arms it for 4 s, the second sells.
  const [armAll, setArmAll] = useState(false);
  useEffect(() => { if (!armAll) return undefined; const t = setTimeout(() => setArmAll(false), 4000); return () => clearTimeout(t); }, [armAll]);

  // Best first. The first copy of a card is kept, later copies are duplicates.
  const { list, dupes, counts, unique } = useMemo(() => {
    const sorted = [...players].sort((a, b) => b.rating - a.rating || RANK[b.tier] - RANK[a.tier] || a.name.localeCompare(b.name));
    const seen = new Set(), counts = {}, dupes = [];
    for (const p of players) counts[cardKey(p)] = (counts[cardKey(p)] || 0) + 1;
    const list = sorted.map(p => { const k = cardKey(p), dup = seen.has(k); seen.add(k); if (dup) dupes.push(p); return { p, dup }; });
    return { list, dupes, counts, unique: new Set(players.filter(p => p.pid).map(p => p.pid)).size };
  }, [players]);
  // "Club only" cards (from club-only packs) cannot be quick sold.
  const sellDupes = dupes.filter(p => !p.clubOnly);
  const dupeValue = sellDupes.reduce((a, p) => a + sellValue(p), 0);
  const clubValue = players.filter(p => !p.clubOnly).reduce((a, p) => a + sellValue(p), 0);
  const allSellable = players.filter(p => !p.clubOnly && !prot.has(p.uid) && !xi.has(p.uid) && !sbc.has(p.uid)), allValue = allSellable.reduce((a, p) => a + sellValue(p), 0);
  const storeSellable = storage.filter(p => !p.clubOnly);
  const storeValue = storeSellable.reduce((a, p) => a + sellValue(p), 0);
  const order = useMemo(() => Object.fromEntries(players.map((p, i) => [p.uid, i])), [players]);
  const matching = useMemo(() => list.filter(({ p, dup }) => matches(filter, p, dup) && (pos === "all" || LINE[pos].includes(p.pos)))
    .sort((a, b) => sort === "low" ? a.p.rating - b.p.rating : sort === "value" ? sellValue(b.p) - sellValue(a.p) : sort === "new" ? order[a.p.uid] - order[b.p.uid] : 0),
    [list, filter, pos, sort, order]);
  // A club's collection grows without bound the longer someone plays, so the grid — same as the
  // admin's player-odds table and the squad picker below — renders in pages of 36 with a "Show
  // more" button instead of mounting every card at once; "Select all shown"/the empty-state
  // check still act on the whole filtered set (`matching`), only what's actually drawn is capped.
  const PAGE = 36;
  const [shownCount, setShownCount] = useState(PAGE);
  useEffect(() => setShownCount(PAGE), [filter, pos, sort]);
  const shown = matching.slice(0, shownCount);
  const filterOptions = FILTERS.map(([value, label]) => ({
    value, label,
    badge: value === "dupes" ? dupes.length || undefined : value === "all" ? players.length || undefined : undefined,
  }));

  return (
    <div className="space-y-section-sm">
      {/* header */}
      {!embedded && <Card as="section" tone={1} pad="none" radius="panel" className="overflow-hidden" aria-labelledby="club-title">
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[230px] opacity-45 [mask-image:linear-gradient(90deg,transparent,#000_45%)] sm:h-[300px] md:left-auto md:w-[72%] md:opacity-100 md:[mask-image:linear-gradient(90deg,transparent,#000_30%)]">
          <TrophyRoomScene className="h-full w-full" />
        </div>
        <div className="relative grid min-h-[230px] gap-6 p-5 sm:min-h-[300px] sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="flex min-w-0 items-center gap-4 sm:gap-6">

            <div className="min-w-0">
              <div className="text-label uppercase text-fg-3">Your trophy room</div>
              <h1 id="club-title" className="mt-1 font-display text-[clamp(2.5rem,6vw,3.5rem)] font-black uppercase italic leading-none text-fg-1">
                My <span className="text-brand-grad pr-1">Club</span>
              </h1>
              <p className="mt-2 text-small text-fg-2">{players.length} cards · {owned.length} unopened {owned.length === 1 ? "pack" : "packs"}</p>
            </div>
          </div>

        </div>
        <div className="relative grid grid-cols-2 gap-2 border-t border-line p-3 sm:grid-cols-4 sm:gap-3 sm:p-4">
          <Stat label="Cards" value={players.length} />
          <Stat label="Collection" value={`${unique} / ${DB_SIZE}`} progress={unique / DB_SIZE} />
          <Stat label="Duplicates" value={dupes.length} tone={dupes.length ? "danger" : "fg"} />
          <Stat label="Quick-sell value" value={clubValue} tone="gold" icon={<CoinIcon />} />
        </div>
      </Card>}

      {/* unopened packs */}
      <section aria-labelledby="packs-title">
        <SectionHeader title={<span id="packs-title">Unopened packs</span>} description="Packs you bought wait here. Open one to start the walkout."
          action={<Badge tone={owned.length ? "brand" : "neutral"} size="md">{owned.length} {owned.length === 1 ? "pack" : "packs"}</Badge>} />
        {owned.length ? (
          <ul className="grid justify-center gap-x-2 gap-y-3 sm:justify-start sm:gap-x-3" style={{ gridTemplateColumns: `repeat(auto-fill, ${packW + (sm ? 16 : 12)}px)` }}>
            <AnimatePresence initial={false}>
              {owned.map((o, i) => <OwnedPack key={o.uid} index={i} w={packW} pack={byId[o.id]} currency={o.currency} onOpen={() => onOpen(o.uid)} />)}
            </AnimatePresence>
          </ul>
        ) : <Empty text="No packs yet. Buy one in the store and it will appear here." />}
      </section>

      {/* duplicate storage: cards parked from the pack summary */}
      {storage.length > 0 && (
        <section aria-labelledby="storage-title">
          <SectionHeader title={<span id="storage-title">SBC storage · {storage.length}/50</span>}
            description="Duplicates you parked after an opening. Use them in Squad Challenges, move them to the club or quick sell them."
            action={
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="md" onClick={onStorageToClub}>Move all to club</Button>
                {storeSellable.length > 0 && (
                  <Button variant="gold" size="md" onClick={onSellStorage}
                    iconRight={<span className="inline-flex items-center gap-1 rounded-md bg-black/15 px-2 py-0.5 font-sans text-small font-bold"><CoinIcon className="h-4 w-4" />+{fmt(storeValue)}</span>}>
                    Quick sell {storeSellable.length}
                  </Button>
                )}
              </div>
            } />
          <ul className="grid justify-center gap-x-2 gap-y-3 sm:justify-start sm:gap-x-3" style={{ gridTemplateColumns: `repeat(auto-fill, ${cardW}px)` }}>
            {storage.map(p => (
              <li key={p.uid} className="relative">
                <PlayerCard p={p} w={cardW} glow={RARITY[p.tier].neon} />
                {p.clubOnly && <Badge variant="solid" tone="neutral" size="sm" className="absolute -top-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap !bg-fg-1 !text-bg-0 shadow-e1">Club only</Badge>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* squad */}
      <section aria-labelledby="squad-title">
        <SectionHeader title={<span id="squad-title">My squad</span>}
          description="Every card you pulled, highest rated first. Sell duplicates for coins to open more packs."
          action={
            <div className="flex flex-wrap justify-end gap-2">
            {onCard && players.length > 0 && (
              <Button variant={multi ? "primary" : "outline"} size="lg" onClick={() => setMulti(v => !v)} icon={multi ? <XIcon className="h-4 w-4" /> : <CheckSquare className="h-4 w-4" />} aria-pressed={multi}>
                {multi ? "Done selecting" : "Multi-select"}
              </Button>
            )}
            {!multi && allSellable.length > 0 && (
              <Button variant={armAll ? "danger" : "outline"} size="lg" onClick={() => { if (armAll) { setArmAll(false); onSell(allSellable.map(p => p.uid)); } else setArmAll(true); }}
                aria-label={armAll ? `Confirm: quick sell all ${allSellable.length} cards` : `Quick sell all ${allSellable.length} cards`}
                iconRight={<span className="inline-flex items-center gap-1 rounded-md bg-black/15 px-2 py-0.5 font-sans text-small font-bold"><CoinIcon className="h-4 w-4" />+{fmt(allValue)}</span>}>
                {armAll ? "Confirm sell all" : `Quick sell all ${allSellable.length}`}
              </Button>
            )}
            <AnimatePresence>
              {!multi && sellDupes.length > 0 && (
                <motion.div key="sell" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }} transition={spring.snappy}>
                  <Button variant="gold" size="lg" sheen magnetic onClick={() => onSell(sellDupes.map(p => p.uid))}
                    iconRight={<span className="inline-flex items-center gap-1 rounded-md bg-black/15 px-2 py-0.5 font-sans text-small font-bold"><CoinIcon className="h-4 w-4" />+{fmt(dupeValue)}</span>}>
                    Quick sell {sellDupes.length}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          } />

        {players.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <Segmented size="sm" label="Filter cards" value={filter} onChange={setFilter} options={filterOptions} />
            <select value={pos} onChange={e => setPos(e.target.value)} aria-label="Position" className="h-9 rounded-field border border-line bg-bg-1/70 px-2.5 text-[13px] font-semibold text-fg-2 outline-none focus:border-brand/60">
              {POS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <select value={sort} onChange={e => setSort(e.target.value)} aria-label="Sort" className="h-9 rounded-field border border-line bg-bg-1/70 px-2.5 text-[13px] font-semibold text-fg-2 outline-none focus:border-brand/60">
              {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        )}

        {players.length ? (
          <LayoutGroup>
            {/* layout on the <ul> itself asked Framer to FLIP-measure the whole grid's own box
                every time any card inside it changed, on top of the per-card `layout` below that
                actually produces the reorder/reflow animation — redundant on a grid that can now
                hold several dozen cards at once, so only the per-card one is kept. */}
            <motion.ul className="grid justify-center gap-x-2 gap-y-3 sm:justify-start sm:gap-x-3"
              style={{ gridTemplateColumns: `repeat(auto-fill, ${cardW}px)` }}>
              <AnimatePresence mode="popLayout" initial={false}>
                {shown.map(({ p, dup }, i) => (
                  <SquadCard key={p.uid} xi={xi.has(p.uid)} inSbc={sbc.has(p.uid)} multi={multi} picked={sel.has(p.uid)} onCard={onCard && (() => (multi ? toggleSel(p.uid) : onCard(p)))} p={p} dup={dup} count={counts[cardKey(p)]} w={cardW} index={i} onSell={() => onSell([p.uid])} prot={prot.has(p.uid)} onProtect={onProtect && (() => onProtect(p.uid))} onInspect={onInspect && (() => onInspect(p))} />
                ))}
              </AnimatePresence>
            </motion.ul>
          </LayoutGroup>
        ) : <Empty text="Your squad is empty. Players from opened packs will be kept here." />}
        {players.length > 0 && !matching.length && <Empty text="No cards match this filter." />}
        {shownCount < matching.length && (
          <div className="mt-4 text-center">
            <Button variant="outline" size="md" onClick={() => setShownCount(n => n + PAGE)}>Show more ({matching.length - shownCount} left)</Button>
          </div>
        )}
        <AnimatePresence>
          {multi && (
            <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={spring.snappy}
              className="sticky bottom-3 z-30 mt-4 flex flex-wrap items-center gap-2 rounded-[14px] border border-line-strong bg-bg-1/95 p-2.5 shadow-e3 backdrop-blur-md">
              {(() => {
                const picked = players.filter(p => sel.has(p.uid)), sellable = picked.filter(p => !p.clubOnly), gain = sellable.reduce((a, p) => a + sellValue(p), 0);
                return (
                  <>
                    <span className="px-2 text-[13px] font-semibold text-fg-1">{`${picked.length} selected`}</span>
                    <button type="button" onClick={() => setSel(new Set(matching.map(x => x.p.uid)))} className="text-[12px] font-semibold text-fg-3 hover:text-fg-1">Select all shown</button>
                    {sel.size > 0 && <button type="button" onClick={() => setSel(new Set())} className="text-[12px] font-semibold text-fg-3 hover:text-fg-1">Clear</button>}
                    <div className="ml-auto flex flex-wrap gap-2">
                      <Button size="md" variant="outline" icon={<Puzzle className="h-4 w-4" />} disabled={!picked.length} onClick={() => onSbcMany?.(picked.map(p => p.uid))}>Send selected to SBC</Button>
                      <Button size="md" variant={armSel ? "danger" : "gold"} disabled={!sellable.length}
                        onClick={() => { if (!armSel) { setArmSel(true); return; } setArmSel(false); onSell(sellable.map(p => p.uid)); setSel(new Set()); }}
                        iconRight={<span className="inline-flex items-center gap-1 rounded-md bg-black/15 px-2 py-0.5 font-sans text-small font-bold"><CoinIcon className="h-4 w-4" />+{fmt(gain)}</span>}>
                        {armSel ? `Confirm: sell ${sellable.length}` : `Quick sell selected (${sellable.length})`}
                      </Button>
                    </div>
                    {picked.length > sellable.length && <p className="w-full px-2 text-[11px] text-fg-3">Club only cards are skipped when selling.</p>}
                  </>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

// One unopened pack. The pack tilts with the mouse; "Open" uses the pack's colour.
function OwnedPack({ pack, index, w, onOpen }) {
  const ref = useRef(null);
  usePauseOffscreen(ref);
  return (
    <motion.li ref={ref} layout
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18, ease: ease.in } }}
      transition={{ duration: 0.45, delay: staggerDelay(index), ease: ease.out }}>
      <Card tone={1} pad="none" interactive spot={hexToRgb(pack.theme.a)} className="flex h-full flex-col items-center gap-1.5 p-1.5 [perspective:900px] sm:p-2">
        <PackVisual pack={pack} w={w} particles={false} interactive />
        <div className="w-full min-w-0 truncate text-center font-display text-[11px] font-bold uppercase leading-none text-fg-1 sm:text-[12px]" title={pack.name}>{pack.name}</div>
        <Button size="sm" block onClick={onOpen} aria-label={`Open ${pack.name}`} className="mt-auto !h-7 !px-1 !text-[11px] uppercase tracking-[.12em] !text-bg-0"
          style={{ background: `linear-gradient(135deg, #fff, ${pack.theme.a})`, boxShadow: `inset 0 1px 0 rgb(255 255 255 / .6), 0 8px 24px -10px ${pack.theme.a}` }}>
          Open
        </Button>
      </Card>
    </motion.li>
  );
}

// One card in the squad grid, with its duplicate / count badge and a sell button.
function SquadCard({ p, dup, count, w, index, onSell, prot, onProtect, onInspect, xi, inSbc, multi, picked, onCard }) {
  return (
    <motion.li layout className="group relative"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.4, delay: Math.min(index, 16) * 0.02, ease: ease.out } }}
      exit={{ opacity: 0, scale: 0.6, y: -24, transition: { duration: 0.25, ease: ease.in } }}
      transition={spring.soft}>
      <button type="button" onClick={onCard || onInspect} aria-pressed={multi ? picked : undefined} aria-label={multi ? `${picked ? "Unselect" : "Select"} ${p.first} ${p.name}` : `Details: ${p.first} ${p.name}, ${p.rating}`}
        className={`block rounded-[12px] outline-none transition-[transform,opacity] focus-visible:ring-2 focus-visible:ring-brand ${multi && !picked ? "opacity-60" : ""} ${multi && picked ? "ring-2 ring-brand ring-offset-2 ring-offset-bg-0" : ""}`}>
        <PlayerCard p={p} w={w} glow={RARITY[p.tier].neon} interactive={!multi} />
      </button>
      {multi && <span aria-hidden="true" className={`pointer-events-none absolute left-1.5 top-1.5 z-20 grid h-6 w-6 place-items-center rounded-md shadow-e1 ${picked ? "bg-brand text-bg-0" : "bg-bg-0/85 text-fg-3 ring-1 ring-line"}`}>{picked ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}</span>}
      {/* status: green shield = in the squad, yellow puzzle = in a Squad Challenge squad */}
      {(xi || inSbc) && (
        <span className="absolute -right-1.5 -top-1.5 z-10 flex gap-0.5">
          {xi && <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald text-bg-0 shadow-e1" title="In your squad"><Shield className="h-3.5 w-3.5" /></span>}
          {inSbc && <span className="grid h-6 w-6 place-items-center rounded-full bg-gold text-bg-0 shadow-e1" title="In a Squad Challenge squad"><Puzzle className="h-3.5 w-3.5" /></span>}
        </span>
      )}
      {/* protect: Squad Challenges auto-fill and templates never use protected cards */}
      {onProtect && !multi && (
        <button type="button" onClick={onProtect} aria-pressed={prot} aria-label={prot ? `Unprotect ${p.name}` : `Protect ${p.name} from Squad Challenges`} title={prot ? "Protected from Squad Challenges" : "Protect from Squad Challenges"}
          className={`pressable absolute -left-1.5 -top-1.5 z-10 grid h-7 w-7 place-items-center rounded-full shadow-e1 transition-colors ${prot ? "bg-brand text-bg-0" : "bg-bg-0/80 text-fg-3 ring-1 ring-line hover:text-fg-1 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"}`}>
          <Lock className="h-3.5 w-3.5" />
        </button>
      )}
      {dup
        ? <Badge variant="solid" tone="danger" size="sm" className="absolute -top-1.5 left-1/2 -translate-x-1/2 shadow-e1">Duplicate</Badge>
        : count > 1 && <Badge variant="solid" tone="neutral" size="sm" className="absolute -top-1.5 left-1/2 -translate-x-1/2 !bg-fg-1 !text-bg-0 shadow-e1">×{count}</Badge>}
      {/* touch: a button under the card; mouse: an overlay that appears on hover */}
      {multi ? null : p.clubOnly ? (
        <div className="mt-1.5 flex h-7 items-center justify-center rounded-field text-[11px] font-bold uppercase tracking-wider text-fg-3 ring-1 ring-inset ring-line [@media(hover:hover)_and_(pointer:fine)]:hidden">Club only</div>
      ) : <button type="button" onClick={onSell} aria-label={`Sell ${p.name} for ${fmt(sellValue(p))} coins`}
        className={[
          "pressable mt-1.5 flex h-7 w-full items-center justify-center gap-1 rounded-field bg-bg-1/80 text-[11px] font-bold uppercase tracking-wider text-gold ring-1 ring-inset ring-gold/30",
          "transition-opacity duration-hover ease-out hover:bg-bg-0 focus-visible:opacity-100",
          "[@media(hover:hover)_and_(pointer:fine)]:absolute [@media(hover:hover)_and_(pointer:fine)]:inset-x-2.5 [@media(hover:hover)_and_(pointer:fine)]:bottom-2.5",
          "[@media(hover:hover)_and_(pointer:fine)]:mt-0 [@media(hover:hover)_and_(pointer:fine)]:w-auto [@media(hover:hover)_and_(pointer:fine)]:bg-bg-0/85",
          "[@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100",
        ].join(" ")}>
        Sell <CoinIcon className="h-3.5 w-3.5" />{fmt(sellValue(p))}
      </button>}
    </motion.li>
  );
}

function Empty({ text }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-panel border border-dashed border-line-strong bg-bg-1/40 px-6 py-12 text-center text-body text-fg-2">
      <Whistle className="w-16 opacity-80" />{text}
    </div>
  );
}
