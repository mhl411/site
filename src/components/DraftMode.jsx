import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { track } from "../analytics.js";
import { Swords, Crown, Trophy, Ticket, Play, Flag, Goal, Shield, ChevronRight, X, Zap, Users, Star, Dices, FastForward, Share2 } from "lucide-react";
import Pitch from "./Pitch.jsx";
import DraftMatch from "./DraftMatch.jsx";
import PlayerCard from "./PlayerCard.jsx";
import PackVisual from "./PackVisual.jsx";
import Modal from "./Modal.jsx";
import { CoinIcon } from "./Icons.jsx";
import { Button, Card, Badge } from "../ui/index.js";
import { ease, spring } from "../motion.js";
import { fmt, fmtShort, packById } from "../data.js";
import { FORMATIONS } from "../sbc.js";
import { sfx } from "../sfx.js";
import {
  DRAFT_COST, ROUNDS, REWARDS, formationChoices, captainChoices, captainSlot, slotChoices, squadStats, winChance, opponentName, BENCH, benchChoices, simulateMatch,
} from "../draft.js";

// Football Draft. The run is saved in the parent state (s.draft) after every step, so a
// reload never loses a paid entry.
//   phases: formation → captain → build → bracket → done
// Every pid already drafted into the captain slot, a filled XI slot or the bench — used so
// the same footballer is never offered or placed twice in one Draft squad. `exceptId` leaves
// out one slot's own occupant, so re-opening an already-filled slot to replace its player
// doesn't count that player against himself.
const draftedPids = (d, exceptId) => {
  const set = new Set();
  for (const [id, p] of Object.entries(d?.squad || {})) if (p?.pid && id !== exceptId) set.add(p.pid);
  for (const [id, p] of Object.entries(d?.bench || {})) if (p?.pid && id !== exceptId) set.add(p.pid);
  return set;
};

