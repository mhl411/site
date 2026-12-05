import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swords, Crown, Trophy, Ticket, Play, Flag, Goal, Shield, ChevronRight, X, Zap, Users, Star } from "lucide-react";
import Pitch from "./Pitch.jsx";
import PlayerCard from "./PlayerCard.jsx";
import PackVisual from "./PackVisual.jsx";
import Modal from "./Modal.jsx";
import { CoinIcon } from "./Icons.jsx";
import { Button, Card, Badge } from "../ui/index.js";
import { ease, spring } from "../motion.js";
import { fmt, fmtShort, packById } from "../data.js";
import { FORMATIONS } from "../sbc.js";
import {
  DRAFT_COST, ROUNDS, REWARDS, formationChoices, captainChoices, captainSlot, slotChoices, squadStats, winChance, playMatch, opponentName,
} from "../draft.js";

// Football Draft. The run is saved in the parent state (s.draft) after every step, so a
// reload never loses a paid entry.
//   phases: formation → captain → build → bracket → done
export default function DraftMode({ coins, tokens = 0, trophies = 0, draft, onSave, onPay, onClaim, onTopUp }) {
  const [picker, setPicker] = useState(null);
  const d = draft;
  const st = useMemo(() => (d?.formation ? squadStats(d.formation, d.squad || {}) : null), [d?.formation, d?.squad]);

  const start = withToken => {
    if (!withToken && coins < DRAFT_COST) return onTopUp();
    onPay(withToken ? "token" : "coins");
    onSave({ phase: "formation", formations: formationChoices(), squad: {}, results: [], round: 0, started: Date.now() });
  };
  const chooseFormation = f => onSave({ ...d, phase: "captain", formation: f, captains: captainChoices(f) });
  const chooseCaptain = p => { const slot = captainSlot(d.formation, p); onSave({ ...d, phase: "build", captain: p.uid, squad: { [slot]: { ...p, captain: true } }, offers: {} }); };
  const openSlot = id => {
    if (d.squad[id]) return;
    const offers = d.offers?.[id] ? d.offers : { ...(d.offers || {}), [id]: slotChoices(d.formation, id) };
    if (offers !== d.offers) onSave({ ...d, offers });
    setPicker(id);
  };
  const choosePlayer = p => {
    const id = picker; setPicker(null);
    const offers = { ...d.offers }; delete offers[id];
    onSave({ ...d, squad: { ...d.squad, [id]: p }, offers });
  };
  const toBracket = () => onSave({ ...d, phase: "bracket", opps: ROUNDS.map((_, i) => opponentName(i)), ovr: st.ovr, chem: st.chem });

  if (!d) return <Entry coins={coins} tokens={tokens} trophies={trophies} onStart={start} />;
  return (
    <div className="space-y-5">
      <Steps phase={d.phase} />
      {d.phase === "formation" && <FormationPick list={d.formations} onPick={chooseFormation} />}
      {d.phase === "captain" && <CaptainPick formation={d.formation} list={d.captains} onPick={chooseCaptain} />}
      {d.phase === "build" && (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
          <Card tone={1} pad="md" className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-display-m uppercase text-fg-1">Build your XI · {d.formation}</h2>
              <span className="text-small text-fg-3">Tap an empty slot to see 5 cards</span>
            </div>
            <Pitch formation={d.formation} squad={d.squad} per={st.per} onSlot={openSlot} active={picker} />
          </Card>
          <SquadPanel st={st} d={d} onPlay={toBracket} />
        </div>
      )}
      {(d.phase === "bracket" || d.phase === "done") && <Bracket d={d} onSave={onSave} onClaim={onClaim} />}
      <PickFan open={!!picker} slot={picker} cards={picker ? d.offers?.[picker] || [] : []} onPick={choosePlayer} onClose={() => setPicker(null)} />
    </div>
  );
}

