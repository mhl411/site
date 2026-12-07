import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, X, Lock, Search, ShoppingCart, Trash2, Puzzle, Gift, AlertTriangle, Sparkles, Users, Crown, Clock, Wand2, Archive, Shield, Infinity as InfinityIcon, RotateCw, BadgeCheck, Layers, ChevronRight } from "lucide-react";
import Pitch from "./Pitch.jsx";
import PlayerCard from "./PlayerCard.jsx";
import PackVisual from "./PackVisual.jsx";
import Modal from "./Modal.jsx";
import Timer from "./Timer.jsx";
import { CoinIcon } from "./Icons.jsx";
import { CoinBundleVisual, bundleLevel } from "./CurrencyIcons.jsx";
import { Button, Card, Badge, Segmented, Input } from "../ui/index.js";
import { ease, spring, usePrefersReducedMotion } from "../motion.js";
import { fmt, fmtShort, packById } from "../data.js";
import { CHALLENGES, GROUPS, challengeById, FORMATIONS, BANDS, evaluate, fits, marketOffers, rewardPreview, repeatOf, openSlots, autoFill, solutions, planSolution } from "../sbc.js";
import { cardKey } from "../odds.js";
import { leftFor, refreshAt } from "../store.js";
import { t as tx } from "../i18n.js";

// Squad Challenges.
//
// List: a four-stage group (Hall of Fame) with its progress, upgrades (repeatable ∞ and
// 3× a day) and single challenges. Each card shows its repeat rule; one-off challenges get
// a COMPLETED stamp, cooldown ones a countdown when the limit is used.
// Workspace: the pitch (bricks = locked ghost players, hover a player to light his links)
// and on the right Requirements or Solutions (presets made by Z1; missing cards are
// bought for demo coins after a confirmation). A slot opens My club / SBC storage / Market.
// Auto-fill fills empty slots from the club, cheapest first, never protected cards.
// Submit asks for confirmation, then the cards burn into the reward and the walkout starts.
const LEVEL_TONE = { Starter: "gold", Advanced: "info", Elite: "danger" };
const REPEAT_ICON = { once: Lock, unlimited: InfinityIcon, cooldown: RotateCw };
const STORAGE_MAX = 50;

export default function SquadChallenges({ players, storage = [], protectedIds = [], coins, done = {}, drafts = {}, badges = [], xiUids, onDraft, onBuyCards, onSubmit, onTopUp, openReq }) {
  const [openId, setOpenId] = useState(() => openReq?.id || null);
  useEffect(() => { if (openReq?.id) setOpenId(openReq.id); }, [openReq?.n]);
  const now = Date.now();
  const prot = useMemo(() => new Set(protectedIds), [protectedIds]);
  const pool = useMemo(() => [
    ...players.map(p => (prot.has(p.uid) ? { ...p, protected: true } : p)),
    ...storage.map(p => ({ ...p, fromStorage: true })),
  ], [players, storage, prot]);
  const ch = openId ? challengeById[openId] : null;
  if (ch) {
    return <Workspace key={ch.id} ch={ch} pool={pool} storageCount={storage.length} coins={coins} draft={drafts[ch.id] || {}} available={leftFor(ch, done, now) > 0} xiUids={xiUids}
      onBack={() => setOpenId(null)} onDraft={d => onDraft(ch.id, d)} onBuyCards={onBuyCards} onTopUp={onTopUp}
      onSubmit={uids => { onSubmit(ch.id, uids); setOpenId(null); }} />;
  }
  const status = c => ({ left: leftFor(c, done, now), rep: repeatOf(c), started: Object.values(drafts[c.id] || {}).some(Boolean) });
  return (
    <div className="space-y-3">
      <Card as="section" tone={1} pad="none" radius="panel" className="overflow-hidden" aria-labelledby="sbc-title">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_100%_at_100%_0%,rgb(var(--brand)/.14),transparent_60%),radial-gradient(50%_80%_at_0%_100%,rgb(244_114_182/.1),transparent_60%)]" />
        <div className="relative flex flex-wrap items-center justify-between gap-4 p-4 sm:px-6 sm:py-3">
          <div className="min-w-0 max-w-4xl">
            <span className="xl:hidden"><Badge tone="brand" icon={<Puzzle />}>{tx("sbc.badge")}</Badge></span>
            <h1 id="sbc-title" className="mt-2 font-display xl:mt-0 text-[clamp(1.9rem,3.2vw,2.6rem)] font-black uppercase italic leading-[.9] text-fg-1">
              {tx("sbc.t1")} <span className="text-brand-grad pr-1">{tx("sbc.t2")}</span>
            </h1>
            <p className="mt-1 text-[13px] leading-snug text-fg-2">{tx("sbc.intro")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral" size="md" icon={<Archive />}>{tx("sbc.storage")} {storage.length}/{STORAGE_MAX}</Badge>
            {badges.includes("nation-idol") && <Badge tone="danger" size="md" icon={<Crown />}>Pride of the Nation</Badge>}
          </div>
        </div>
      </Card>

      {GROUPS.map(g => <GroupCard key={g.id} g={g} status={status} onOpen={setOpenId} />)}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2fr_3fr]">
      {[["upgrades", "Upgrades", "Turn spare cards into better ones."], ["challenges", "Challenges", "One squad, one big reward."]].map(([sec, title, desc]) => (
        <section key={sec} aria-labelledby={`sec-${sec}`} className="flex min-w-0 flex-col">
          <div className="mb-1.5 flex items-baseline gap-3"><h2 id={`sec-${sec}`} className="font-display text-[1.35rem] font-bold uppercase leading-none text-fg-1">{title}</h2><span className="truncate text-[12px] text-fg-3">{desc}</span></div>
          <ul className={`grid flex-1 gap-3 ${sec === "upgrades" ? "sm:grid-cols-2" : "sm:grid-cols-2 md:grid-cols-3"}`}>
            {CHALLENGES.filter(c => c.section === sec).map((c, i) => <ChallengeCard key={c.id} c={c} i={i} st={status(c)} now={now} onOpen={() => setOpenId(c.id)} />)}
          </ul>
        </section>
      ))}
      </div>
    </div>
  );
}