export default function DraftMode({ coins, tokens = 0, trophies = 0, draft, onSave, onPay, onClaim, onTopUp, onMatch }) {
  const [picker, setPicker] = useState(null);
  const [dupeWarn, setDupeWarn] = useState(null);
  const d = draft;
  const st = useMemo(() => (d?.formation ? squadStats(d.formation, d.squad || {}) : null), [d?.formation, d?.squad]);

  const start = withToken => {
    if (!withToken && coins < DRAFT_COST) return onTopUp();
    onPay(withToken ? "token" : "coins");
    track("start_simulation", { mode: "draft" });
    onSave({ phase: "formation", formations: formationChoices(), squad: {}, results: [], round: 0, started: Date.now() });
  };
  const chooseFormation = f => { track("save_tactics", { formation: f }); onSave({ ...d, phase: "captain", formation: f, captains: captainChoices(f) }); };
  const chooseCaptain = p => { const slot = captainSlot(d.formation, p); onSave({ ...d, phase: "build", captain: p.uid, squad: { [slot]: { ...p, captain: true } }, offers: {} }); };
  // Tapping an empty slot deals 5 cards as before; tapping an already-filled slot deals a
  // fresh 5-card fan too, so a drafted player can be swapped out at any time before the
  // knockout starts. Freshly dealt every time a filled slot reopens, since its own previous
  // occupant is no longer "offered and declined" the way an untouched slot's cards are.
  const openSlot = id => {
    const filled = !!(d.squad[id] || d.bench?.[id]);
    const exclude = draftedPids(d, id);
    const fresh = BENCH.includes(id) ? benchChoices(exclude) : slotChoices(d.formation, id, exclude);
    const offers = filled || !d.offers?.[id] ? { ...(d.offers || {}), [id]: fresh } : d.offers;
    if (offers !== d.offers) onSave({ ...d, offers });
    setDupeWarn(null); setPicker(id);
  };
  const choosePlayer = p => {
    const id = picker;
    // Defensive: offers for two different empty slots can be generated before either is
    // filled, so the same player could appear in both — the actual placement is still
    // blocked here even if it slipped through into the offered fan. Replacing a slot's own
    // current occupant is allowed (exceptId leaves him out of this check).
    if (p.pid && draftedPids(d, id).has(p.pid)) { setDupeWarn(p); return; }
    setPicker(null); setDupeWarn(null);
    track("update_squad", { mode: "draft", slot: id });
    const offers = { ...d.offers }; delete offers[id];
    if (BENCH.includes(id)) onSave({ ...d, bench: { ...(d.bench || {}), [id]: p }, offers });
    else onSave({ ...d, squad: { ...d.squad, [id]: p }, offers });
  };
  const toBracket = () => onSave({ ...d, phase: "bracket", opps: ROUNDS.map((_, i) => opponentName(i)), ovr: st.ovr, chem: st.chem });
  // Fills every still-empty XI slot and sub with a random pick from that slot's own 5-card
  // fan — never touches a slot the user already filled. Each slot's exclusion set grows as
  // it goes (same dedup rule as a manual pick), so the finished squad never repeats a player.
  const autoFillSquad = () => {
    const squad = { ...d.squad }, bench = { ...(d.bench || {}) };
    for (const s of FORMATIONS[d.formation].slots) {
      if (squad[s.id]) continue;
      const exclude = draftedPids({ squad, bench });
      const offers = slotChoices(d.formation, s.id, exclude);
      squad[s.id] = offers[Math.floor(Math.random() * offers.length)];
    }
    for (const id of BENCH) {
      if (bench[id]) continue;
      const exclude = draftedPids({ squad, bench });
      const offers = benchChoices(exclude);
      bench[id] = offers[Math.floor(Math.random() * offers.length)];
    }
    setPicker(null); setDupeWarn(null);
    onSave({ ...d, squad, bench, offers: {} });
  };

  if (!d) return <Entry coins={coins} tokens={tokens} trophies={trophies} onStart={start} />;
  return (
    <div className="space-y-3">
      <Steps phase={d.phase} />
      {d.phase === "formation" && <FormationPick list={d.formations} onPick={chooseFormation} />}
      {d.phase === "captain" && <CaptainPick formation={d.formation} list={d.captains} onPick={chooseCaptain} />}
      {d.phase === "build" && (
        <div className="grid gap-4 xl:grid-cols-[210px_minmax(0,640px)_210px] xl:justify-center">
          <div className="order-2 xl:order-1"><SquadPanel st={st} d={d} onPlay={toBracket} /></div>
          <div className="order-1 min-w-0 xl:order-2">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-fg-3">
              <span className="font-display text-[1rem] font-bold uppercase tracking-wide text-fg-2">{d.formation}</span>
              <span className="hidden sm:inline">Tap an empty slot to see 5 cards</span>
              {(FORMATIONS[d.formation].slots.some(s => !d.squad[s.id]) || BENCH.some(id => !d.bench?.[id])) && (
                <Button size="sm" variant="ghost" icon={<Dices />} onClick={autoFillSquad}>Auto-fill squad</Button>
              )}
            </div>
            <Pitch formation={d.formation} squad={d.squad} per={st.per} onSlot={openSlot} active={picker} />
          </div>
          <div className="order-3 space-y-3">
            <Bench bench={d.bench || {}} onSlot={openSlot} />
            <Opponents st={st} />
          </div>
        </div>
      )}
      {(d.phase === "bracket" || d.phase === "done") && <Bracket d={d} onSave={onSave} onClaim={onClaim} onMatch={onMatch} />}
      <PickFan open={!!picker} slot={picker} cards={picker ? d.offers?.[picker] || [] : []} onPick={choosePlayer} onClose={() => { setPicker(null); setDupeWarn(null); }} dupeWarn={dupeWarn}
        current={picker ? d.squad[picker] || d.bench?.[picker] : null} />
    </div>
  );
}