// ---- entry ------------------------------------------------------------------------
function Entry({ coins, tokens, trophies, onStart }) {
  return (
    <div className="space-y-5">
      <Card as="section" tone={1} pad="none" radius="panel" className="overflow-hidden" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: ease.out }}>
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_90%_at_100%_0%,rgb(168_85_247/.22),transparent_60%),radial-gradient(50%_70%_at_0%_120%,rgb(var(--brand)/.14),transparent_60%)]" />
        <div className="relative grid grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge tone="neutral" icon={<Swords />}>Game mode</Badge>
              {trophies > 0 && <Badge tone="gold" icon={<Trophy />}>{trophies} Draft {trophies === 1 ? "title" : "titles"}</Badge>}
            </div>
            <h1 className="font-display text-[clamp(2.5rem,5vw,4.25rem)] font-black uppercase italic leading-[.9] text-fg-1">Football <span className="text-gold-grad pr-1">Draft</span></h1>
            <p className="mt-3 max-w-prose text-body text-fg-2">Draft a squad one pick at a time, then win four knockout matches in a row. The stronger and better linked your XI, the better your chances.</p>
            <ol className="mt-5 grid gap-2 text-small text-fg-2 sm:grid-cols-2">
              {[["1", "Pay the entry", `${fmtShort(DRAFT_COST)} coins or a Draft Token`], ["2", "Pick a formation", "1 of 5 tactics"], ["3", "Pick a captain", "1 of 5 cards rated 91–96"], ["4", "Fill 10 more slots", "1 of 5 cards for each slot"], ["5", "Play the knockout", "R16 → QF → SF → Final"], ["6", "Collect rewards", "Better the further you go"]].map(([n, a, b]) => (
                <li key={n} className="flex items-start gap-2.5 rounded-[10px] border border-line bg-bg-2/40 p-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-[7px] bg-gold/15 font-display font-bold text-gold">{n}</span>
                  <span className="leading-tight"><b className="block font-semibold text-fg-1">{a}</b><span className="text-[12px] text-fg-3">{b}</span></span>
                </li>
              ))}
            </ol>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="gold" size="lg" magnetic icon={<CoinIcon />} onClick={() => onStart(false)}>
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
      <ul className="space-y-1.5">
        {REWARDS.map((r, i) => (
          <li key={i} className={`flex items-center gap-3 rounded-[10px] px-2.5 py-2 text-small ${i === wins ? "bg-gold/15 ring-1 ring-gold/60" : i === 4 ? "bg-gold/[.06]" : "bg-white/[.03]"}`}>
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
    <ol className="flex items-center gap-1.5 overflow-x-auto text-[12px] font-semibold uppercase tracking-wider" aria-label="Draft progress">
      {PHASES.map(([id, label], i) => (
        <li key={id} className="flex shrink-0 items-center gap-1.5">
          <span aria-current={i === at ? "step" : undefined} className={`rounded-full px-3 py-1 ${i === at ? "bg-gold-fill text-[#3b2300]" : i < at ? "bg-emerald/15 text-emerald" : "bg-white/[.05] text-fg-3"}`}>{label}</span>
          {i < PHASES.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-fg-3" aria-hidden="true" />}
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
    <div className="flex snap-x gap-3 overflow-x-auto px-1 pb-10 pt-8 sm:justify-center sm:gap-0 sm:overflow-visible">
      {cards.map((p, i) => {
        const k = i - (cards.length - 1) / 2;
        return (
          <motion.button key={p.uid} type="button" onClick={() => onPick(p)} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
            aria-label={`Pick ${p.first} ${p.name}, ${p.rating} ${p.pos}`}
            initial={{ opacity: 0, y: 80, rotate: 0, x: -k * (w * 0.8), scale: 0.7 }}
            animate={{ opacity: 1, y: flat ? 0 : hover === i ? -26 : Math.abs(k) * 10, rotate: flat ? 0 : k * 7, x: 0, scale: hover === i ? 1.06 : 1, zIndex: hover === i ? 10 : 5 - Math.abs(k) }}
            transition={{ ...spring.pop, delay: hover === null ? 0.05 + i * 0.07 : 0 }}
            style={{ transformOrigin: "50% 120%" }}
            className="relative shrink-0 snap-center rounded-[12px] outline-none focus-visible:ring-2 focus-visible:ring-gold sm:-mx-2">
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
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_60%_at_50%_60%,rgb(251_191_36/.12),transparent_70%)]" />
      <div className="relative">
        <h2 className="flex items-center gap-2 font-display text-display-m uppercase text-fg-1"><Crown className="h-5 w-5 text-gold" />Pick your captain</h2>
        <p className="mt-1 text-small text-fg-3">{formation} · Legends and Season Stars rated 91–96. He takes the slot that fits his position.</p>
        <Fan cards={list} onPick={onPick} w={160} />
      </div>
    </Card>
  );
}

function PickFan({ open, slot, cards, onPick, onClose }) {
  return (
    <Modal open={open} onClose={onClose} width={920} label={`Pick a player for ${slot}`} title={`Pick a player · ${slot || ""}`}>
      <div className="px-5 pb-4 sm:px-6">
        <p className="text-small text-fg-3">Pick one. The others are gone for this draft.</p>
        <Fan cards={cards} onPick={onPick} w={140} />
      </div>
    </Modal>
  );
}

// ---- squad panel ------------------------------------------------------------------
function Meter({ label, value, max, tint }) {
  return (
    <div>
      <div className="flex items-baseline justify-between"><span className="text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">{label}</span><span className={`font-display text-[1.75rem] font-black leading-none ${tint}`}>{value}<span className="text-[1rem] text-fg-3">/{max}</span></span></div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full origin-left rounded-full bg-current transition-transform duration-page ease-out" style={{ transform: `scaleX(${Math.min(1, value / max)})` }} /></div>
    </div>
  );
}
function SquadPanel({ st, d, onPlay }) {
  const ready = st.filled === 11;
  return (
    <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
      <Card tone={1} pad="md" accent spot="var(--gold)">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-gold"><Meter label="Team rating" value={st.ovr} max={99} tint="text-gold" /></div>
          <div className="text-emerald"><Meter label="Chemistry" value={st.chem} max={33} tint="text-emerald" /></div>
        </div>
        <div className="mt-4 flex items-center justify-between text-small"><span className="text-fg-3">Players</span><span className="num font-semibold text-fg-1">{st.filled}/11</span></div>
        <div className="mt-1 flex items-center justify-between text-small"><span className="text-fg-3">Final win chance</span><span className="num font-semibold text-fg-1">{Math.round(winChance(st.ovr, st.chem, 3) * 100)}%</span></div>
        <Button variant="gold" size="lg" block className="mt-5" disabled={!ready} icon={<Swords />} onClick={onPlay}>
          {ready ? "To battle · 4 knockouts" : `${11 - st.filled} slots left`}
        </Button>
      </Card>
      <Card tone={1} pad="md">
        <h3 className="mb-2 font-display text-[1.125rem] font-bold uppercase text-fg-1">Opponents</h3>
        <ul className="space-y-1.5 text-small">
          {ROUNDS.map((r, i) => (
            <li key={r.id} className="flex items-center justify-between gap-2 rounded-[8px] bg-white/[.03] px-2.5 py-1.5">
              <span className="text-fg-2">{r.label}</span>
              <span className="num text-fg-3">OVR {r.opp} · <b className="text-fg-1">{Math.round(winChance(st.ovr, st.chem, i) * 100)}%</b></span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-fg-3">Chances are the real odds the match engine uses: team rating plus up to +4 for full chemistry, against the opponent's rating.</p>
      </Card>
    </aside>
  );
}

// ---- knockout ---------------------------------------------------------------------
function Bracket({ d, onSave, onClaim }) {
  const [live, setLive] = useState(null); // { match, minute, shown }
  const timer = useRef(null);
  useEffect(() => () => clearInterval(timer.current), []);
  const wins = d.results.filter(r => r.win).length, over = d.phase === "done";
  const round = d.results.length;

  const play = () => {
    const match = playMatch(d.squad, d.ovr, d.chem, round), t0 = Date.now(), DUR = 4500;
    setLive({ match, minute: 0 });
    timer.current = setInterval(() => {
      const minute = Math.min(90, Math.round(((Date.now() - t0) / DUR) * 90));
      setLive(l => ({ ...l, minute }));
      if (minute >= 90) {
        clearInterval(timer.current);
        setTimeout(() => {
          const results = [...d.results, { win: match.win, us: match.us, them: match.them, pens: match.pens, opp: d.opps[round] }];
          const done = !match.win || results.length === 4;
          onSave({ ...d, results, phase: done ? "done" : "bracket" });
          setLive(null);
        }, 900);
      }
    }, 60);
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0 space-y-5">
        {/* bracket path */}
        <Card tone={1} pad="md">
          <div className="grid grid-cols-4 gap-2">
            {ROUNDS.map((r, i) => {
              const res = d.results[i], cur = i === round && !over;
              return (
                <div key={r.id} className={`relative rounded-card border p-3 text-center ${res ? (res.win ? "border-emerald/50 bg-emerald/[.07]" : "border-danger/50 bg-danger/[.07]") : cur ? "border-gold/70 bg-gold/[.08] shadow-glow-gold" : "border-line bg-bg-2/30"}`}>
                  <div className="text-[10px] font-bold uppercase tracking-[.16em] text-fg-3">{r.short}</div>
                  <div className="mt-1 truncate text-[12px] text-fg-2">{d.opps[i]}</div>
                  <div className={`mt-1 font-display text-[1.375rem] font-black ${res ? (res.win ? "text-emerald" : "text-danger") : "text-fg-3"}`}>
                    {res ? `${res.us}–${res.them}${res.pens ? "p" : ""}` : i === 3 ? <Trophy className="mx-auto h-5 w-5" /> : "—"}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* match centre */}
        <Card tone={1} pad="md" className="overflow-hidden">
          {live ? <MatchLive live={live} opp={d.opps[round]} /> : over ? (
            <Summary wins={wins} onClaim={() => onClaim(wins)} />
          ) : (
            <div className="flex flex-col items-center gap-4 py-6 text-center">
              <div className="text-[11px] font-bold uppercase tracking-[.2em] text-fg-3">{ROUNDS[round].label}</div>
              <div className="flex items-center gap-5 font-display text-[1.5rem] font-black uppercase text-fg-1 sm:text-[2rem]">
                <span>Your XI <span className="text-gold">{d.ovr}</span></span><span className="text-fg-3">vs</span><span>{d.opps[round]} <span className="text-fg-2">{ROUNDS[round].opp}</span></span>
              </div>
              <div className="text-small text-fg-3">Win chance <b className="text-fg-1">{Math.round(winChance(d.ovr, d.chem, round) * 100)}%</b></div>
              <Button variant="emerald" size="lg" magnetic icon={<Play />} onClick={play}>Kick off</Button>
            </div>
          )}
        </Card>
      </div>
      <aside className="space-y-4">
        <Card tone={1} pad="md">
          <div className="flex items-center justify-between text-small"><span className="text-fg-3">Formation</span><b className="text-fg-1">{d.formation}</b></div>
          <div className="mt-1 flex items-center justify-between text-small"><span className="text-fg-3">Team rating</span><b className="text-gold">{d.ovr}</b></div>
          <div className="mt-1 flex items-center justify-between text-small"><span className="text-fg-3">Chemistry</span><b className="text-emerald">{d.chem}/33</b></div>
        </Card>
        <RewardTable wins={over ? wins : -1} />
      </aside>
    </div>
  );
}

const ICON = { "goal-us": Goal, "goal-them": Goal, chance: Zap, pens: Flag };
function MatchLive({ live, opp }) {
  const { match, minute } = live;
  const shown = match.events.filter(e => e.m <= minute);
  const us = shown.filter(e => e.kind === "goal-us").length, them = shown.filter(e => e.kind === "goal-them").length;
  return (
    <div className="space-y-4" aria-live="polite">
      <div className="flex items-center justify-center gap-4 font-display font-black uppercase">
        <span className="text-[1.25rem] text-fg-1 sm:text-[1.5rem]">Your XI</span>
        <span className="num rounded-[12px] bg-bg-0/70 px-4 py-1 text-[2.5rem] leading-none text-fg-1 ring-1 ring-line">{us}<span className="mx-1 text-fg-3">:</span>{them}</span>
        <span className="text-[1.25rem] text-fg-2 sm:text-[1.5rem]">{opp}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/[.07]"><div className="h-full origin-left rounded-full bg-brand-fill" style={{ transform: `scaleX(${minute / 90})` }} /></div>
      <div className="text-center text-small font-semibold text-fg-3"><span className="num text-fg-1">{minute}'</span></div>
      <ul className="max-h-56 space-y-1.5 overflow-hidden">
        <AnimatePresence initial={false}>
          {[...shown].reverse().map(e => {
            const I = ICON[e.kind];
            return (
              <motion.li key={`${e.m}-${e.text}`} layout initial={{ opacity: 0, x: -16, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ duration: 0.3, ease: ease.out }}
                className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-small ${e.kind === "goal-us" ? "bg-emerald/15 font-semibold text-emerald" : e.kind === "goal-them" ? "bg-danger/10 text-danger" : "bg-white/[.04] text-fg-2"}`}>
                <span className="num w-8 shrink-0 font-bold text-fg-1">{e.m}'</span><I className="h-4 w-4 shrink-0" />{e.text}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function Summary({ wins, onClaim }) {
  const r = REWARDS[wins];
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={spring.pop} className="flex flex-col items-center gap-4 py-4 text-center">
      {wins === 4 ? <Trophy className="h-12 w-12 text-gold drop-shadow-[0_0_18px_rgb(251_191_36/.7)]" /> : <Shield className="h-10 w-10 text-fg-3" />}
      <div className="font-display text-[2rem] font-black uppercase italic text-fg-1">{wins === 4 ? "Draft champion!" : `${wins} win${wins === 1 ? "" : "s"}`}</div>
      <div className="flex items-end justify-center gap-3">
        {r.packs.map((id, i) => <PackVisual key={i} pack={packById[id]} w={84} particles={false} />)}
        <div className="flex items-center gap-1.5 font-display text-[1.75rem] font-black text-gold"><CoinIcon className="h-6 w-6" />{fmt(r.coins)}</div>
      </div>
      <div className="text-small text-fg-2">{r.label}{r.trophy && " + Champion trophy on your profile"}</div>
      <Button variant="gold" size="lg" magnetic icon={<Star />} onClick={onClaim}>Claim rewards</Button>
    </motion.div>
  );
}