function RepeatBadge({ c, st }) {
  const I = REPEAT_ICON[st.rep.kind];
  return <Badge tone={st.rep.kind === "unlimited" ? "brand" : st.rep.kind === "once" ? "neutral" : "gold"} size="sm" icon={<I />}>{st.rep.label}</Badge>;
}
function Stamp({ small }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none absolute inset-0 z-10 grid place-items-center`}>
      <motion.div initial={{ scale: 1.6, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -12 }} transition={spring.pop}
        className={`rounded-lg border-[3px] border-brand bg-bg-0/70 font-display font-black uppercase tracking-[.2em] text-brand shadow-[0_0_24px_rgb(var(--brand)/.5)] ${small ? "px-2 py-0.5 text-[13px]" : "px-4 py-1.5 text-[1.6rem]"}`}>
        Completed
      </motion.div>
    </div>
  );
}

// Every reward picture is sized by height, so packs and player cards line up at one scale.
const REWARD_H = 78;
const cardW = h => Math.round((h * 300) / 440), packW = h => Math.round((h * 240) / 348);
// Both kinds sit in the same fixed box (card proportions), centred, so they read as one size.
function RewardArt({ c, h = REWARD_H }) {
  const box = { width: cardW(h), height: h };
  return (
    <div className="grid place-items-center" style={box}>
      {c.reward.kind === "card"
        ? <PlayerCard p={rewardPreview(c.reward.card)} w={cardW(h)} glow={false} />
        : c.reward.kind === "coins"
        ? <CoinBundleVisual level={bundleLevel(c.reward.coins / 1000)} className="h-full w-full" />
        : <PackVisual pack={packById[c.reward.pack]} w={cardW(h)} particles={false} />}
    </div>
  );
}

function ChallengeCard({ c, i, st, now, onOpen }) {
  const used = st.left <= 0, once = st.rep.kind === "once";
  return (
    <motion.li initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.08, ease: ease.out }}>
      <Card tone={1} pad="none" interactive spot={c.accent} className="flex h-full flex-col overflow-hidden">
        <div className="relative grid h-24 place-items-center overflow-hidden border-b border-line" style={{ background: `radial-gradient(70% 80% at 50% 40%, ${c.accent}33, transparent 70%)` }}>
          <RewardArt c={c} />
          {c.level && <div className="absolute left-2 top-2"><Badge tone={LEVEL_TONE[c.level]} variant="solid" size="sm">{c.level}</Badge></div>}
          {used && once && <Stamp small />}
        </div>
        <div className="flex flex-1 flex-col p-3">
          <div className="mb-1.5 flex flex-wrap gap-1"><RepeatBadge c={c} st={st} /></div>
          <div className="flex items-baseline justify-between gap-2"><h3 className="font-display text-[1.2rem] font-bold uppercase leading-none text-fg-1">{c.name}</h3>
            <span className="shrink-0 text-[11px] text-fg-3">{FORMATIONS[c.formation].label}</span></div>
          <p className="mt-1 line-clamp-1 text-[12px] leading-snug text-fg-2" title={c.blurb}>{c.blurb}</p>
          <div className="mt-2 flex items-center gap-1.5 rounded-field border border-gold/25 bg-gold/[.06] px-2.5 py-1.5 text-[12px] font-semibold leading-snug text-gold" title={c.reward.label}><Gift className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{c.reward.label}</span></div>
          <ul className="mt-2 space-y-0.5 text-[11.5px] leading-snug text-fg-2">
            {c.req.filter(r => r.id !== "n").map(r => <li key={r.id} className="flex items-start gap-2"><span className="mt-[5px] h-1 w-1 shrink-0 rotate-45 bg-fg-3" />{r.label}</li>)}
            {c.bricks && <li className="flex items-start gap-2 text-fg-3"><Lock className="mt-px h-3 w-3 shrink-0" />{Object.keys(c.bricks).length} locked slot{Object.keys(c.bricks).length > 1 ? "s" : ""}</li>}
          </ul>
          <div className="mt-auto pt-3">
            {!used ? (
              <>
                <Button variant="primary" size="sm" block sheen onClick={onOpen} className="uppercase tracking-[.08em]">{st.started ? "Continue squad" : "Start"}</Button>
                {st.rep.kind === "cooldown" && c.perAccount > 1 && <div className="mt-1 text-center text-[11px] text-fg-3">{st.left} of {c.perAccount} left · resets in <Timer to={refreshAt(c, now)} className="font-semibold text-fg-2" /></div>}
              </>
            ) : once ? (
              <div className="flex h-9 items-center justify-center gap-2 rounded-field text-[12px] border border-brand/40 bg-brand/[.07] text-small font-semibold text-brand"><BadgeCheck className="h-4 w-4" />Completed</div>
            ) : (
              <div className="flex h-9 items-center justify-center gap-2 rounded-field text-[12px] border border-[#f97316]/40 bg-[#f97316]/[.07] text-small text-fg-2">
                <Clock className="h-4 w-4 text-[#f97316]" />Limit reached · back in <Timer to={refreshAt(c, now)} className="font-semibold text-fg-1" />
              </div>
            )}
          </div>
        </div>
      </Card>
    </motion.li>
  );
}

// Multi-stage group: final reward, stage tiles and "Stages completed n / 4".
function GroupCard({ g, status, onOpen }) {
  const stages = CHALLENGES.filter(c => c.group === g.id).sort((a, b) => a.stage - b.stage);
  const doneN = stages.filter(c => status(c).left <= 0).length, complete = doneN === stages.length;
  return (
    <Card as="section" tone={1} pad="none" radius="panel" spot={g.accent} className="overflow-hidden" aria-labelledby={`grp-${g.id}`}>
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(50%_90%_at_10%_50%,rgb(253_230_138/.16),transparent_70%)]" />
      <div className="relative grid gap-4 p-4 sm:px-6 sm:py-3 lg:grid-cols-[120px_minmax(0,1fr)]">
        <div className="relative flex flex-col items-center text-center">
          <div className="race-float decor-loop relative"><PlayerCard p={rewardPreview(g.final)} w={cardW(REWARD_H)} glow />{complete && <Stamp small />}</div>
          <Badge tone="gold" variant="solid" size="sm" className="mt-2" icon={<Layers />}>Group · {stages.length} stages</Badge>
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <div className="min-w-0">
              <h2 id={`grp-${g.id}`} className="font-display text-[clamp(1.5rem,2.6vw,2rem)] font-black uppercase italic leading-none text-fg-1">{g.name}</h2>
              <p className="mt-1 text-[13px] text-fg-2">{g.blurb}</p>
            </div>
            <div className="flex items-baseline gap-2 text-[12px]"><span className="text-fg-2">Stages completed</span><span className="num font-display text-[1.15rem] font-bold leading-none text-gold">{doneN} / {stages.length}</span></div>
          </div>
          <div className="mt-2">
            <div className="mt-1.5 grid gap-1" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0,1fr))` }}>
              {stages.map(c => <div key={c.id} className={`h-1.5 rounded-full ${status(c).left <= 0 ? "bg-[linear-gradient(90deg,rgb(var(--gold)),#fde68a)]" : "bg-white/[.08]"}`} />)}
            </div>
          </div>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {stages.map(c => {
              const st = status(c), ok = st.left <= 0;
              return (
                <li key={c.id}>
                  <button type="button" disabled={ok} onClick={() => onOpen(c.id)}
                    className={`pressable group relative flex h-full w-full flex-col rounded-card border px-3 py-2 text-left transition-colors duration-hover ${ok ? "border-brand/40 bg-brand/[.06]" : "border-line bg-bg-2/40 hover:border-line-strong hover:bg-bg-2/70"}`}>
                    <span className="flex items-center justify-between gap-2"><span className="text-[11px] font-semibold uppercase tracking-label text-fg-3">Stage {c.stage}</span>
                      {ok ? <BadgeCheck className="h-4 w-4 text-brand" /> : <ChevronRight className="h-4 w-4 text-fg-3 transition-transform group-hover:translate-x-0.5" />}</span>
                    <span className="mt-0.5 font-display text-[1.1rem] font-bold uppercase leading-none text-fg-1">{c.name}</span>
                    <span className="mt-1 line-clamp-1 text-[11px] text-fg-2">{c.req.filter(r => r.id !== "n").map(r => r.label).join(" · ") || "—"}</span>
                    <span className="mt-auto flex items-center gap-1.5 pt-1.5 text-[11px] font-semibold text-gold"><Gift className="h-3 w-3 shrink-0" /><span className="truncate">{c.reward.label}</span></span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------------- workspace
function Workspace({ ch, pool, storageCount, coins, draft, available, xiUids, onBack, onDraft, onBuyCards, onSubmit, onTopUp }) {
  const F = FORMATIONS[ch.formation], bricks = ch.bricks || {};
  const byUid = useMemo(() => Object.fromEntries(pool.map(p => [p.uid, p])), [pool]);
  // The draft stores uids; cards sold or used elsewhere drop out.
  const squad = useMemo(() => Object.fromEntries(openSlots(ch).map(s => [s.id, byUid[draft[s.id]] || null])), [draft, byUid, ch]);
  const ev = useMemo(() => evaluate(ch, squad), [ch, squad]);
  const [slot, setSlot] = useState(null), [confirm, setConfirm] = useState(false), [burning, setBurning] = useState(null);
  const [panel, setPanel] = useState("req"), [assist, setAssist] = useState(false);
  const cardRefs = useRef({});
  const setMap = m => onDraft(Object.fromEntries(Object.entries(m).filter(([, p]) => p).map(([k, p]) => [k, p.uid])));
  // A player (by cardKey, not just the exact card) can only fill one slot: a second version of
  // someone already on the pitch (e.g. a Star of the Week Mbappé next to the Gold one) is refused.
  const set = (id, p) => {
    if (p && Object.entries(squad).some(([sid, q]) => sid !== id && q && cardKey(q) === cardKey(p))) {
      setDupeWarn(p); return false;
    }
    setMap({ ...squad, [id]: p }); return true;
  };
  const [dupeWarn, setDupeWarn] = useState(null);
  const used = new Set(Object.values(squad).filter(Boolean).map(p => p.uid));
  const usedKeys = id => new Set(Object.entries(squad).filter(([sid, p]) => p && sid !== id).map(([, p]) => cardKey(p)));
  const slots = openSlots(ch), filled = slots.filter(s => squad[s.id]).length;
  const rep = repeatOf(ch), RI = REPEAT_ICON[rep.kind];

  // Card positions are read before the overlay mounts; the overlay animates copies.
  const submit = () => {
    setConfirm(false);
    setBurning(slots.filter(s => squad[s.id]).map(s => ({ id: s.id, p: squad[s.id], r: cardRefs.current[s.id]?.getBoundingClientRect() })).filter(x => x.r && x.r.width));
  };
  const uids = slots.map(s => squad[s.id]?.uid).filter(Boolean);
  const fromStorage = slots.filter(s => squad[s.id]?.fromStorage).length;
  const fromXI = slots.filter(s => squad[s.id] && xiUids?.has(squad[s.id].uid));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" icon={<ArrowLeft />} onClick={onBack}>All challenges</Button>
        <div className="flex flex-wrap items-center gap-2">
          {ch.stage && <Badge tone="gold" size="sm">Stage {ch.stage} / 4</Badge>}
          <Badge tone="neutral" size="sm" icon={<RI />}>{rep.label}</Badge>
          <span className="font-display text-[1.5rem] font-bold uppercase leading-none text-fg-1">{ch.name}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label="Pitch" className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" icon={<Wand2 />} onClick={() => setAssist(true)}>Auto-fill</Button>
            {filled > 0 && <Button variant="ghost" size="sm" icon={<Trash2 />} onClick={() => onDraft({})}>Clear</Button>}
            <span className="ml-auto text-[12px] text-fg-3">{filled} / {slots.length} filled{Object.keys(bricks).length ? ` · ${Object.keys(bricks).length} locked` : ""}</span>
          </div>
          <Pitch formation={ch.formation} squad={squad} bricks={bricks} per={ev.per} active={slot} onSlot={setSlot} cardRefs={cardRefs} hideCards={!!burning} />
          <p className="mt-3 text-[12px] text-fg-3">Hover a player to see his links. Diamonds: green 3, orange 1–2, red 0. Same club, nation or league with a linked neighbour adds chemistry; locked players count as neighbours.</p>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Segmented block size="md" label="Panel" value={panel} onChange={setPanel}
            options={[{ value: "req", label: "Requirements" }, { value: "sol", label: <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4" />Solutions</span> }]} />
          {panel === "req" ? (
            <Card tone={1} pad="md">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-display-m uppercase text-fg-1">Requirements</h2>
                <Badge tone={ev.ok ? "brand" : "neutral"} dot={ev.ok}>{ev.req.filter(r => r.ok).length} / {ev.req.length}</Badge>
              </div>
              <Meter label="Team rating" v={ev.ovr} t={ev.req.find(r => r.id === "ovr")?.t || 0} max={99} min={60} />
              {ev.chemMax > 6 && <Meter label="Chemistry" v={ev.chem} t={ev.req.find(r => r.id === "chem")?.t || 0} max={ev.chemMax} min={0} suffix={` / ${ev.chemMax}`} />}
              <ul className="mt-4 space-y-2">
                {ev.req.map(r => (
                  <li key={r.id} className={`flex items-center gap-3 rounded-field border px-3 py-2.5 transition-colors duration-300 ${r.ok ? "border-brand/50 bg-brand/[.08]" : "border-line bg-bg-2/40"}`}>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors duration-300 ${r.ok ? "bg-brand text-bg-0 shadow-[0_0_12px_rgb(var(--brand)/.7)]" : "bg-danger/15 text-danger"}`}>
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span key={r.ok ? "y" : "n"} initial={{ scale: 0.3, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0.3 }} transition={spring.pop}>
                          {r.ok ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} />}
                        </motion.span>
                      </AnimatePresence>
                    </span>
                    <span className={`min-w-0 flex-1 text-small ${r.ok ? "text-fg-1" : "text-fg-2"}`}>{r.label}</span>
                    <span className={`num text-small font-semibold ${r.ok ? "text-brand" : "text-fg-3"}`}>{r.v}/{r.t}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center gap-3 rounded-field border border-gold/25 bg-gold/[.06] p-3">
                <div className="shrink-0"><RewardArt c={ch} h={64} /></div>
                <div className="min-w-0 text-small"><div className="text-[11px] uppercase tracking-label text-fg-3">Reward</div><div className="font-semibold text-gold">{ch.reward.label}</div></div>
              </div>
              <Button variant={ev.ok && available ? "gold" : "outline"} size="lg" block sheen={ev.ok} magnetic={ev.ok} className="mt-4 uppercase tracking-[.08em]"
                disabled={!ev.ok || !available || !!burning} icon={ev.ok ? <Sparkles /> : <Lock />} onClick={() => setConfirm(true)}>
                {!available ? "Limit reached" : ev.ok ? "Submit squad" : "Meet all requirements"}
              </Button>
              <p className="mt-3 text-[11px] leading-relaxed text-fg-3">Team rating: sum of ratings, plus (rating − average) once more for every player above the average, divided by the number of players, rounded down. Two 91s and nine 83s make 85.</p>
            </Card>
          ) : (
            <Solutions ch={ch} pool={pool} coins={coins} onApply={(plan, buy) => { if (!buy.length || onBuyCards(buy)) setMap(plan); }} onTopUp={onTopUp} />
          )}
        </aside>
      </div>

      <Picker open={!!slot} ch={ch} slotId={slot} squad={{ ...squad, ...bricks }} pool={pool} storageCount={storageCount} used={used} usedKeys={slot ? usedKeys(slot) : new Set()} coins={coins} dupeWarn={dupeWarn}
        onClose={() => { setSlot(null); setDupeWarn(null); }} onPick={p => { if (set(slot, p)) setSlot(null); }} onRemove={() => { set(slot, null); setSlot(null); }}
        onBuy={p => { if (onBuyCards([p]) && set(slot, p)) setSlot(null); }} onTopUp={onTopUp} />

      <AutoFill open={assist} ch={ch} squad={squad} pool={pool} onClose={() => setAssist(false)} onFill={m => { setMap(m); setAssist(false); }} />

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit squad?" width={460} accent="#f59e0b">
        <div className="px-4 pb-6 pt-4 sm:px-6">
          <div className="flex gap-3 rounded-field border border-gold/40 bg-gold/[.08] p-3 text-small text-fg-1">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <p><b>Warning!</b> The {uids.length} cards used in this challenge{fromStorage ? ` (${fromStorage} from SBC storage)` : ""} will be removed from your club for good, in exchange for the reward.</p>
          </div>
          {fromXI.length > 0 && (
            <div className="mt-3 flex gap-3 rounded-field border border-danger/40 bg-danger/[.08] p-3 text-small text-fg-1">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
              <p><b>{fromXI.length} of these are in your active starting squad</b> ({fromXI.map(s => squad[s.id].name).join(", ")}) — submitting removes {fromXI.length > 1 ? "them" : "it"} from your XI too.</p>
            </div>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="ghost" size="lg" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button variant="gold" size="lg" sheen onClick={submit} data-autofocus>Exchange</Button>
          </div>
        </div>
      </Modal>

      {burning && <Burn rects={burning} accent={ch.accent} onDone={() => onSubmit(uids)} />}
    </div>
  );
}

// Presets made by Z1. Cost = only the cards you'd have to buy.
function Solutions({ ch, pool, coins, onApply, onTopUp }) {
  const sols = useMemo(() => solutions(ch), [ch]);
  const [ask, setAsk] = useState(null);
  const plans = useMemo(() => sols.map(s => planSolution(ch, s, pool)), [sols, pool, ch]);
  return (
    <Card tone={1} pad="md">
      <h2 className="font-display text-display-m uppercase text-fg-1">Ready-made solutions</h2>
      <p className="mt-1 text-[12px] text-fg-3">Squad templates prepared by Z1 that meet every requirement. Cards you already own with the same position, nation, league and rating are reused; the rest are bought on the demo market.</p>
      <ul className="mt-4 space-y-3">
        {sols.map((s, i) => {
          const pl = plans[i], reuse = Object.keys(s.squad).length - pl.buy.length;
          return (
            <li key={s.id} className="rounded-card border border-line bg-bg-2/40 p-3">
              <div className="flex items-start justify-between gap-3">
                <div><div className="font-display text-[1.2rem] font-bold uppercase leading-none text-fg-1">{s.label}</div>
                  <div className="mt-1 text-[12px] text-fg-3">Rating {s.ev.ovr} · chemistry {s.ev.chem}/{s.ev.chemMax}</div></div>
                <div className="text-right"><div className="num flex items-center justify-end gap-1 font-display text-[1.3rem] font-bold leading-none text-gold"><CoinIcon className="h-4 w-4" />{fmtShort(pl.cost)}</div>
                  <div className="mt-1 text-[11px] text-fg-3">{reuse ? `${reuse} from your club` : `full price ${fmtShort(s.cost)}`}</div></div>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-1">
                {Object.entries(s.squad).map(([slotId, p]) => (
                  <span key={slotId} className={`num rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${p.tier === "star" ? "bg-info/15 text-info" : p.tier === "silver" ? "bg-white/10 text-fg-1" : "bg-gold/15 text-gold"}`}>{slotId} {p.rating}</span>
                ))}
              </div>
              <Button variant="primary" size="sm" block className="mt-3" onClick={() => setAsk(i)}>Apply template</Button>
            </li>
          );
        })}
      </ul>
      <Modal open={ask !== null} onClose={() => setAsk(null)} title="Apply template?" width={460} accent="#fbbf24">
        {ask !== null && (() => {
          const pl = plans[ask], enough = coins >= pl.cost;
          return (
            <div className="px-4 pb-6 pt-4 sm:px-6">
              <p className="text-small text-fg-2">{pl.buy.length ? <>This buys <b className="text-fg-1">{pl.buy.length} cards</b> on the demo market and charges <b className="text-gold">{fmt(pl.cost)} coins</b> from your balance. They join your club as "Club only".</> : "Every card comes from your club, nothing is bought."} The current squad on the pitch is replaced.</p>
              <div className="mt-3 flex justify-between rounded-field border border-line bg-bg-2/40 px-3 py-2 text-small"><span className="text-fg-3">Balance</span><span className={`num font-semibold ${enough ? "text-fg-1" : "text-danger"}`}>{fmt(coins)}</span></div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Button variant="ghost" size="lg" onClick={() => setAsk(null)}>Cancel</Button>
                {enough
                  ? <Button variant="gold" size="lg" data-autofocus onClick={() => { onApply(pl.plan, pl.buy); setAsk(null); }}>{pl.cost ? `Pay ${fmtShort(pl.cost)}` : "Apply"}</Button>
                  : <Button variant="outline" size="lg" onClick={() => { setAsk(null); onTopUp(); }}>Top up</Button>}
              </div>
            </div>
          );
        })()}
      </Modal>
    </Card>
  );
}

// Auto-fill assistant: order, exclusions, fill empty slots.
function AutoFill({ open, ch, squad, pool, onClose, onFill }) {
  const [order, setOrder] = useState("low"), [skipPromo, setSkipPromo] = useState(true), [storageFirst, setStorageFirst] = useState(true);
  const protectedN = pool.filter(p => p.protected).length;
  const empty = openSlots(ch).filter(s => !squad[s.id]).length;
  const Toggle = ({ on, set, children }) => (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex w-full items-center justify-between gap-3 rounded-field border border-line bg-bg-2/40 px-3 py-2.5 text-left text-small text-fg-1">
      <span>{children}</span><span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${on ? "bg-brand" : "bg-white/15"}`}><span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${on ? "translate-x-[18px]" : "translate-x-0.5"}`} /></span>
    </button>
  );
  return (
    <Modal open={open} onClose={onClose} title="Auto-fill" width={460}>
      <div className="space-y-3 px-4 pb-6 pt-4 sm:px-6">
        <div>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-label text-fg-3">Use first</div>
          <Segmented block size="md" label="Sort" value={order} onChange={setOrder} options={[{ value: "low", label: "Lowest rating" }, { value: "high", label: "Highest rating" }]} />
        </div>
        <Toggle on={storageFirst} set={setStorageFirst}>Use SBC storage first</Toggle>
        <Toggle on={skipPromo} set={setSkipPromo}>Skip Season Stars and Legends</Toggle>
        <div className="flex items-center gap-2 rounded-field border border-brand/30 bg-brand/[.06] px-3 py-2.5 text-small text-fg-2"><Shield className="h-4 w-4 shrink-0 text-brand" />{protectedN} protected {protectedN === 1 ? "card is" : "cards are"} never used. Protect cards in My Club.</div>
        <Button variant="primary" size="lg" block icon={<Wand2 />} disabled={!empty} onClick={() => onFill(autoFill(ch, squad, pool, { order, skipPromo, storageFirst }))}>
          {empty ? `Fill ${empty} empty slot${empty > 1 ? "s" : ""}` : "No empty slots"}
        </Button>
      </div>
    </Modal>
  );
}

function Meter({ label, v, t, max, min, suffix = "" }) {
  const ok = v >= t, f = x => Math.max(0, Math.min(1, (x - min) / (max - min)));
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between text-small"><span className="text-fg-2">{label}</span>
        <span className={`num font-display text-[1.4rem] font-bold leading-none ${ok && t ? "text-brand" : "text-fg-1"}`}>{v}<span className="text-[.75em] text-fg-3">{suffix}</span></span></div>
      <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/[.07]">
        <div className={`h-full origin-left rounded-full transition-transform duration-500 ease-out ${ok ? "bg-brand" : "bg-[linear-gradient(90deg,rgb(var(--danger)),rgb(var(--gold)))]"}`} style={{ transform: `scaleX(${f(v)})` }} />
        {t > 0 && <div className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `${f(t) * 100}%` }} title={`Required ${t}`} />}
      </div>
      {t > 0 && <div className="mt-1 text-right text-[11px] text-fg-3">required {t}</div>}
    </div>
  );
}

// ------------------------------------------------------------------------- picker
function Picker({ open, ch, slotId, squad, pool, storageCount, used, usedKeys = new Set(), dupeWarn, coins, onClose, onPick, onRemove, onBuy, onTopUp }) {
  const F = FORMATIONS[ch.formation], slot = F.slots.find(s => s.id === slotId);
  const low = ch.req.some(r => r.id === "low");
  const [tab, setTab] = useState("club"), [fit, setFit] = useState("fit"), [min, setMin] = useState(0), [q, setQ] = useState(""), [band, setBand] = useState(low ? "silver" : "rare"), [seed, setSeed] = useState(0);
  useEffect(() => { if (open) { setTab("club"); setQ(""); } }, [open, slotId]);
  const list = useMemo(() => {
    if (!slot) return [];
    const s = q.trim().toLowerCase();
    return pool.filter(p => (tab === "storage" ? p.fromStorage : !p.fromStorage) && !used.has(p.uid) && !usedKeys.has(cardKey(p)) && p.rating >= min && (fit === "all" || fits(slot.pos, p)) && (!s || `${p.first} ${p.name}`.toLowerCase().includes(s)))
      .sort((a, b) => b.rating - a.rating).slice(0, 60);
  }, [pool, used, usedKeys, min, fit, q, slot, tab]);
  const offers = useMemo(() => (slot ? marketOffers(ch.formation, slotId, squad, band).filter(p => !usedKeys.has(cardKey(p))) : []), [slot, slotId, band, seed, open, usedKeys]);
  if (!slot) return <Modal open={false} onClose={onClose} label="Choose a player" />;
  const current = squad[slotId];
  return (
    <Modal open={open} onClose={onClose} title={slot.id === slot.pos ? slot.pos : `${slot.id} · ${slot.pos}`} width={780}>
      {/* clip, not hidden: a scrolled-into-view filter must not shift the whole sheet sideways */}
      <div className="min-w-0 px-4 pb-6 pt-4 [overflow-x:clip] sm:px-6">
        <Segmented block size="md" label="Source" value={tab} onChange={setTab}
          options={[
            { value: "club", label: <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />Club</span> },
            { value: "storage", label: <span className="inline-flex items-center gap-1.5"><Archive className="h-4 w-4" />Storage</span>, badge: storageCount || undefined },
            { value: "market", label: <span className="inline-flex items-center gap-1.5"><ShoppingCart className="h-4 w-4" />Market</span> },
          ]} />
        {dupeWarn && <p className="mt-3 rounded-field border border-danger/40 bg-danger/[.08] px-3 py-2 text-small font-semibold text-danger">This player is already in the squad: {dupeWarn.first} {dupeWarn.name}.</p>}
        {current && !current.brick && <Button variant="ghost" size="sm" className="mt-3" icon={<Trash2 />} onClick={onRemove}>Remove {current.name} from this slot</Button>}
        {tab !== "market" ? (
          <>
            {tab === "storage" && <p className="mt-3 text-[12px] text-fg-3">SBC storage holds up to {STORAGE_MAX} duplicates you parked after opening packs. Use them here instead of selling them.</p>}
            <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
              <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name" prefix={<Search />} aria-label="Search players" />
              <Segmented size="sm" label="Position" value={fit} onChange={setFit} options={[{ value: "fit", label: `Fits ${slot.pos}` }, { value: "all", label: "All" }]} />
            </div>
            <div className="mt-2"><Segmented size="sm" label="Minimum rating" value={min} onChange={setMin} options={[0, 75, 80, 84, 87, 90].map(v => ({ value: v, label: v ? `${v}+` : "Any" }))} /></div>
            {list.length ? (
              <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {list.map(p => (
                  <li key={p.uid} className="relative">
                    <button type="button" onClick={() => onPick(p)} aria-label={`Pick ${p.first} ${p.name}, ${p.rating} ${p.pos}${p.protected ? ", protected" : ""}`} className="pressable w-full rounded-[10px] transition-transform duration-hover hover:-translate-y-1"><PlayerCard p={p} w={96} glow={false} /></button>
                    {p.protected && <span className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-brand text-bg-0 shadow-e1" title="Protected"><Shield className="h-3.5 w-3.5" /></span>}
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-card border border-dashed border-line-strong px-4 py-8 text-center text-small text-fg-2">
                {tab === "storage" ? "Nothing in SBC storage matches. " : "No cards in your club match. "}
                <button type="button" className="font-semibold text-brand underline-offset-2 hover:underline" onClick={() => setTab("market")}>Buy one on the market</button>
              </div>
            )}
          </>
        ) : (
          <>
            <div className="mt-4"><Segmented size="sm" label="Card type" value={band} onChange={setBand} options={BANDS.map(b => ({ value: b.id, label: b.label }))} /></div>
            <p className="mt-2 text-[12px] text-fg-3">Demo market: cards cost demo coins from your balance and join your club as "Club only". Offers for {slot.pos} that link with the neighbours come first.</p>
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {offers.map(p => {
                const can = coins >= p.price;
                return (
                  <li key={p.uid} className="flex flex-col items-center gap-1.5">
                    <PlayerCard p={p} w={96} glow={false} />
                    <Button size="sm" block variant={can ? "gold" : "outline"} onClick={() => (can ? onBuy(p) : onTopUp())} className="!h-8 !px-1 !text-[12px]">
                      <CoinIcon className="h-3.5 w-3.5" />{fmtShort(p.price)}
                    </Button>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 flex items-center justify-between text-[12px] text-fg-3">
              <span>Balance: <b className="num text-gold">{fmt(coins)}</b></span>
              <button type="button" className="font-semibold text-brand hover:underline" onClick={() => setSeed(x => x + 1)}>New offers</button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

// ------------------------------------------------------------------------- exchange animation
// Cards flash gold, then fly to the centre as they shrink and fade, shedding sparks on the
// way; a ring bursts in the centre and the walkout takes over. WAAPI, transform/opacity only.
function Burn({ rects, accent, onDone }) {
  const reduced = usePrefersReducedMotion();
  const layer = useRef(null);
  useEffect(() => {
    if (reduced) { const t = setTimeout(onDone, 300); return () => clearTimeout(t); }
    const el = layer.current, cx = innerWidth / 2, cy = innerHeight / 2, anims = [];
    el.querySelectorAll("[data-card]").forEach((c, i) => {
      const r = rects[i].r, dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      anims.push(c.animate([
        { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
        { transform: "translate(0,-6px) scale(1.06) rotate(0deg)", opacity: 1, offset: 0.3 },
        { transform: `translate(${dx}px, ${dy}px) scale(.15) rotate(${i % 2 ? 24 : -24}deg)`, opacity: 0 },
      ], { duration: 1500, delay: 120 + i * 45, easing: "cubic-bezier(.55,0,.3,1)", fill: "forwards" }));
    });
    el.querySelectorAll("[data-flash]").forEach((f, i) => anims.push(f.animate([{ opacity: 0 }, { opacity: 1, offset: 0.25 }, { opacity: 0 }], { duration: 900, delay: i * 45, fill: "forwards" })));
    el.querySelectorAll("[data-spark]").forEach(s => {
      const sx = +s.dataset.sx, sy = +s.dataset.sy, d = +s.dataset.d;
      anims.push(s.animate([{ transform: `translate(${sx}px, ${sy}px) scale(1)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${cx}px, ${cy}px) scale(.3)`, opacity: 0 }],
        { duration: 1200, delay: 400 + d, easing: "cubic-bezier(.6,0,.4,1)", fill: "forwards" }));
    });
    const ring = el.querySelector("[data-ring]"), core = el.querySelector("[data-core]");
    anims.push(core.animate([{ transform: "translate(-50%,-50%) scale(0)", opacity: 0 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.6 }, { transform: "translate(-50%,-50%) scale(1.6)", opacity: 0 }], { duration: 900, delay: 1300, fill: "forwards", easing: "ease-out" }));
    anims.push(ring.animate([{ transform: "translate(-50%,-50%) scale(.2)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(5)", opacity: 0 }], { duration: 800, delay: 1650, fill: "forwards", easing: "cubic-bezier(.2,.8,.2,1)" }));
    const t = setTimeout(onDone, 2350);
    return () => { clearTimeout(t); anims.forEach(a => a.cancel()); };
  }, []);
  const sparks = rects.flatMap(({ r }, i) => Array.from({ length: 6 }, (_, k) => ({ key: `${i}-${k}`, sx: r.left + Math.random() * r.width, sy: r.top + Math.random() * r.height, d: i * 45 + k * 60 })));
  return (
    <div ref={layer} className="fixed inset-0 z-[90]" role="status" aria-live="polite">
      <span className="sr-only">Exchanging your squad…</span>
      <div className="absolute inset-0 bg-bg-0/70 backdrop-blur-[2px]" />
      {rects.map(({ id, p, r }) => (
        <div key={id} data-card className="absolute" style={{ left: r.left, top: r.top, width: r.width }}>
          <PlayerCard p={p} w={r.width} glow={false} />
          <div data-flash className="absolute inset-0 rounded-[10px] opacity-0" style={{ background: "radial-gradient(circle, #fff7d6, #fbbf24 45%, transparent 75%)", mixBlendMode: "screen" }} />
        </div>
      ))}
      {sparks.map(s => <span key={s.key} data-spark data-sx={s.sx} data-sy={s.sy} data-d={s.d} className="absolute left-0 top-0 h-2 w-2 rounded-full bg-gold opacity-0 shadow-[0_0_10px_#fbbf24]" />)}
      <div data-core className="absolute left-1/2 top-1/2 h-40 w-40 rounded-full opacity-0" style={{ background: `radial-gradient(circle, #fffbea, #fbbf24 35%, ${accent}66 60%, transparent 72%)` }} />
      <div data-ring className="absolute left-1/2 top-1/2 h-24 w-24 rounded-full border-4 border-gold opacity-0" />
    </div>
  );
}