// ---- entry ------------------------------------------------------------------------
function Entry({ coins, tokens, trophies, onStart }) {
  return (
    <div className="space-y-5">
      <Card as="section" tone={1} pad="none" radius="card" className="hero-pop overflow-hidden" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: ease.out }}>
        <div className="relative grid grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge tone="neutral" icon={<Swords />}>Game mode</Badge>
              {trophies > 0 && <Badge tone="gold" icon={<Trophy />}>{trophies} Draft {trophies === 1 ? "title" : "titles"}</Badge>}
            </div>
            <h1 className="font-display text-[clamp(2.5rem,5vw,4.25rem)] font-black uppercase leading-[.9] text-fg-1">Football <span className="text-gold pr-1">Draft</span></h1>
            <p className="mt-3 max-w-prose text-body text-fg-2">Draft a squad one pick at a time, then win four knockout matches in a row. The stronger and better linked your XI, the better your chances.</p>
            <ol className="mt-5 grid gap-2 text-small text-fg-2 sm:grid-cols-2">
              {[["1", "Pay the entry", `${fmtShort(DRAFT_COST)} coins or a Draft Token`], ["2", "Pick a formation", "1 of 5 tactics"], ["3", "Pick a captain", "1 of 5 cards rated 94–97"], ["4", "Fill 10 slots + 3 subs", "1 of 5 cards for each slot"], ["5", "Play the knockout", "Live radar, key decisions, subs"], ["6", "Collect rewards", "Better the further you go"]].map(([n, a, b]) => (
                <li key={n} className="flex items-start gap-2.5 rounded-card border border-line bg-bg-1 p-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-field bg-bg-3 font-display tabular-nums font-bold text-gold">{n}</span>
                  <span className="leading-tight"><b className="block font-semibold text-fg-1">{a}</b><span className="text-[12px] text-fg-3">{b}</span></span>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="gold" size="lg" icon={<CoinIcon />} onClick={() => onStart(false)}>
                {coins >= DRAFT_COST ? `Start draft · ${fmt(DRAFT_COST)}` : "Top up to start"}
              </Button>
              {tokens > 0 && <Button variant="emerald" size="lg" icon={<Ticket />} onClick={() => onStart(true)}>Use Draft Token · {tokens}</Button>}
            </div>
          </div>
          <RewardTable />
        </div>
      </Card>
    </div>
  );
}

function RewardTable({ wins = -1 }) {
  return (
    <div className="min-w-0 rounded-card border border-line bg-bg-0/40 p-4">
      <h2 className="mb-3 flex items-center gap-2 font-display text-[1.25rem] font-bold uppercase text-fg-1"><Trophy className="h-4 w-4 text-gold" />Rewards</h2>
      <ul>
        {REWARDS.map((r, i) => (
          <li key={i} className={`flex items-center gap-3 border-b border-line px-2 py-2 text-small ${i === wins ? "bg-gold/10" : ""}`}>
            <span className={`w-14 shrink-0 font-display text-[1rem] font-bold uppercase ${i === 4 ? "text-gold" : "text-fg-2"}`}>{i === 4 ? "Champ" : `${i} win${i === 1 ? "" : "s"}`}</span>
            <span className="min-w-0 flex-1 truncate text-fg-2">{r.label}{r.trophy && " + trophy"}</span>
            <span className="num flex shrink-0 items-center gap-1 font-semibold text-fg-1"><CoinIcon className="h-3.5 w-3.5" />{fmtShort(r.coins)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[11px] text-fg-3">2 wins pay back the entry. Coins and packs are demo items.</p>
    </div>
  );
}

// ---- progress ---------------------------------------------------------------------
const PHASES = [["formation", "Formation"], ["captain", "Captain"], ["build", "Squad"], ["bracket", "Knockout"], ["done", "Rewards"]];
function Steps({ phase }) {
  const at = PHASES.findIndex(p => p[0] === phase);
  return (
    <ol className="flex items-center justify-center gap-1 overflow-x-auto text-[10px] font-semibold uppercase tracking-wide" aria-label="Draft progress">
      {PHASES.map(([id, label], i) => (
        <li key={id} className="flex shrink-0 items-center gap-1.5">
          <span aria-current={i === at ? "step" : undefined} className={`rounded-field px-2 py-0.5 ${i === at ? "bg-gold text-bg-0" : i < at ? "bg-emerald/15 text-emerald" : "bg-white/[.05] text-fg-3"}`}>{label}</span>
          {i < PHASES.length - 1 && <ChevronRight className="h-3 w-3 text-fg-3" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

// ---- formation --------------------------------------------------------------------
function MiniFormation({ f }) {
  return (
    <svg viewBox="0 0 100 133" className="w-full" aria-hidden="true">
      <rect x="3" y="3" width="94" height="127" rx="4" fill="#06231a" stroke="rgb(25 245 166 / .35)" strokeWidth="1" />
      <line x1="3" y1="66.5" x2="97" y2="66.5" stroke="rgb(25 245 166 / .25)" /><circle cx="50" cy="66.5" r="9" fill="none" stroke="rgb(25 245 166 / .25)" />
      {FORMATIONS[f].slots.map(s => <circle key={s.id} cx={s.x} cy={s.y * 1.33} r="4.2" fill={s.pos === "GK" ? "#fcd34d" : "#19F5A6"} stroke="#022c22" strokeWidth="1" />)}
    </svg>
  );
}
function FormationPick({ list, onPick }) {
  return (
    <Card tone={1} pad="md">
      <h2 className="font-display text-display-m uppercase text-fg-1">Pick a formation</h2>
      <p className="mt-1 text-small text-fg-3">Chemistry depends on players sitting in their natural positions and on links with neighbours.</p>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {list.map((f, i) => (
          <motion.button key={f} type="button" onClick={() => onPick(f)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.pop, delay: i * 0.06 }}
            whileHover={{ y: -6 }} whileTap={{ scale: 0.97 }}
            className="group rounded-card border border-line bg-bg-2/40 p-3 text-center transition-colors hover:border-brand/60 hover:bg-brand/[.06]">
            <div className="mx-auto w-[78%]"><MiniFormation f={f} /></div>
            <div className="mt-2 font-display text-[1.5rem] font-black text-fg-1 group-hover:text-brand">{f}</div>
          </motion.button>
        ))}
      </div>
    </Card>
  );
}

// ---- card fan ---------------------------------------------------------------------
// Five cards dealt from the centre into a fan (rotate + lift on a spring). On phones the
// fan flattens into a scrollable row.
function Fan({ cards, onPick, w = 150 }) {
  const [hover, setHover] = useState(null);
  const [flat] = useState(() => window.matchMedia("(max-width: 639px)").matches);
  return (
    <div className="flex snap-x gap-3 overflow-x-auto px-1 pb-10 pt-8 sm:pt-20 sm:justify-center sm:gap-0 sm:overflow-visible">
      {cards.map((p, i) => {
        const k = i - (cards.length - 1) / 2;
        return (
          <motion.button key={p.uid} type="button" onClick={() => onPick(p)} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            aria-label={`Pick ${p.first} ${p.name}, ${p.rating} ${p.pos}`}
            initial={{ opacity: 0, y: 80, rotate: 0, x: -k * (w * 0.8), scale: 0.7 }}
            animate={{ opacity: 1, y: flat ? 0 : hover === i ? -26 : Math.abs(k) * 10, rotate: flat ? 0 : k * 7, x: 0, scale: hover === i ? 1.06 : 1, zIndex: hover === i ? 10 : 5 - Math.abs(k) }}
            transition={{ ...spring.pop, delay: hover === null ? 0.05 + i * 0.07 : 0 }}
            style={{ transformOrigin: "50% 120%" }}
            className="relative shrink-0 snap-center rounded-card outline-none focus-visible:ring-2 focus-visible:ring-gold sm:-mx-2">
            <PlayerCard p={p} w={w} glow={p.tier !== "gold"} />
          </motion.button>
        );
      })}
    </div>
  );
}

function CaptainPick({ formation, list, onPick }) {
  return (
    <Card tone={1} pad="md" className="overflow-hidden">
      <div className="relative">
        <h2 className="flex items-center gap-2 font-display text-display-m uppercase text-fg-1"><Crown className="h-5 w-5 text-gold" />Pick your captain</h2>
        <p className="mt-1 text-small text-fg-3">{formation} · Legends and Season Stars rated 94–97. He takes the slot that fits his position.</p>
        <Fan cards={list} onPick={onPick} w={160} />
      </div>
    </Card>
  );
}

function PickFan({ open, slot, cards, onPick, onClose, dupeWarn, current }) {
  return (
    <Modal open={open} onClose={onClose} width={920} label={`Pick a player for ${slot}`} title={`Pick a player · ${slot || ""}`}>
      <div className="px-5 pb-4 sm:px-6">
        <p className="text-small text-fg-3">
          {current ? <>Pick one to replace <b className="text-fg-1">{current.first} {current.name}</b>. The others are gone for this draft.</> : "Pick one. The others are gone for this draft."}
        </p>
        {dupeWarn && <p className="mt-2 rounded-field border border-danger/40 bg-danger/[.08] px-3 py-2 text-small font-semibold text-danger">This player is already in your squad: {dupeWarn.first} {dupeWarn.name}.</p>}
        <Fan cards={cards} onPick={onPick} w={140} />
      </div>
    </Modal>
  );
}

// ---- bench -----------------------------------------------------------------------
function Bench({ bench, onSlot }) {
  return (
    <div className="rounded-card border border-line bg-bg-1/60 p-2.5">
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[.06em] text-fg-3">Bench · 3 subs</div>
      <div className="flex justify-center gap-2 xl:flex-col xl:items-center">
        {BENCH.map(id => {
          const p = bench[id];
          return (
            <button key={id} type="button" onClick={() => onSlot(id)} aria-label={p ? `${id}: ${p.first} ${p.name}, ${p.rating}. Change sub` : `${id}: empty. Add a sub`}
              className="pressable group relative w-[64px] rounded-field outline-none focus-visible:ring-2 focus-visible:ring-brand">
              {p ? <PlayerCard p={p} w={64} glow={false} /> : (
                <div className="grid aspect-[100/140] place-items-center rounded-field border border-dashed border-white/20 bg-bg-1 transition-colors group-hover:border-brand">
                  <span className="font-display text-[11px] font-bold uppercase tracking-wide text-fg-3">Sub {id.slice(1)}</span>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- squad panel ------------------------------------------------------------------
function Meter({ label, value, max, tint }) {
  return (
    <div>
      <div className="flex items-baseline justify-between"><span className="text-[10px] font-bold uppercase tracking-[.06em] text-fg-3">{label}</span><span className={`font-display text-[1.375rem] font-black leading-none ${tint}`}>{value}<span className="text-[.8rem] text-fg-3">/{max}</span></span></div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full origin-left rounded-full bg-current transition-transform duration-page ease-out" style={{ transform: `scaleX(${Math.min(1, value / max)})` }} /></div>
    </div>
  );
}
function SquadPanel({ st, d, onPlay }) {
  const subs = Object.keys(d.bench || {}).length, ready = st.filled === 11 && subs === 3;
  return (
    <div className="space-y-3 rounded-card border border-line bg-bg-1/60 p-3 xl:sticky xl:top-28">
      <div className="text-gold"><Meter label="Rating" value={st.ovr} max={99} tint="text-gold" /></div>
      <div className="text-emerald"><Meter label="Chemistry" value={st.chem} max={33} tint="text-emerald" /></div>
      <div className="space-y-0.5 text-[12px]">
        <div className="flex justify-between"><span className="text-fg-3">Starting XI</span><span className="num text-fg-1">{st.filled}/11</span></div>
        <div className="flex justify-between"><span className="text-fg-3">Bench</span><span className="num text-fg-1">{subs}/3</span></div>
        <div className="flex justify-between"><span className="text-fg-3">Final (est.)</span><span className="num text-fg-1">{Math.round(winChance(st.ovr, st.chem, 3) * 100)}%</span></div>
      </div>
      <Button variant="gold" size="sm" block disabled={!ready} icon={<Swords />} onClick={onPlay}>
        {ready ? "To battle" : `${11 - st.filled + 3 - subs} left`}
      </Button>
    </div>
  );
}

function Opponents({ st }) {
  return (
    <div className="rounded-card border border-line bg-bg-1/60 p-2.5">
      <div className="mb-1.5 text-[10px] font-bold uppercase tracking-[.06em] text-fg-3">Opponents</div>
      <ul className="space-y-1 text-[12px]">
        {ROUNDS.map((r, i) => (
          <li key={r.id} className="flex items-center justify-between gap-2">
            <span className="text-fg-3">{r.short} · {r.opp}</span>
            <span className="num font-semibold text-fg-2">{Math.round(winChance(st.ovr, st.chem, i) * 100)}%</span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 text-[10px] leading-snug text-fg-3">Estimates from 3,000 simulated matches. Your decisions change them.</p>
    </div>
  );
}

// ---- knockout ---------------------------------------------------------------------
function Bracket({ d, onSave, onClaim, onMatch }) {
  const [live, setLive] = useState(false);
  const wins = d.results.filter(r => r.win).length, over = d.phase === "done";
  const round = d.results.length;
  const finish = r => {
    const results = [...d.results, { ...r, opp: d.opps[round] }];
    const done = !r.win || results.length === 4;
    if (r.win) sfx.fanfare(results.length === 4); else sfx.lose();
    onMatch?.(r);
    track("play_match", { mode: "draft", round: results.length, win: !!r.win });
    onSave({ ...d, results, phase: done ? "done" : "bracket" });
    setLive(false);
  };
  // For anyone who'd rather not sit through the interactive knockout: resolves every
  // remaining round at once with the same model behind the pre-match win%, straight to
  // either elimination or the champion screen.
  const simulateRest = () => {
    track("play_match", { mode: "draft", simulated: true });
    let results = [...d.results], r = round, eliminated = false;
    while (r < 4) {
      const res = simulateMatch(d.ovr, d.chem, r);
      results = [...results, { ...res, opp: d.opps[r] }];
      onMatch?.(res);
      r++;
      if (!res.win) { eliminated = true; break; }
    }
    if (eliminated) sfx.lose(); else sfx.fanfare(true);
    onSave({ ...d, results, phase: eliminated || results.length === 4 ? "done" : "bracket" });
    setLive(false);
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[190px_minmax(0,860px)_190px] xl:justify-center">
      {/* bracket path */}
      <ol className="order-2 grid grid-cols-4 gap-1.5 xl:order-1 xl:grid-cols-1 xl:self-start" aria-label="Knockout path">
        {ROUNDS.map((r, i) => {
          const res = d.results[i], cur = i === round && !over;
          return (
            <li key={r.id} className={`rounded-card border px-2.5 py-1.5 text-[11px] ${res ? (res.win ? "border-emerald/40 bg-emerald/[.06]" : "border-danger/40 bg-danger/[.06]") : cur ? "border-gold/60 bg-gold/[.07]" : "border-line bg-bg-1/50"}`}>
              <div className="flex items-center justify-between gap-1">
                <span className="font-bold uppercase tracking-[.12em] text-fg-3">{r.short}</span>
                <span className={`num font-display text-[13px] font-bold ${res ? (res.win ? "text-emerald" : "text-danger") : "text-fg-3"}`}>
                  {res ? `${res.us}–${res.them}${res.pens ? "p" : ""}` : i === 3 ? <Trophy className="h-3.5 w-3.5" /> : "—"}
                </span>
              </div>
              <div className="truncate text-fg-2">{d.opps[i]}</div>
            </li>
          );
        })}
      </ol>

      {/* match centre */}
      <Card tone={1} pad="md" className="order-1 min-w-0 overflow-hidden xl:order-2">
        {live ? <DraftMatch key={round} d={d} round={round} onFinish={finish} /> : over ? (
          <Summary wins={wins} onClaim={() => onClaim(wins)} />
        ) : (
          <div className="flex flex-col items-center gap-4 py-6 text-center">
            <div className="text-[11px] font-bold uppercase tracking-[.06em] text-fg-3">{ROUNDS[round].label}</div>
            <div className="flex items-center gap-5 font-display text-[1.5rem] font-black uppercase text-fg-1 sm:text-[2rem]">
              <span>Your XI <span className="text-gold">{d.ovr}</span></span><span className="text-fg-3">vs</span><span>{d.opps[round]} <span className="text-fg-2">{ROUNDS[round].opp}</span></span>
            </div>
            <div className="text-small text-fg-3">Estimated win chance <b className="text-fg-1">{Math.round(winChance(d.ovr, d.chem, round) * 100)}%</b> · you decide the key moments</div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="emerald" size="lg" icon={<Play />} onClick={() => setLive(true)}>Kick off</Button>
              <Button variant="ghost" size="lg" icon={<FastForward />} onClick={simulateRest}>Simulate to the end</Button>
            </div>
          </div>
        )}
      </Card>

      <aside className="order-3 space-y-2 text-[11px] xl:self-start">
        <div className="rounded-card border border-line bg-bg-1/50 p-2.5">
          <div className="flex justify-between"><span className="text-fg-3">Formation</span><b className="text-fg-1">{d.formation}</b></div>
          <div className="flex justify-between"><span className="text-fg-3">Rating</span><b className="text-gold">{d.ovr}</b></div>
          <div className="flex justify-between"><span className="text-fg-3">Chemistry</span><b className="text-emerald">{d.chem}/33</b></div>
        </div>
        <ul className="space-y-1 rounded-card border border-line bg-bg-1/50 p-2.5" aria-label="Rewards">
          {REWARDS.map((r, i) => (
            <li key={i} className={`flex items-center justify-between gap-2 rounded-[6px] px-1.5 py-0.5 ${over && i === wins ? "bg-gold/15 text-gold" : "text-fg-3"}`}>
              <span>{i === 4 ? "Champion" : `${i} win${i === 1 ? "" : "s"}`}</span><span className="num">{fmtShort(r.coins)} + {r.packs.length} pack{r.packs.length > 1 ? "s" : ""}</span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

function Summary({ wins, onClaim }) {
  const r = REWARDS[wins];
  const claimed = useRef(false);
  const claim = () => { if (claimed.current) return; claimed.current = true; onClaim(); };
  const [shared, setShared] = useState(false);
  const share = async () => {
    const url = `${location.origin}/draft/`;
    const text = wins === 4 ? "I won the Z1 Football Draft!" : `I won ${wins} of 4 matches in the Z1 Football Draft.`;
    try {
      if (navigator.share) await navigator.share({ title: "Z1 Football", text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); setShared(true); setTimeout(() => setShared(false), 2000); }
      track("share_result", { mode: "draft", wins });
    } catch { /* share sheet dismissed */ }
  };
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={spring.pop} className="flex flex-col items-center gap-4 py-4 text-center">
      {wins === 4 ? <Trophy className="h-12 w-12 text-gold" /> : <Shield className="h-10 w-10 text-fg-3" />}
      <div className="font-display text-[2rem] font-black uppercase text-fg-1">{wins === 4 ? "Draft champion!" : `${wins} win${wins === 1 ? "" : "s"}`}</div>
      <div className="flex items-end justify-center gap-3">
        {r.packs.map((id, i) => <PackVisual key={i} pack={packById[id]} w={84} particles={false} />)}
        <div className="flex items-center gap-1.5 font-display text-[1.75rem] font-black text-gold"><CoinIcon className="h-6 w-6" />{fmt(r.coins)}</div>
      </div>
      <div className="text-small text-fg-2">{r.label}{r.trophy && " + Champion trophy on your profile"}</div>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button variant="gold" size="lg" icon={<Star />} onClick={claim}>Claim rewards</Button>
        <Button variant="ghost" size="lg" icon={<Share2 />} onClick={share}>{shared ? "Link copied" : "Share result"}</Button>
      </div>
    </motion.div>
  );
}
