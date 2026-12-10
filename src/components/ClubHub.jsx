import { Fragment, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Pencil, Check, X, Wand2, Users, LayoutGrid, History, Settings2, Coins, Gauge, Swords, Lock, RotateCcw, Copy, LogOut, LogIn, UserPlus, Shirt, Lightbulb, Undo2, ListOrdered, Eraser, Package, Crown, AlertTriangle, SendHorizontal, Gamepad2, Monitor, Wallet, NotebookPen } from "lucide-react";
import ClubCrest, { Kit } from "./ClubCrest.jsx";
import { VipPanel, BonusWallet, ReferralPanel, RankBadge } from "./Loyalty.jsx";
import Pitch from "./Pitch.jsx";
import PlayerCard from "./PlayerCard.jsx";
import Modal from "./Modal.jsx";
import Club from "./Club.jsx";
import PlayerActionDrawer, { SbcList } from "./PlayerActionDrawer.jsx";
import LinkAccounts from "./LinkAccounts.jsx";
import { SecurityPanel } from "./SecurityPanel.jsx";
import { CoinIcon } from "./Icons.jsx";
import VipSavingsBanner from "./VipSavingsBanner.jsx";
import RankLadder from "./RankLadder.jsx";
import { Button, Badge, Segmented } from "../ui/index.js";
import { spring, ease } from "../motion.js";
import { fmt, fmtShort } from "../data.js";
import { FORMATIONS, fits } from "../sbc.js";
import { tierOf, TIERS } from "../auth.js";
import { isDone } from "../orders.js";
import { getLang } from "../i18n.js";
import { FORMATION, BENCH_SIZE, SHAPES, SYMBOLS, COLORS, STADIUMS, KITS, TROPHIES, RECOVERY_PER_MONTH, squadOf, squadOvr, squadChem, autoSquad, clubValue, recordOf, recoveryLeft, inSquad, sbcUids } from "../club.js";
import { cardKey } from "../odds.js";
import { legacyDiscountPct } from "../legacy.js";
import { Vault, Sparkles } from "lucide-react";

// My Club hub: the club's home screen in a console-menu style. Banner with the crest,
// name and three club numbers; four tabs (Squad, Club players, Club history, Club settings).
// Q / E switch tabs like shoulder buttons.
const TABS = [
  { id: "squad", label: "Squad", icon: Users },
  { id: "players", label: "Club players", icon: LayoutGrid },
  { id: "history", label: "Club history", icon: History },
  { id: "vip", label: "VIP & bonus", icon: Crown },
  { id: "invite", label: "Invite a friend", icon: UserPlus },
  { id: "settings", label: "Club settings", icon: Settings2 },
];

export default function ClubHub(props) {
  const { s, hub, onHub, user, tab, setTab } = props;
  const { lineup, bench } = useMemo(() => squadOf(hub, s.players), [hub, s.players]);
  const ovr = squadOvr(lineup), value = useMemo(() => clubValue(s.players), [s.players]), rec = recordOf(s);
  // Player Action Drawer: { uid, where }; pick = the squad picker ({ kind: "slot", id } | { kind: "bench", i })
  const [act, setAct] = useState(null), [pick, setPick] = useState(null), [sbcMany, setSbcMany] = useState(null);
  const sbcSet = useMemo(() => sbcUids(s), [s.sbcDraft]);
  const locate = uid => { const id = Object.keys(lineup).find(k => lineup[k]?.uid === uid); if (id) return { kind: "slot", id }; const i = bench.findIndex(b => b?.uid === uid); return i >= 0 ? { kind: "bench", i } : { kind: "club" }; };
  const openCard = p => setAct({ uid: p.uid, where: locate(p.uid) });
  const actCard = act ? s.players.find(p => p.uid === act.uid) || null : null;

  useEffect(() => {
    const key = e => {
      if (e.target.closest?.("input, textarea, select, [contenteditable], [role=dialog]") || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key.toLowerCase(), i = TABS.findIndex(x => x.id === tab);
      if (k === "q") setTab(TABS[(i + TABS.length - 1) % TABS.length].id);
      if (k === "e") setTab(TABS[(i + 1) % TABS.length].id);
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [tab, setTab]);

  return (
    <div className="mx-auto max-w-[1040px] space-y-4">
      <div className="space-y-3">
      <Banner hub={hub} onHub={onHub} value={value} ovr={ovr} rec={rec} xi={Object.keys(lineup).length} />

      {/* console tab bar */}
      <div className="flex items-center gap-2 rounded-[14px] border border-line bg-bg-0/85 p-1.5 shadow-e2 backdrop-blur-md">
        <kbd className="hidden h-7 min-w-9 place-items-center rounded-md border border-line-strong bg-bg-2 px-1.5 font-sans text-[12px] font-bold text-fg-2 sm:grid" title="Previous tab (Q)">Q</kbd>
        <div role="tablist" aria-label="My Club" className="no-scrollbar flex flex-1 gap-0.5 overflow-x-auto lg:justify-center"
          style={{ maskImage: "linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 10px), transparent 100%)", WebkitMaskImage: "linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 10px), transparent 100%)" }}>
          {TABS.map(x => {
            const on = x.id === tab;
            return (
              <button key={x.id} type="button" role="tab" aria-selected={on} onClick={() => setTab(x.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 py-1.5 font-display text-[11px] font-bold uppercase italic tracking-wide transition-colors sm:gap-2 sm:px-3.5 sm:py-2 sm:text-[13.5px] ${on ? "text-bg-0" : "text-fg-3 hover:text-fg-1"}`}>
                {on && <motion.span layoutId="hub-tab" transition={spring.snappy} className="absolute inset-0 rounded-[10px] bg-brand-fill shadow-[0_0_24px_-6px_rgb(var(--brand)/.9)]" />}
                <x.icon className="relative h-3.5 w-3.5 sm:h-4 sm:w-4" /><span className="relative">{x.label}</span>
              </button>
            );
          })}
        </div>
        <kbd className="hidden h-7 min-w-9 place-items-center rounded-md border border-line-strong bg-bg-2 px-1.5 font-sans text-[12px] font-bold text-fg-2 sm:grid" title="Next tab (E)">E</kbd>
      </div>
      </div>

      {s.owned.length > 0 && tab !== "players" && (
        <button type="button" onClick={() => setTab("players")} className="flex w-full items-center gap-3 rounded-[12px] border border-gold/40 bg-gold/10 px-4 py-2.5 text-left text-[13.5px] font-semibold text-gold transition-colors hover:bg-gold/15">
          <Package className="h-4 w-4" />{s.owned.length === 1 ? "1 unopened pack is waiting" : `${s.owned.length} unopened packs are waiting`}<span className="ml-auto text-[12px] uppercase tracking-wider">Open →</span>
        </button>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22, ease: ease.out }}>
          {tab === "squad" && <SquadTab {...props} lineup={lineup} bench={bench} ovr={ovr} pick={pick} setPick={setPick} onCard={openCard} sbcSet={sbcSet} />}
          {tab === "players" && <PlayersTab {...props} squadSet={inSquad(hub)} sbcSet={sbcSet} onCard={openCard} onSbcMany={setSbcMany} />}
          {tab === "history" && <HistoryTab {...props} />}
          {tab === "vip" && (
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
              <div className="space-y-5">
                <VipPanel user={props.user} volume={props.volume} onSignIn={props.onSignIn} />
                <RankLadder vipSub={props.vipSub} onOpenVip={props.onOpenVip} onClaim={props.onClaimRankRewards} />
              </div>
              <div className="space-y-5">
                <BonusWallet bonus={s.bonus || 0} log={s.bonusLog || []} />
                <SeasonVault coins={s.coins} vault={s.vault || 0} carryover={props.carryover} onDeposit={props.onVaultDeposit} cap={props.vaultCap} vipCap={props.vipVaultCap} isVip={props.vipActive} vipSub={props.vipSub} onOpenVip={props.onOpenVip} />
              </div>
            </div>
          )}
          {tab === "invite" && <ReferralPanel user={props.user} onSignIn={props.onSignIn} onDemo={props.onReferralDemo} />}
          {tab === "settings" && <SettingsTab {...props} />}
        </motion.div>
      </AnimatePresence>

      <PlayerActionDrawer p={actCard} where={act?.where || { kind: "club" }} s={s} hub={hub} lineup={lineup} bench={bench} sbcSet={sbcSet}
        onClose={() => setAct(null)} onHub={onHub} onSell={props.clubProps.onSell} onSbc={props.onSbc} onEvolve={props.onEvolve} onInspect={props.onInspect}
        onPick={w => { setTab("squad"); setPick(w); }} />
      <Modal open={!!sbcMany} onClose={() => setSbcMany(null)} label="Send selected to SBC" width={460}>
        <div className="p-5 sm:p-6">
          <h3 className="pr-10 font-display text-[1.4rem] font-black uppercase italic text-fg-1">{`Send ${sbcMany?.length || 0} cards to SBC`}</h3>
          <p className="mb-3 mt-1 text-[12.5px] text-fg-3">The cards fill free slots of the challenge, positions first. Then the challenge opens.</p>
          {sbcMany && <SbcList s={s} cards={s.players.filter(p => sbcMany.includes(p.uid))} onPick={ch => { props.onSbc(ch.id, sbcMany); setSbcMany(null); }} />}
        </div>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------- banner
function Banner({ hub, onHub, value, ovr, rec, xi }) {
  const [edit, setEdit] = useState(false), [name, setName] = useState(hub.name), [crestOpen, setCrestOpen] = useState(false);
  const st = STADIUMS.find(x => x.id === hub.stadium) || STADIUMS[0];
  const save = () => { const n = name.trim().replace(/\s+/g, " ").slice(0, 24); if (n) onHub({ name: n.toUpperCase() }); setEdit(false); };
  return (
    <section className="relative overflow-hidden rounded-panel border border-line-strong shadow-e3" aria-labelledby="hub-name">
      {/* backdrop: stadium colours, floodlight beams, club colour wash */}
      <div aria-hidden="true" className="absolute inset-0" style={{ background: `linear-gradient(120deg, ${hub.crest.c2} 0%, ${st.sky[0]} 45%, ${st.sky[1]} 100%)` }} />
      <div aria-hidden="true" className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(60% 120% at 12% 50%, ${hub.crest.c1}40, transparent 60%), conic-gradient(from 200deg at 85% -20%, transparent 0deg, ${st.light}22 12deg, transparent 24deg, ${st.light}18 40deg, transparent 52deg)` }} />
      <div aria-hidden="true" className="absolute inset-0 opacity-[.07] [background:repeating-linear-gradient(115deg,#fff_0_2px,transparent_2px_14px)]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1" style={{ background: `linear-gradient(90deg, ${hub.crest.c1}, transparent)` }} />

      <div className="relative grid gap-4 p-4 sm:px-6 sm:py-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <button type="button" onClick={() => setCrestOpen(o => !o)} aria-expanded={crestOpen} aria-label="Edit club crest" title="Edit crest"
            className="group relative shrink-0 rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-brand">
            <motion.div key={JSON.stringify(hub.crest)} initial={{ scale: 0.85, rotate: -6 }} animate={{ scale: 1, rotate: 0 }} transition={spring.pop}>
              <ClubCrest crest={hub.crest} className="h-16 w-16 sm:h-24 sm:w-24" title={`${hub.name} crest`} />
            </motion.div>
            <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full border border-line-strong bg-bg-0/90 text-fg-2 shadow-e1 transition-colors group-hover:text-brand"><Pencil className="h-3.5 w-3.5" /></span>
          </button>
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-[.32em] text-fg-3">My Club</div>
            {edit ? (
              <form onSubmit={e => { e.preventDefault(); save(); }} className="mt-1 flex items-center gap-2">
                <input autoFocus value={name} onChange={e => setName(e.target.value.slice(0, 24))} aria-label="Club name" maxLength={24}
                  onKeyDown={e => { if (e.key === "Escape") { setName(hub.name); setEdit(false); } }}
                  className="h-12 min-w-0 flex-1 rounded-[10px] border border-brand/60 bg-bg-0/70 px-3 font-display text-[clamp(1.4rem,4vw,2.4rem)] font-black uppercase italic text-fg-1 outline-none" />
                <button type="submit" aria-label="Save name" className="grid h-10 w-10 place-items-center rounded-[10px] bg-brand text-bg-0"><Check className="h-5 w-5" /></button>
                <button type="button" aria-label="Cancel" onClick={() => { setName(hub.name); setEdit(false); }} className="grid h-10 w-10 place-items-center rounded-[10px] border border-line text-fg-2"><X className="h-5 w-5" /></button>
              </form>
            ) : (
              <div className="mt-1 flex min-w-0 items-center gap-3">
                <h1 id="hub-name" className="line-clamp-2 break-words font-display text-[clamp(1.5rem,3.6vw,2.6rem)] font-black uppercase italic leading-[.95] text-fg-1 [text-shadow:0_4px_30px_rgb(0_0_0/.6)]" data-no-i18n>{hub.name}</h1>
                <button type="button" onClick={() => { setName(hub.name); setEdit(true); }} aria-label="Rename club" title="Rename club"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-bg-0/50 text-fg-2 transition-colors hover:border-brand/60 hover:text-brand"><Pencil className="h-4 w-4" /></button>
              </div>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="rounded-md bg-bg-0/50 px-2 py-0.5 font-bold uppercase tracking-[.18em] text-fg-2">{`Est. ${hub.est}`}</span>
              <span className="rounded-md bg-bg-0/50 px-2 py-0.5 font-semibold text-fg-3">{FORMATION} · {xi}/11</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:w-[400px]">
          <BigStat icon={Coins} label="Club value" tone="text-gold" value={<><CoinIcon className="h-5 w-5" />{fmtShort(value)}</>} title={`${fmt(value)} coins (market value of every card)`} />
          <BigStat icon={Gauge} label="Team OVR" tone="text-brand" value={<>{ovr || "—"}<span className="ml-1 text-[.5em] font-bold not-italic text-fg-3">OVR</span></>} title="Rating of the active starting XI" />
          <BigStat icon={Swords} label="Club record" tone="text-fg-1" value={<span className="whitespace-nowrap text-[.78em]"><span className="text-emerald">{rec.w}W</span><span className="text-fg-3"> - </span><span className="text-fg-2">{rec.d}D</span><span className="text-fg-3"> - </span><span className="text-danger">{rec.l}L</span></span>} title="Wins, draws and losses in Draft matches and Arcade rounds" />
        </div>
      </div>

      <AnimatePresence initial={false}>
        {crestOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: ease.out }} className="relative overflow-hidden border-t border-line bg-bg-0/70 backdrop-blur-md">
            <div className="p-5 sm:px-8"><CrestEditor crest={hub.crest} onChange={c => onHub({ crest: c })} onDone={() => setCrestOpen(false)} /></div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
function BigStat({ icon: I, label, value, tone, title }) {
  return (
    <div title={title} className="rounded-[12px] border border-white/10 bg-bg-0/55 p-2.5 shadow-[inset_0_1px_0_rgb(255_255_255/.06)] backdrop-blur-sm sm:p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-fg-3 sm:text-[11px]"><I className="h-3.5 w-3.5" />{label}</div>
      <div className={`mt-1.5 flex items-center gap-1.5 font-display text-[clamp(1.1rem,2.4vw,1.6rem)] font-black italic leading-none ${tone}`}>{value}</div>
    </div>
  );
}

// ---------------------------------------------------------------- crest editor
function CrestEditor({ crest, onChange, onDone }) {
  const set = p => onChange({ ...crest, ...p });
  const Swatches = ({ k, label }) => (
    <div>
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {COLORS.map(c => (
          <button key={c} type="button" onClick={() => set({ [k]: c })} aria-label={`${label} ${c}`} aria-pressed={crest[k] === c}
            className={`h-7 w-7 rounded-full border-2 transition-transform hover:scale-110 ${crest[k] === c ? "scale-110 border-white" : "border-white/15"}`} style={{ background: c }} />
        ))}
      </div>
    </div>
  );
  return (
    <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)] md:items-start">
      <div className="flex justify-center"><ClubCrest crest={crest} className="h-32 w-32" /></div>
      <div className="space-y-4">
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">Shape</div>
          <div className="flex flex-wrap gap-2">
            {SHAPES.map(x => (
              <button key={x.id} type="button" onClick={() => set({ shape: x.id })} aria-pressed={crest.shape === x.id}
                className={`flex items-center gap-2 rounded-[10px] border px-2.5 py-1.5 text-[13px] font-semibold ${crest.shape === x.id ? "border-brand bg-brand/10 text-fg-1" : "border-line text-fg-3 hover:text-fg-1"}`}>
                <ClubCrest crest={{ ...crest, shape: x.id }} className="h-7 w-7" glow={false} />{x.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">Symbol</div>
          <div className="flex flex-wrap gap-2">
            {SYMBOLS.map(x => (
              <button key={x.id} type="button" onClick={() => set({ symbol: x.id })} aria-pressed={crest.symbol === x.id}
                className={`flex items-center gap-2 rounded-[10px] border px-2.5 py-1.5 text-[13px] font-semibold ${crest.symbol === x.id ? "border-brand bg-brand/10 text-fg-1" : "border-line text-fg-3 hover:text-fg-1"}`}>
                <ClubCrest crest={{ ...crest, symbol: x.id }} className="h-7 w-7" glow={false} />{x.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2"><Swatches k="c1" label="Main colour" /><Swatches k="c2" label="Second colour" /></div>
        {onDone && <Button size="sm" variant="outline" icon={<Check className="h-4 w-4" />} onClick={onDone}>Done</Button>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- squad
function SquadTab({ s, hub, onHub, lineup, bench, ovr, onInspect, pick, setPick, onCard, sbcSet }) {
  const chem = squadChem(lineup);
  const sm = typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches;
  const auto = () => onHub(autoSquad(s.players));
  const [dupeWarn, setDupeWarn] = useState(null);
  const [sbcWarn, setSbcWarn] = useState(null);
  const byUid = useMemo(() => Object.fromEntries(s.players.map(p => [p.uid, p])), [s.players]);
  const place = card => {
    const L = { ...(hub.lineup || {}) }, B = Array.from({ length: BENCH_SIZE }, (_, i) => hub.bench?.[i] || null);
    const cur = pick.kind === "slot" ? L[pick.id] : B[pick.i];
    // where the chosen card is now (it swaps with the current occupant)
    const fromSlot = card && Object.keys(L).find(k => L[k] === card.uid), fromBench = card ? B.indexOf(card.uid) : -1;
    // A player (by cardKey) can only hold one slot: a different card of someone already
    // fielded elsewhere (e.g. a bench Gold card next to a starting Star of the Week of the
    // same footballer) is refused instead of fielding both at once.
    if (card) {
      const elsewhere = [...Object.entries(L).filter(([k]) => k !== fromSlot), ...B.map((uid, i) => [i, uid]).filter(([i]) => i !== fromBench)]
        .some(([, uid]) => uid && uid !== cur && byUid[uid] && cardKey(byUid[uid]) === cardKey(card));
      if (elsewhere) { setDupeWarn(card); return; }
      // committed to an in-progress SBC squad: can't also be fielded here
      if (sbcSet.has(card.uid)) { setSbcWarn(card); return; }
    }
    setDupeWarn(null); setSbcWarn(null);
    if (fromSlot) L[fromSlot] = cur || undefined;
    if (fromBench >= 0) B[fromBench] = cur || null;
    if (pick.kind === "slot") L[pick.id] = card?.uid; else B[pick.i] = card?.uid || null;
    Object.keys(L).forEach(k => { if (!L[k]) delete L[k]; });
    onHub({ lineup: L, bench: B });
    setPick(null);
  };
  const target = pick?.kind === "slot" ? FORMATIONS[FORMATION].slots.find(x => x.id === pick.id) : null;

  return (
    <div className="mx-auto grid max-w-[1040px] gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="mx-auto w-full max-w-[560px] space-y-4" aria-labelledby="xi-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="xi-title" className="font-display text-[1.6rem] font-black uppercase italic leading-none text-fg-1">Active squad</h2>
            <p className="mt-1 text-small text-fg-3">{`${FORMATION} · Team OVR ${ovr || "—"} · Chemistry ${chem.total}/${chem.max}`}</p>
            <p className="text-[12px] text-fg-3">Tap a player for actions, or an empty slot to add one.</p>
          </div>
          <div className="flex gap-2">
            {(Object.keys(lineup).length > 0 || bench.some(Boolean)) && <Button variant="outline" size="md" icon={<Eraser className="h-4 w-4" />} onClick={() => onHub({ lineup: {}, bench: [] })}>Clear</Button>}
            <Button variant="primary" size="md" sheen icon={<Wand2 className="h-4 w-4" />} onClick={auto} disabled={!s.players.length}>Auto-build by rating</Button>
          </div>
        </div>
        {!s.players.length && <p className="rounded-[12px] border border-dashed border-line-strong bg-bg-1/40 p-4 text-center text-small text-fg-2">Your club has no players yet. Open a pack in the store, then come back to build your XI.</p>}
        <div className="mx-auto max-w-[460px]"><Pitch formation={FORMATION} squad={lineup} per={chem.per} onSlot={id => (lineup[id] ? onCard(lineup[id]) : setPick({ kind: "slot", id }))} active={pick?.kind === "slot" ? pick.id : null} /></div>
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em] text-fg-3"><Shirt className="h-3.5 w-3.5" />{`Substitutes · ${bench.filter(Boolean).length}/${BENCH_SIZE}`}</div>
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-[14px] border border-line bg-bg-1/60 p-2 sm:justify-center">
            {bench.map((p, i) => (
              <button key={i} type="button" onClick={() => (p ? onCard(p) : setPick({ kind: "bench", i }))} aria-label={p ? `Sub ${i + 1}: ${p.first} ${p.name}, ${p.rating}. Change` : `Sub ${i + 1}: empty. Add a player`}
                className="pressable shrink-0 rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-brand">
                {p ? <PlayerCard p={p} w={sm ? 62 : 56} glow={false} /> : (
                  <div className="grid place-items-center rounded-[10px] border border-dashed border-line-strong bg-bg-0/40 text-fg-3" style={{ width: sm ? 62 : 56, height: Math.round((sm ? 62 : 56) * 440 / 300) }}>
                    <span className="text-center font-display text-[11px] font-bold">SUB<br />{i + 1}</span>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="space-y-5">
        <TrophyCabinet s={s} ovr={ovr} />
        <StadiumCard hub={hub} onHub={onHub} />
      </div>

      <Picker open={!!pick} onClose={() => { setPick(null); setDupeWarn(null); setSbcWarn(null); }} players={s.players} target={target} benchIndex={pick?.kind === "bench" ? pick.i : null}
        current={pick ? (pick.kind === "slot" ? lineup[pick.id] : bench[pick.i]) : null} hub={hub} onPick={place} onInspect={onInspect} dupeWarn={dupeWarn} sbcWarn={sbcWarn} sbcSet={sbcSet} />
    </div>
  );
}

function Picker({ open, onClose, players, target, benchIndex, current, hub, onPick, dupeWarn, sbcWarn, sbcSet }) {
  const [all, setAll] = useState(false);
  const PAGE = 36;
  const [shownCount, setShownCount] = useState(PAGE);
  useEffect(() => { if (open) { setAll(false); setShownCount(PAGE); } }, [open]);
  useEffect(() => setShownCount(PAGE), [all]);
  const used = inSquad(hub);
  // Other versions of a player already fielded elsewhere can't be picked either — only the
  // exact card already in this slot (shown as "here", disabled) is exempt from its own rule.
  const usedKeys = useMemo(() => {
    const byUid = Object.fromEntries(players.map(p => [p.uid, p]));
    return new Set([...used].filter(uid => uid !== current?.uid).map(uid => byUid[uid] && cardKey(byUid[uid])).filter(Boolean));
  }, [players, used, current?.uid]);
  const list = useMemo(() => {
    const sorted = [...players].sort((a, b) => b.rating - a.rating);
    if (!target || all) return sorted;
    return sorted.filter(p => fits(target.pos, p));
  }, [players, target, all]);
  const title = target ? `${target.id} · ${target.pos}` : `Sub ${benchIndex + 1}`;
  return (
    <Modal open={open} onClose={onClose} label={`Choose a player for ${title}`} width={720}>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pr-10">
          <h3 className="font-display text-[1.5rem] font-black uppercase italic text-fg-1">{`Choose · ${title}`}</h3>
          <div className="flex gap-2">
            {target && <Button size="sm" variant="outline" onClick={() => setAll(v => !v)}>{all ? `Only ${target.pos}` : "All positions"}</Button>}
            {current && <Button size="sm" variant="danger" icon={<X className="h-4 w-4" />} onClick={() => onPick(null)}>Remove</Button>}
          </div>
        </div>
        {dupeWarn && <p className="mt-3 rounded-[10px] border border-danger/40 bg-danger/[.08] px-3 py-2 text-small font-semibold text-danger">This player is already in the squad: {dupeWarn.first} {dupeWarn.name}.</p>}
        {sbcWarn && <p className="mt-3 rounded-[10px] border border-danger/40 bg-danger/[.08] px-3 py-2 text-small font-semibold text-danger">{sbcWarn.first} {sbcWarn.name} is committed to an in-progress SBC squad — remove it from there first.</p>}
        {!list.length && <p className="mt-6 text-center text-small text-fg-3">{target && !all ? `No ${target.pos} cards in your club. Show all positions to use someone out of position.` : "No cards in your club yet."}</p>}
        <ul className="mt-4 grid max-h-[60vh] grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-2.5 overflow-y-auto pr-1">
          {list.slice(0, shownCount).map(p => {
            const here = current?.uid === p.uid, inXI = used.has(p.uid), dupe = !here && usedKeys.has(cardKey(p)), inSbc = !here && sbcSet.has(p.uid);
            return (
              <li key={p.uid} className="relative">
                <button type="button" disabled={here || dupe || inSbc} onClick={() => onPick(p)} aria-label={`${p.first} ${p.name}, ${p.pos} ${p.rating}${inXI ? ", in squad: swap" : dupe ? ", another version already in squad" : inSbc ? ", committed to an SBC" : ""}`}
                  className={`pressable block w-full rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-brand ${here || dupe || inSbc ? "opacity-40" : ""}`}>
                  <PlayerCard p={p} w={96} glow={false} />
                </button>
                {inXI && !here && <Badge variant="solid" tone="brand" size="sm" className="absolute -top-1.5 left-1/2 -translate-x-1/2 shadow-e1">Swap</Badge>}
                {dupe && <Badge variant="solid" tone="danger" size="sm" className="absolute -top-1.5 left-1/2 -translate-x-1/2 shadow-e1">In squad</Badge>}
                {inSbc && <Badge variant="solid" tone="gold" size="sm" className="absolute -top-1.5 left-1/2 -translate-x-1/2 shadow-e1">In SBC</Badge>}
                {target && !fits(target.pos, p) && <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded bg-danger px-1 text-[9px] font-bold uppercase text-white">{p.pos}</span>}
              </li>
            );
          })}
        </ul>
        {shownCount < list.length && (
          <div className="mt-3 text-center">
            <Button size="sm" variant="outline" onClick={() => setShownCount(n => n + PAGE)}>Show more ({list.length - shownCount} left)</Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- trophies
function TrophyArt({ shape, color, lit }) {
  const fill = lit ? `url(#tg-${shape})` : "#11151d", stroke = lit ? "#fff8" : "#2a3140";
  return (
    <svg viewBox="0 0 80 96" className="h-full w-full" aria-hidden="true" style={lit ? { filter: `drop-shadow(0 0 10px ${color}aa)` } : undefined}>
      <defs><linearGradient id={`tg-${shape}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".35" stopColor={color} /><stop offset="1" stopColor={color} stopOpacity=".55" /></linearGradient></defs>
      <path d="M22 86 H58 V92 H22 Z M28 78 H52 L54 86 H26 Z" fill={lit ? color : "#161b25"} opacity={lit ? 0.7 : 1} stroke={stroke} />
      {shape === "cup" && <path d="M20 10 H60 V30 C60 46 51 56 40 58 C29 56 20 46 20 30 Z M20 16 H10 C10 30 16 36 22 38 M60 16 H70 C70 30 64 36 58 38 M36 58 H44 V78 H36 Z" fill={fill} stroke={stroke} strokeWidth="2" />}
      {shape === "plate" && <g fill={fill} stroke={stroke} strokeWidth="2"><circle cx="40" cy="38" r="28" /><circle cx="40" cy="38" r="18" fill="none" /><path d="M36 66 H44 V78 H36 Z" /></g>}
      {shape === "star" && <g fill={fill} stroke={stroke} strokeWidth="2"><path d="M40 8 L48 28 L70 29 L53 43 L59 64 L40 52 L21 64 L27 43 L10 29 L32 28 Z" /><path d="M36 60 H44 V78 H36 Z" /></g>}
      {shape === "medal" && <g stroke={stroke} strokeWidth="2"><path d="M26 6 L40 30 L54 6" fill="none" stroke={lit ? color : "#2a3140"} strokeWidth="6" /><circle cx="40" cy="46" r="20" fill={fill} /><path d="M40 36 L43 43 L50 44 L45 49 L46 56 L40 52 L34 56 L35 49 L30 44 L37 43 Z" fill={lit ? "#fff" : "#1b212d"} stroke="none" /><path d="M36 66 H44 V78 H36 Z" fill={fill} /></g>}
      {shape === "shield" && <g fill={fill} stroke={stroke} strokeWidth="2"><path d="M40 6 L66 14 V36 C66 54 54 64 40 70 C26 64 14 54 14 36 V14 Z" /><path d="M36 70 H44 V78 H36 Z" /></g>}
    </svg>
  );
}
function TrophyCabinet({ s, ovr }) {
  const list = TROPHIES.map(t => ({ ...t, n: t.count(s, ovr) }));
  const won = list.filter(t => t.n > 0).length;
  return (
    <section className="overflow-hidden rounded-panel border border-line bg-[linear-gradient(180deg,#0d1018,#07090e)] shadow-e2" aria-labelledby="cab-title">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 id="cab-title" className="font-display text-[1.2rem] font-black uppercase italic text-fg-1">Trophy cabinet</h2>
        <span className="text-[12px] font-semibold text-fg-3">{`${won}/${list.length} won`}</span>
      </div>
      <ul className="relative grid grid-cols-3 gap-x-2 gap-y-5 px-3 pb-4 pt-5">
        {/* glass shelves */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-[46%] h-1.5 rounded bg-gradient-to-b from-white/15 to-transparent" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-2 bottom-3 h-1.5 rounded bg-gradient-to-b from-white/15 to-transparent" />
        {list.map(t => {
          const lit = t.n > 0;
          return (
            <li key={t.id} tabIndex={0} className="group relative flex flex-col items-center text-center outline-none" aria-label={`${t.name}: ${lit ? `won${t.n > 1 ? ` ×${t.n}` : ""}` : `locked. ${t.how}`}`}>
              {lit && <span aria-hidden="true" className="absolute top-0 h-16 w-16 rounded-full blur-2xl" style={{ background: `${t.color}40` }} />}
              <div className={`relative h-[76px] w-[64px] transition-transform duration-300 group-hover:-translate-y-1 ${lit ? "" : "opacity-80"}`}><TrophyArt shape={t.shape} color={t.color} lit={lit} /></div>
              {lit && t.n > 1 && <span className="absolute right-2 top-0 rounded-full bg-gold px-1.5 text-[10px] font-black text-bg-0">×{t.n}</span>}
              {!lit && <Lock className="absolute top-7 h-4 w-4 text-fg-3" aria-hidden="true" />}
              <div className={`mt-2 text-[11px] font-bold uppercase leading-tight ${lit ? "text-fg-1" : "text-fg-3"}`}>{t.name}</div>
              {/* how to earn: tooltip on hover / focus */}
              {!lit && (
                <div role="tooltip" className="pointer-events-none absolute bottom-full z-10 mb-1 w-44 rounded-[10px] border border-line-strong bg-bg-0/95 p-2 text-[11.5px] leading-snug text-fg-2 opacity-0 shadow-e3 transition-opacity group-hover:opacity-100 group-focus:opacity-100">
                  <Lightbulb className="mb-0.5 mr-1 inline h-3.5 w-3.5 text-gold" />{t.how}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------- stadium
function Arena({ st, crest }) {
  return (
    <svg viewBox="0 0 320 170" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${st.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={st.sky[0]} /><stop offset="1" stopColor={st.sky[1]} /></linearGradient>
        <radialGradient id={`fl-${st.id}`}><stop offset="0" stopColor={st.light} stopOpacity=".9" /><stop offset="1" stopColor={st.light} stopOpacity="0" /></radialGradient>
        <linearGradient id={`beam-${st.id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={st.light} stopOpacity=".35" /><stop offset="1" stopColor={st.light} stopOpacity="0" /></linearGradient>
      </defs>
      <rect width="320" height="170" fill={`url(#sky-${st.id})`} />
      {[40, 280].map(x => (
        <g key={x}>
          <path d={`M${x} 30 L${x - 4} 90 H${x + 4} Z`} fill="#0b0f17" />
          <path d={`M${x} 30 L${x < 160 ? 150 : 170} 150 L${x < 160 ? 90 : 230} 150 Z`} fill={`url(#beam-${st.id})`} />
          <rect x={x - 14} y="22" width="28" height="9" rx="2" fill="#0b0f17" />
          <circle cx={x} cy="26" r="22" fill={`url(#fl-${st.id})`} />
          {[-9, -3, 3, 9].map(d => <circle key={d} cx={x + d} cy="26.5" r="2" fill="#fff" />)}
        </g>
      ))}
      {/* stands */}
      <path d="M0 70 Q160 40 320 70 V120 H0 Z" fill="#0d121c" />
      <path d="M0 70 Q160 40 320 70" fill="none" stroke={crest.c1} strokeWidth="3" />
      {Array.from({ length: 5 }, (_, r) => <path key={r} d={`M0 ${80 + r * 8} Q160 ${52 + r * 8} 320 ${80 + r * 8}`} fill="none" stroke={r % 2 ? crest.c1 : crest.c2} strokeOpacity=".35" strokeWidth="5" strokeDasharray="3 2" />)}
      {/* pitch */}
      <path d="M20 170 L60 112 H260 L300 170 Z" fill={st.turf[0]} />
      {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={`M${20 + i * 46.7} 170 L${60 + i * 33.3} 112 H${76.7 + i * 33.3} L${43.3 + i * 46.7} 170 Z`} fill={i % 2 ? st.turf[1] : st.turf[0]} />)}
      <path d="M20 170 L60 112 H260 L300 170 M160 112 V170 M132 140 a28 10 0 1 0 56 0 a28 10 0 1 0 -56 0" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" />
      <g transform="translate(146 74) scale(.28)"><path d="M50 4 L92 16 V58 C92 88 72 106 50 116 C28 106 8 88 8 58 V16 Z" fill={crest.c2} stroke={crest.c1} strokeWidth="6" /></g>
    </svg>
  );
}
function StadiumCard({ hub, onHub }) {
  const st = STADIUMS.find(x => x.id === hub.stadium) || STADIUMS[0];
  return (
    <section className="overflow-hidden rounded-panel border border-line bg-bg-1/80 shadow-e2" aria-labelledby="stad-title">
      <div className="relative aspect-[320/170]">
        <AnimatePresence mode="wait"><motion.div key={st.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} className="absolute inset-0"><Arena st={st} crest={hub.crest} /></motion.div></AnimatePresence>
        <div className="absolute left-3 top-3 rounded-md bg-bg-0/70 px-2 py-1 backdrop-blur-sm">
          <h2 id="stad-title" className="font-display text-[14px] font-black uppercase italic leading-none text-fg-1">Home stadium</h2>
          <div className="mt-0.5 text-[11px] text-fg-3" data-no-i18n>{hub.name} Arena</div>
        </div>
      </div>
      <div className="space-y-3 p-4">
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">Lighting</div>
          <div role="radiogroup" aria-label="Stadium lighting" className="grid grid-cols-3 gap-1.5">
            {STADIUMS.map(x => (
              <button key={x.id} type="button" role="radio" aria-checked={st.id === x.id} onClick={() => onHub({ stadium: x.id })}
                className={`flex flex-col items-center gap-1 rounded-[10px] border px-1.5 py-2 text-center text-[12px] font-semibold leading-tight transition-colors ${st.id === x.id ? "border-brand bg-brand/10 text-fg-1" : "border-line text-fg-3 hover:text-fg-1"}`}>
                <span className="h-2 w-8 rounded-full" style={{ background: `linear-gradient(90deg, ${x.sky[1]}, ${x.light})` }} />{x.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">Kit</div>
          <div className="grid grid-cols-2 gap-2">
            {KITS.map(k => (
              <button key={k.id} type="button" onClick={() => onHub({ kit: k.id })} aria-pressed={hub.kit === k.id}
                className={`flex items-center gap-2 rounded-[12px] border p-2 text-left transition-colors ${hub.kit === k.id ? "border-brand bg-brand/10" : "border-line hover:border-line-strong"}`}>
                <Kit crest={hub.crest} kit={k.id} className="h-12 w-12" />
                <span className={`font-display text-[14px] font-bold uppercase ${hub.kit === k.id ? "text-fg-1" : "text-fg-3"}`}>{k.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- club players + recovery
function PlayersTab({ s, hub, clubProps, onRecover, squadSet, sbcSet, onCard, onSbcMany, carryover, onVaultDeposit }) {
  const [view, setView] = useState("cards");
  const left = recoveryLeft(s), list = s.recovery?.list || [];
  const hall = s.legacyHall || [];
  return (
    <div className="space-y-5">
      <Segmented label="Club players" value={view} onChange={setView} options={[
        { value: "cards", label: `Club cards · ${s.players.length}` },
        { value: "legacy", label: <span className="inline-flex items-center gap-1.5"><Sparkles className="h-4 w-4" />{`Legacy Hall · ${hall.length}`}</span> },
        { value: "recovery", label: <span className="inline-flex items-center gap-1.5"><Undo2 className="h-4 w-4" />{`Quick sell recovery · ${left}/${RECOVERY_PER_MONTH}`}</span> },
      ]} />
      {view === "cards" && <Club {...clubProps} embedded squadIds={squadSet} sbcIds={sbcSet} onCard={onCard} onSbcMany={onSbcMany} />}
      {view === "legacy" && <LegacyHall hall={hall} carryover={carryover} />}
      {view === "recovery" && (
        <section>
          <p className="mb-4 max-w-2xl text-small text-fg-2">Sold a card by mistake? Buy it back for exactly the coins it sold for. The last 20 quick-sold cards are listed.</p>
          <p className="-mt-3 mb-4 text-small font-semibold text-gold">{`Recoveries left this month: ${left} of ${RECOVERY_PER_MONTH}`}</p>
          {!list.length ? <p className="rounded-panel border border-dashed border-line-strong bg-bg-1/40 p-10 text-center text-body text-fg-2">Nothing quick sold yet.</p> : (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(116px,1fr))] gap-3">
              {list.map(p => (
                <li key={p.uid} className="flex flex-col items-center gap-1.5">
                  <div className="opacity-80 grayscale-[.35]"><PlayerCard p={p} w={110} glow={false} /></div>
                  <Button size="sm" block variant="outline" disabled={!left || s.coins < p.soldFor} onClick={() => onRecover(p.uid)} icon={<RotateCcw className="h-3.5 w-3.5" />}>
                    <span className="inline-flex items-center gap-1"><CoinIcon className="h-3.5 w-3.5" />{fmt(p.soldFor)}</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

// Legacy Hall of Fame: every 92+/Icon card this club has ever pulled, permanently — stays
// listed even once the card itself is sold or spent on a Squad Challenge. Each unique entry
// adds a small, permanent discount in the Coin Shop calculator (src/legacy.js).
function LegacyHall({ hall, carryover }) {
  const step = carryover?.legendDiscountStep ?? 1, max = carryover?.legendDiscountMax ?? 15;
  const pct = legacyDiscountPct(hall, step, max);
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel border border-gold/30 bg-gold/[.06] p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-gold/40 bg-gold/10"><Sparkles className="h-5 w-5 text-gold" /></div>
          <div>
            <div className="font-display text-[15px] font-bold uppercase italic tracking-wide text-fg-1">Legacy Hall of Fame</div>
            <p className="text-[12.5px] text-fg-2">Every 92+ or Icon card this club has ever earned, kept forever — even after it's sold.</p>
          </div>
        </div>
        <div className="text-right">
          <div className="font-display text-[22px] font-black text-gold">{`+${pct}%`}</div>
          <div className="text-[11px] uppercase tracking-wider text-fg-3">Eternal Coin Shop discount</div>
        </div>
      </div>
      {!hall.length ? (
        <p className="rounded-panel border border-dashed border-line-strong bg-bg-1/40 p-10 text-center text-body text-fg-2">No Legends yet — pull a 92+ rated or Icon card from a pack, or craft one in the Card Upgrader, to start the Hall.</p>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(116px,1fr))] gap-3">
          {hall.map(p => (
            <li key={p.pid} className="flex flex-col items-center gap-1.5">
              <PlayerCard p={p} w={110} glow />
              <span className="text-[11px] text-fg-3">{new Date(p.at).toLocaleDateString(getLang(), { day: "numeric", month: "short", year: "numeric" })}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Season Vault: a Coin Shop balance set aside for the next in-site season, with a bonus for
// reserving early. Demo-currency only — no season has ended yet, so the projected amount is
// just the admin's configured recalculation rate applied to what's in the Vault right now.
function SeasonVault({ coins, vault, carryover, onDeposit, cap, isVip, vipSub, onOpenVip, vipCap }) {
  const [amt, setAmt] = useState("");
  const rate = carryover?.rate ?? 0.35, bonusPct = carryover?.vaultBonus ?? 25;
  const room = Math.max(0, (cap ?? Infinity) - vault);
  const n = Math.max(0, Math.min(coins, room, Math.round(Number(amt) || 0)));
  const projected = Math.round(vault * rate);
  return (
    <div className="rounded-panel border border-line bg-bg-1/80 p-4 shadow-e2 sm:p-5">
      <div className="flex items-center gap-2"><Vault className="h-4 w-4 text-gold" /><span className="font-display text-[13.5px] font-bold uppercase italic tracking-wide text-fg-1">Season Vault</span>
        {isVip && <span className="rounded-md bg-gold/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-gold">VIP · full protection</span>}
      </div>
      <p className="mt-1.5 text-[12.5px] leading-relaxed text-fg-2">Set balance aside for the next Z1 season instead of spending it now. It carries over when the new season starts, recalculated at this season's rate.{cap != null && ` Cap: ${fmt(cap)} coins${isVip ? " (FC-ZONE VIP rate)" : " — subscribe to FC-ZONE VIP for a much higher cap"}.`}</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-field border border-line bg-bg-0/60 p-3">
          <div className="text-[11px] uppercase tracking-wider text-fg-3">In the Vault</div>
          <div className="mt-0.5 flex items-center gap-1 font-display text-[18px] font-black text-fg-1"><CoinIcon className="h-4 w-4" />{fmt(vault)}</div>
        </div>
        <div className="rounded-field border border-line bg-bg-0/60 p-3">
          <div className="text-[11px] uppercase tracking-wider text-fg-3">{`Projected at ${Math.round(rate * 100)}% next season`}</div>
          <div className="mt-0.5 flex items-center gap-1 font-display text-[18px] font-black text-gold"><CoinIcon className="h-4 w-4" />{fmt(projected)}</div>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <input value={amt} onChange={e => setAmt(e.target.value.replace(/\D/g, ""))} placeholder="Amount" inputMode="numeric"
          className="h-10 w-full rounded-field border border-line bg-bg-0/60 px-3 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
        <Button variant="emerald" disabled={!n || !onDeposit} onClick={() => { onDeposit?.(n); setAmt(""); }} className="shrink-0 !font-sans !text-[13px] !font-semibold !tracking-normal">
          {`Add +${bonusPct}% bonus`}
        </Button>
      </div>
      {!!n && <p className="mt-2 text-[11.5px] text-fg-3">{`${fmt(n)} now → ${fmt(n + Math.round(n * bonusPct / 100))} in the Vault (early-reservation bonus included).`}</p>}
      {!isVip && (
        <VipSavingsBanner className="mt-3" vipSub={vipSub} onOpenVip={onOpenVip}
          headline="Your balance and Vault aren't protected yet"
          compare={[
            { without: `Vault cap: ${fmt(cap ?? 2000000)} coins`, withVip: `Vault cap: ${fmt(vipCap ?? 20000000)} coins` },
            { without: "Reset risk at season end", withVip: "Fully protected from the next season's reset" },
          ]}
          note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins, VIP only." />
      )}
    </div>
  );
}

// Same 3 platforms the Coin Shop checkout itself offers (src/components/CoinShop.jsx) — this
// modal edits an order's own fields, nothing new.
const EDIT_PLATFORMS = [{ id: "ps", label: "PlayStation 4/5" }, { id: "xbox", label: "Xbox One / Series X|S" }, { id: "pc", label: "PC" }];
// Lets the player fix the one order flagged by an operator and send it straight back to the New
// queue — editing only this site's own order fields (platform, credit destination, note), the
// same fields the checkout itself collects. No marketplace lot, no login credentials: the
// balance was already reserved when the order was placed, so nothing is charged again here.
function EditOrderModal({ order, onClose, onSave }) {
  const [platformId, setPlatformId] = useState("ps"), [dest, setDest] = useState("balance");
  const [gameId, setGameId] = useState(""), [gameEmail, setGameEmail] = useState(""), [note, setNote] = useState("");
  useEffect(() => {
    if (!order) return;
    setPlatformId(order.platformId || "ps");
    setDest(order.dest === "game" ? "game" : "balance");
    setGameId(order.gameId || ""); setGameEmail(order.gameEmail || ""); setNote(order.note || "");
  }, [order?.id]);
  const gameOk = /^[A-Za-z0-9_.-]{4,32}$/.test(gameId.trim()), emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gameEmail.trim());
  const blocked = dest === "game" && (!gameOk || !emailOk);
  const P = EDIT_PLATFORMS.find(p => p.id === platformId) || EDIT_PLATFORMS[0];
  return (
    <Modal open={!!order} onClose={onClose} accent="#F87171" width={480} label="Fix order details">
      {order && (
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-2 text-label uppercase text-fg-3"><AlertTriangle className="h-4 w-4 text-danger" />Fix order {order.id}</div>
          <div className="mt-3 flex gap-2 rounded-card border border-danger/25 bg-danger/[.07] p-3 text-[12.5px] leading-relaxed text-fg-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <span><b className="text-danger">Operator's note:</b> {order.issue?.message}</span>
          </div>
          <fieldset className="mt-4">
            <legend className="mb-2 text-[12px] font-semibold text-fg-2">Platform</legend>
            <div className="grid grid-cols-3 gap-2">
              {EDIT_PLATFORMS.map(p => (
                <button key={p.id} type="button" onClick={() => setPlatformId(p.id)}
                  className={`rounded-[10px] border px-2 py-2 text-[12px] font-semibold transition ${platformId === p.id ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-fg-2 hover:bg-white/5"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="mt-4">
            <legend className="mb-2 text-[12px] font-semibold text-fg-2">Where should the coins go?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {[["balance", "Site balance", Wallet], ["game", "Game account balance", Gamepad2]].map(([k, label, I]) => (
                <button key={k} type="button" role="checkbox" aria-checked={dest === k} onClick={() => setDest(k)}
                  className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[13px] font-semibold transition ${dest === k ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-fg-2 hover:bg-white/5"}`}>
                  <I className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1">{label}</span>
                </button>
              ))}
            </div>
            {dest === "game" && (
              <div className="mt-2 space-y-2">
                <input value={gameId} onChange={e => setGameId(e.target.value)} maxLength={32} placeholder="Public game ID" aria-label="Public game ID"
                  className="h-10 w-full rounded-field border border-line bg-bg-0/60 px-3 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
                <input value={gameEmail} onChange={e => setGameEmail(e.target.value)} maxLength={64} placeholder="you@example.com" aria-label="Email"
                  className="h-10 w-full rounded-field border border-line bg-bg-0/60 px-3 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
                <span className="block text-[11px] text-fg-3">Public ID only (4–32 characters). Never a password.</span>
              </div>
            )}
          </fieldset>
          <label className="mt-4 block">
            <span className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-fg-2"><NotebookPen className="h-4 w-4 text-gold" />Note for the operator <span className="font-normal text-fg-3">(optional)</span></span>
            <textarea value={note} onChange={e => setNote(e.target.value.slice(0, 200))} rows={3} placeholder="e.g. corrected the platform, please check again"
              className="w-full resize-none rounded-field border border-line bg-bg-0/60 px-3 py-2 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
          </label>
          <div className="mt-5 flex gap-3">
            <Button variant="outline" size="lg" onClick={onClose} className="flex-1 !font-sans !text-[0.9375rem] !font-semibold !tracking-normal">Cancel</Button>
            <Button variant="emerald" size="lg" disabled={blocked}
              onClick={() => onSave({ platform: P.label, platformId: P.id, dest, gameId: dest === "game" ? gameId.trim() : order.gameId, gameEmail: dest === "game" ? gameEmail.trim() : order.gameEmail, note: note.trim() })}
              className="flex-[2] uppercase tracking-[.12em]">Save & resend</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

// ---------------------------------------------------------------- history
const STATUS = { cancelled: ["Cancelled", "bg-danger/15 text-danger"], completed: ["Completed", "bg-emerald/15 text-emerald"], pending: ["Pending", "bg-gold/15 text-gold"], processing: ["Processing", "bg-info/15 text-info"], error: ["Problem with order", "bg-danger/15 text-danger"] };
function HistoryTab({ s, orders, now, onRepeat, onFixResubmit, volume, user }) {
  const [editing, setEditing] = useState(null);
  const statusOf = o => (o.status === "error" ? "error" : o.status === "cancelled" ? "cancelled" : o.credited || isDone(o, now) ? "completed" : o.status === "pending" ? "pending" : "processing");
  const topups = (s.history || []).filter(h => h.type === "exchange" || h.type === "topup");
  const credited = orders.filter(o => o.credited).reduce((a, o) => a + o.total, 0);
  const t = tierOf(volume, user?.vipTier);
  const date = d => new Date(d).toLocaleString(getLang(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  return (
    <>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="rounded-panel border border-line bg-bg-1/80 p-4 shadow-e2 sm:p-6" aria-labelledby="ord-title">
        <h2 id="ord-title" className="flex items-center gap-2 font-display text-[1.3rem] font-black uppercase italic text-fg-1"><ListOrdered className="h-5 w-5 text-brand" />Club orders</h2>
        {!orders.length ? <p className="mt-4 text-small text-fg-3">No orders yet. Create one in the Coin Shop and it will show up here with its status.</p> : (
          <div className="-mx-2 mt-3 overflow-x-auto">
            <table className="w-full min-w-[620px] text-[13.5px]">
              <thead><tr className="text-left text-[11px] uppercase tracking-[.16em] text-fg-3">{["Order", "Date", "Platform", "Coins", "Status", ""].map(h => <th key={h} className="px-2 pb-2 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                {orders.map(o => { const st = STATUS[statusOf(o)], flagged = o.status === "error" && o.issue && !o.issue.resolved; return (
                  <Fragment key={o.id}>
                  <tr className="border-t border-line/70">
                    <td className="px-2 py-2.5 font-mono text-[12px] text-fg-2">{o.id}</td>
                    <td className="px-2 py-2.5 text-fg-3">{date(o.created)}</td>
                    <td className="px-2 py-2.5 text-fg-2">{o.platform}</td>
                    <td className="num px-2 py-2.5 font-semibold text-gold">{fmt(o.total)}</td>
                    <td className="px-2 py-2.5"><span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-bold ${st[1]}`}>{flagged && <AlertTriangle className="h-3 w-3" />}{st[0]}</span></td>
                    <td className="px-2 py-2.5 text-right">{onRepeat && <button type="button" onClick={() => onRepeat(o)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-[12px] font-semibold text-fg-2 hover:bg-white/5"><RotateCcw className="h-3.5 w-3.5" />Repeat</button>}</td>
                  </tr>
                  {flagged && (
                    <tr className="border-t border-line/40 bg-danger/5">
                      <td colSpan={6} className="px-2 py-3">
                        <div className="flex flex-wrap items-start gap-3 rounded-[10px] border border-danger/25 bg-bg-0/40 p-3">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[12.5px] font-bold text-danger">Problem with order {o.id}</p>
                            <p className="mt-0.5 text-[12.5px] text-fg-2">{o.issue.message}</p>
                          </div>
                          {onFixResubmit && (
                            <button type="button" onClick={() => setEditing(o)} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-danger px-3 py-1.5 text-[12px] font-bold text-bg-0 hover:opacity-90">
                              <Pencil className="h-3.5 w-3.5" />Edit order details
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                  </Fragment>
                ); })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <div className="space-y-5">
        <section className="grid grid-cols-2 gap-3">
          <BigStat icon={Coins} label="Coins credited" tone="text-gold" value={fmtShort(credited)} />
          <BigStat icon={ListOrdered} label="Orders" tone="text-fg-1" value={orders.length} />
          <div className="col-span-2 rounded-[14px] border border-line bg-bg-1/80 p-3">
            <div className="flex items-center justify-between text-[12px]"><RankBadge tier={t} /><span className="text-fg-3">{`Bonus balance: ${fmt(s.bonus || 0)}`}</span></div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full" style={{ transform: `scaleX(${Math.max(0.03, t.progress)})`, background: t.color }} /></div>
            <div className="mt-1 text-[11.5px] text-fg-3">{t.next ? `${fmt(t.toNext)} more coins in completed orders to ${t.next.name}` : "Top tier reached"}</div>
          </div>
        </section>
        <section className="rounded-panel border border-line bg-bg-1/80 p-4 shadow-e2" aria-labelledby="top-title">
          <h2 id="top-title" className="mb-3 font-display text-[1.1rem] font-black uppercase italic text-fg-1">Coin top-ups</h2>
          {!topups.length ? <p className="text-small text-fg-3">No top-ups yet.</p> : (
            <ul className="max-h-[420px] space-y-1.5 overflow-y-auto pr-1">
              {topups.map(h => (
                <li key={h.id} className="flex items-center gap-2 rounded-[10px] border border-line/70 bg-bg-0/40 px-3 py-2 text-[13px]">
                  <CoinIcon className="h-4 w-4 shrink-0" />
                  <span className="num font-semibold text-gold">+{fmt(h.coins)}</span>
                  <span className="truncate text-fg-3">{h.type === "exchange" ? `Order ${h.id.replace(/h$/, "")}` : "Free top-up"}</span>
                  <span className="ml-auto shrink-0 text-[11.5px] text-fg-3">{date(h.t)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
    <EditOrderModal order={editing} onClose={() => setEditing(null)}
      onSave={fields => { onFixResubmit(editing.id, fields); setEditing(null); }} />
    </>
  );
}

// ---------------------------------------------------------------- settings
function SettingsTab({ hub, onHub, user, update, onSignIn, onSignOut, onReferralDemo }) {
  const [copied, setCopied] = useState(false);
  const link = user ? `${location.origin}${location.pathname}?ref=${user.referral.code}` : "";
  const copy = async () => { try { await navigator.clipboard.writeText(link); } catch {} setCopied(true); setTimeout(() => setCopied(false), 1600); };
  const box = "rounded-panel border border-line bg-bg-1/80 p-4 shadow-e2 sm:p-6";
  const H = ({ children }) => <h2 className="mb-4 font-display text-[1.2rem] font-black uppercase italic text-fg-1">{children}</h2>;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className={box}><H>Crest</H><CrestEditor crest={hub.crest} onChange={c => onHub({ crest: c })} /></section>
      <div className="space-y-5">
        <section className={box}>
          <H>Kits</H>
          <div className="grid grid-cols-2 gap-3">
            {KITS.map(k => (
              <button key={k.id} type="button" onClick={() => onHub({ kit: k.id })} aria-pressed={hub.kit === k.id}
                className={`flex flex-col items-center gap-1 rounded-[14px] border p-3 transition-colors ${hub.kit === k.id ? "border-brand bg-brand/10" : "border-line hover:border-line-strong"}`}>
                <Kit crest={hub.crest} kit={k.id} className="h-24 w-24" />
                <span className="font-display text-[15px] font-bold uppercase text-fg-1">{k.label}</span>
                {hub.kit === k.id && <span className="text-[11px] font-semibold text-brand">Selected</span>}
              </button>
            ))}
          </div>
        </section>
        {!user && (
          <section className={`${box} text-center`}>
            <p className="text-small text-fg-2">Sign in to link your gaming tag, get a club referral code and secure your account. Your crest, kit and squad are kept in this browser either way.</p>
            <Button className="mt-4" icon={<LogIn className="h-4 w-4" />} onClick={onSignIn}>Sign in</Button>
          </section>
        )}
      </div>
      {user && (
        <>
          <section className={box}><H>Gaming tag</H><p className="-mt-2 mb-3 text-[12.5px] text-fg-3">Public PSN / Xbox / PC tag only. Never enter a password for PlayStation, Xbox or Steam here.</p><LinkAccounts user={user} update={update} /></section>
          <section className={box}>
            <H>Account security</H>
            <SecurityPanel user={user} update={update} />
            <button type="button" onClick={onSignOut} className="mt-4 flex items-center gap-2 rounded-[10px] border border-danger/30 px-4 py-2 text-[13.5px] font-semibold text-danger hover:bg-danger/10"><LogOut className="h-4 w-4" />Sign out</button>
          </section>
        </>
      )}
    </div>
  );
}
