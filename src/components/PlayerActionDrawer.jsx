import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, LogOut, ArrowLeftRight, UserPlus, Puzzle, Coins, Zap, BarChart3, Info, ChevronRight, Check, AlertTriangle, Search, Shield, Lock } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { CoinIcon } from "./Icons.jsx";
import { Button } from "../ui/index.js";
import { ease } from "../motion.js";
import { fmt, fmtShort } from "../data.js";
import { RARITY, nationLabel, clubLabel } from "../players.js";
import { sellValue } from "../odds.js";
import { FORMATIONS, fits, marketPrice, CHALLENGES } from "../sbc.js";
import { FORMATION, BENCH_SIZE, gotAt } from "../club.js";
import { leftFor } from "../store.js";
import { getLang } from "../i18n.js";
import DB from "../db/players.json";

// Player Action Drawer: every club card (on the pitch, on the bench or in the club list)
// opens this panel from the right. Squad moves, Squad Challenges, quick sell, Evolution Rush,
// stat comparison and the card's club record live here.
//   where: { kind: "slot", id } | { kind: "bench", i } | { kind: "club" }
export default function PlayerActionDrawer({ p, where, s, hub, lineup, bench, sbcSet, onClose, onHub, onSell, onSbc, onEvolve, onInspect, onPick }) {
  const [panel, setPanel] = useState(null);
  const [armSell, setArmSell] = useState(false);
  useEffect(() => { setPanel(null); setArmSell(false); }, [p?.uid]);
  useEffect(() => {
    if (!p) return undefined;
    const k = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [p, onClose]);

  return (
    <AnimatePresence>
      {p && (
        <motion.div key="pad" className="fixed inset-0 z-[70]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 cursor-default bg-bg-0/60 backdrop-blur-[2px]" />
          <motion.aside role="dialog" aria-modal="true" aria-label={`${p.first} ${p.name}`}
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.32, ease: ease.out }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[400px] flex-col border-l border-line bg-bg-1/95 shadow-e3 backdrop-blur-xl">
            <Body key={p.uid} p={p} where={where} s={s} hub={hub} lineup={lineup} bench={bench} sbcSet={sbcSet} panel={panel} setPanel={setPanel}
              armSell={armSell} setArmSell={setArmSell} onClose={onClose} onHub={onHub} onSell={onSell} onSbc={onSbc} onEvolve={onEvolve} onInspect={onInspect} onPick={onPick} />
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const EVO_TIERS = ["bronze", "silver", "gold"];

function Body({ p, where, s, hub, lineup, bench, sbcSet, panel, setPanel, armSell, setArmSell, onClose, onHub, onSell, onSbc, onEvolve, onInspect, onPick }) {
  const t = RARITY[p.tier];
  const slots = FORMATIONS[FORMATION].slots;
  const value = sellValue(p), inSbc = sbcSet.has(p.uid), prot = (s.protected || []).includes(p.uid);
  const inXI = where.kind === "slot", onBench = where.kind === "bench";
  const toggle = id => setPanel(v => (v === id ? null : id));

  // squad moves on the saved hub (lineup: slotId → uid, bench: 7 uids)
  const L0 = () => ({ ...(hub.lineup || {}) }), B0 = () => Array.from({ length: BENCH_SIZE }, (_, i) => hub.bench?.[i] || null);
  const save = (L, B) => { Object.keys(L).forEach(k => { if (!L[k]) delete L[k]; }); onHub({ lineup: L, bench: B }); };
  const sendToClub = () => {
    const L = L0(), B = B0();
    Object.keys(L).forEach(k => { if (L[k] === p.uid) delete L[k]; });
    save(L, B.map(u => (u === p.uid ? null : u))); onClose();
  };
  const swap = other => {
    const L = L0(), B = B0();
    const spot = u => { const k = Object.keys(L).find(x => L[x] === u); if (k) return ["L", k]; const i = B.indexOf(u); return i >= 0 ? ["B", i] : null; };
    const a = spot(p.uid), b = spot(other);
    const set = (sp, u) => { if (sp[0] === "L") L[sp[1]] = u; else B[sp[1]] = u; };
    if (a && b) { set(a, other); set(b, p.uid); } else if (a) set(a, other);
    save(L, B); onClose();
  };
  const putIn = slotId => {
    const L = L0(), B = B0().map(u => (u === p.uid ? null : u));
    L[slotId] = p.uid; save(L, B); onClose();
  };
  // "Put in starting XI": straight to a free slot of his position, otherwise choose a slot
  const freeFit = slots.find(x => !lineup[x.id] && fits(x.pos, p));
  const startXI = () => (freeFit ? putIn(freeFit.id) : toggle("slots"));

  const evoOk = EVO_TIERS.includes(p.tier) && !prot;
  const sellOk = !p.clubOnly;

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="min-w-0">
          <div className="text-[11px] font-bold uppercase tracking-[.18em] text-fg-3">{inXI ? `Starting XI · ${where.id}` : onBench ? `Substitute ${where.i + 1}` : "Club player"}</div>
          <div className="truncate font-display text-[1.35rem] font-black uppercase italic leading-tight text-fg-1">{`${p.first} ${p.name}`}</div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-fg-3 hover:text-fg-1"><X className="h-4 w-4" /></button>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <div className="flex items-start gap-4">
          <div className="shrink-0"><PlayerCard p={p} w={112} glow={t.neon} /></div>
          <div className="min-w-0 flex-1 space-y-1.5 pt-1 text-[13px]">
            <div className="text-fg-2"><b className="text-fg-1">{p.rating}</b> {p.pos} · {t.label}{p.rare && p.tier === "gold" ? " · Rare" : ""}</div>
            <div className="truncate text-fg-3">{nationLabel(p)} · {clubLabel(p)}</div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(inXI || onBench) && <Status tone="emerald" icon={Shield}>{inXI ? "In starting XI" : "On the bench"}</Status>}
              {inSbc && <Status tone="gold" icon={Puzzle}>In an SBC squad</Status>}
              {prot && <Status tone="brand" icon={Lock}>Protected</Status>}
              {p.clubOnly && <Status tone="neutral">Club only</Status>}
            </div>
          </div>
        </div>

        {/* 1. squad position */}
        <Group title="Squad">
          {inXI || onBench ? (
            <>
              <Row icon={LogOut} label="Send to club" hint="Take him out of the squad. The card stays in your club." onClick={sendToClub} />
              <Row icon={ArrowLeftRight} label={inXI ? "Swap with a substitute" : "Swap with a starter"} open={panel === "swap"} onClick={() => toggle("swap")} />
              <Fold open={panel === "swap"}>
                <SwapList cards={inXI ? bench.filter(Boolean) : slots.map(x => lineup[x.id]).filter(Boolean)} labelOf={c => (inXI ? `Sub ${bench.findIndex(b => b?.uid === c.uid) + 1}` : slots.find(x => lineup[x.id]?.uid === c.uid)?.id)}
                  empty={inXI ? "No substitutes yet." : "No starters yet."} onPick={c => swap(c.uid)} />
              </Fold>
              <Row icon={UserPlus} label="Change player" hint="Pick any card from your club for this spot." onClick={() => { onClose(); onPick(where); }} />
            </>
          ) : (
            <>
              <Row icon={UserPlus} label="Put in starting XI" hint={freeFit ? `Goes straight to the free ${freeFit.id} slot.` : "Choose the slot he takes."} open={panel === "slots"} onClick={startXI} />
              <Fold open={panel === "slots"}>
                <ul className="grid grid-cols-2 gap-1.5">
                  {[...slots].sort((a, b) => fits(b.pos, p) - fits(a.pos, p)).map(x => {
                    const cur = lineup[x.id];
                    return (
                      <li key={x.id}>
                        <button type="button" onClick={() => putIn(x.id)} className={`flex w-full items-center justify-between gap-2 rounded-[10px] border px-2.5 py-2 text-left text-[12.5px] hover:bg-white/5 ${fits(x.pos, p) ? "border-emerald/40" : "border-line"}`}>
                          <span className="font-bold text-fg-1">{x.id}</span>
                          <span className="truncate text-fg-3">{cur ? `${cur.rating} ${cur.name}` : "Empty"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-1.5 text-[11px] text-fg-3">Green: his position. A player already there goes back to the club.</p>
              </Fold>
            </>
          )}
        </Group>

        {/* 2. squad challenges */}
        <Group title="Squad Challenges">
          <Row icon={Puzzle} tone="gold" label="Send to SBC" hint="Pick a challenge: the card takes the first free slot that fits." open={panel === "sbc"} onClick={() => toggle("sbc")} />
          <Fold open={panel === "sbc"}><SbcList s={s} cards={[p]} onPick={ch => { onSbc(ch.id, [p.uid]); onClose(); }} /></Fold>
        </Group>

        {/* 3. quick sell */}
        <Group title="Quick sell">
          {sellOk ? (
            <div className="rounded-[12px] border border-gold/25 bg-gold/[.05] p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold text-fg-1">Instant quick sell</div>
                  <div className="text-[11.5px] text-fg-3"><span>{t.label}</span> <span>{p.rating}</span> <span>· goes to Quick sell recovery</span></div>
                </div>
                <div className="flex items-center gap-1 font-display text-[1.4rem] font-black text-gold"><CoinIcon className="h-5 w-5" />{fmtShort(value)}</div>
              </div>
              {(inXI || onBench || inSbc) && <p className="mt-2 flex items-start gap-1.5 text-[11.5px] text-gold"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />{inSbc ? "This card is in an SBC squad. Selling it removes it from there too." : "This card is in your squad. Selling it leaves the spot empty."}</p>}
              <Button block size="md" variant={armSell ? "danger" : "gold"} className="mt-2.5" icon={armSell ? <Check className="h-4 w-4" /> : <Coins className="h-4 w-4" />}
                onClick={() => { if (!armSell) { setArmSell(true); return; } onSell([p.uid]); onClose(); }}>
                {armSell ? `Confirm: sell for ${fmt(value)}` : `Quick sell for ${fmt(value)}`}
              </Button>
            </div>
          ) : <p className="rounded-[12px] border border-line p-3 text-[12.5px] text-fg-3">Club only: this card can't be quick sold.</p>}
        </Group>

        {/* 4. evolution rush */}
        <Group title="Arcade">
          <Row icon={Zap} tone="brand" label="Stake in Evolution Rush" disabled={!evoOk}
            hint={evoOk ? `Opens Evolution Rush with this card picked (value ${fmtShort(marketPrice(p))}).` : prot ? "Protected cards can't be staked." : "Only Bronze, Silver and Gold cards can enter Evolution Rush."}
            onClick={() => { onEvolve(p.uid); onClose(); }} />
        </Group>

        {/* 5. compare + bio */}
        <Group title="Player">
          <Row icon={BarChart3} label="Compare stats" open={panel === "compare"} onClick={() => toggle("compare")} />
          <Fold open={panel === "compare"}><Compare p={p} players={s.players} /></Fold>
          <Row icon={Info} label="Player bio" open={panel === "bio"} onClick={() => toggle("bio")} />
          <Fold open={panel === "bio"}><Bio p={p} inXI={inXI || onBench} inSbc={inSbc} onInspect={() => onInspect(p)} /></Fold>
        </Group>
      </div>
    </>
  );
}

function Status({ tone, icon: I, children }) {
  const c = { emerald: "bg-emerald/15 text-emerald", gold: "bg-gold/15 text-gold", brand: "bg-brand/15 text-brand", neutral: "bg-white/10 text-fg-2" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${c}`}>{I && <I className="h-3 w-3" />}{children}</span>;
}
function Group({ title, children }) {
  return <section><div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-[.2em] text-fg-3">{title}</div><div className="space-y-1.5">{children}</div></section>;
}
function Row({ icon: I, label, hint, onClick, open, disabled, tone = "fg" }) {
  const ic = { fg: "bg-white/[.06] text-fg-1", gold: "bg-gold/15 text-gold", brand: "bg-brand/15 text-brand" }[tone];
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-expanded={open}
      className={`flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition-colors ${open ? "border-brand/50 bg-brand/[.06]" : "border-line hover:bg-white/[.04]"} disabled:cursor-not-allowed disabled:opacity-50`}>
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-[9px] ${ic}`}><I className="h-4 w-4" /></span>
      <span className="min-w-0 flex-1"><span className="block text-[13.5px] font-semibold text-fg-1">{label}</span>{hint && <span className="block text-[11.5px] leading-snug text-fg-3">{hint}</span>}</span>
      {open !== undefined && <ChevronRight className={`h-4 w-4 shrink-0 text-fg-3 transition-transform ${open ? "rotate-90" : ""}`} />}
    </button>
  );
}
function Fold({ open, children }) {
  return (
    <AnimatePresence initial={false}>
      {open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22, ease: ease.out }} className="overflow-hidden"><div className="pb-1 pt-0.5">{children}</div></motion.div>}
    </AnimatePresence>
  );
}
function SwapList({ cards, labelOf, empty, onPick }) {
  if (!cards.length) return <p className="px-1 text-[12px] text-fg-3">{empty}</p>;
  return (
    <ul className="grid grid-cols-4 gap-1.5">
      {cards.map(c => (
        <li key={c.uid}><button type="button" onClick={() => onPick(c)} aria-label={`Swap with ${c.first} ${c.name}`} className="pressable block w-full rounded-[8px] text-center">
          <PlayerCard p={c} w={70} glow={false} /><span className="mt-0.5 block text-[10.5px] font-bold text-fg-3">{labelOf(c)}</span>
        </button></li>
      ))}
    </ul>
  );
}

// Active challenges (with attempts left), with how many slots each draft already has.
export function SbcList({ s, cards, onPick }) {
  const now = Date.now(), done = s.sbcDone || {};
  const list = CHALLENGES.filter(ch => leftFor(ch, done, now) > 0);
  if (!list.length) return <p className="px-1 text-[12px] text-fg-3">No challenges open right now.</p>;
  return (
    <ul className="space-y-1.5">
      {list.map(ch => {
        const open = FORMATIONS[ch.formation].slots.filter(x => !(ch.bricks || {})[x.id]), d = (s.sbcDraft || {})[ch.id] || {};
        const filled = open.filter(x => d[x.id]).length, free = open.length - filled;
        const fitN = cards.filter(c => open.some(x => !d[x.id] && fits(x.pos, c))).length;
        return (
          <li key={ch.id}>
            <button type="button" disabled={!free} onClick={() => onPick(ch)}
              className="flex w-full items-center gap-2.5 rounded-[10px] border border-line px-2.5 py-2 text-left hover:bg-white/5 disabled:opacity-50">
              <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: ch.accent }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-fg-1">{ch.name}</span>
                <span className="block text-[11px] text-fg-3">{`${filled}/${open.length} filled`}{free ? (cards.length === 1 ? (fitN ? " · a slot fits his position" : " · no slot of his position free") : ` · ${Math.min(free, cards.length)} of ${cards.length} will fit`) : " · full"}</span>
              </span>
              <ChevronRight className="h-4 w-4 text-fg-3" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Compare({ p, players }) {
  const [src, setSrc] = useState("club"), [q, setQ] = useState(""), [other, setOther] = useState(null);
  const pool = useMemo(() => {
    const base = src === "club" ? players.filter(c => c.uid !== p.uid) : DB.filter(c => c.pid !== p.pid);
    const n = q.trim().toLowerCase();
    return base.filter(c => !n || `${c.first} ${c.name}`.toLowerCase().includes(n)).sort((a, b) => b.rating - a.rating).slice(0, 24);
  }, [src, q, players, p]);
  const a = Object.fromEntries(p.stats || []), b = other ? Object.fromEntries(other.stats || []) : null;
  return (
    <div className="space-y-2.5 rounded-[12px] border border-line bg-bg-0/40 p-3">
      <div className="flex gap-1 rounded-[9px] bg-bg-0/60 p-1">
        {[["club", "My club"], ["db", "Database"]].map(([id, l]) => (
          <button key={id} type="button" onClick={() => { setSrc(id); setOther(null); }} className={`flex-1 rounded-[7px] py-1 text-[12px] font-semibold ${src === id ? "bg-white/10 text-fg-1" : "text-fg-3"}`}>{l}</button>
        ))}
      </div>
      {!other ? (
        <>
          <label className="flex items-center gap-2 rounded-[9px] border border-line px-2.5"><Search className="h-3.5 w-3.5 text-fg-3" />
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search a player" className="h-8 w-full bg-transparent text-[13px] text-fg-1 outline-none placeholder:text-fg-3" /></label>
          <ul className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto">
            {pool.map(c => <li key={c.uid || c.pid}><button type="button" onClick={() => setOther(c)} aria-label={`Compare with ${c.first} ${c.name}`} className="pressable block w-full"><PlayerCard p={c} w={70} glow={false} /></button></li>)}
          </ul>
          {!pool.length && <p className="text-[12px] text-fg-3">No cards found.</p>}
        </>
      ) : (
        <>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center text-[12px]">
            <span className="truncate font-bold text-fg-1">{`${p.rating} ${p.name}`}</span><span className="text-fg-3">vs</span>
            <button type="button" onClick={() => setOther(null)} className="truncate font-bold text-info hover:underline">{`${other.rating} ${other.name}`}</button>
          </div>
          <ul className="space-y-1.5">
            {(p.stats || []).map(([k], i) => {
              const va = a[k] ?? 0, vb = b[(other.stats || [])[i]?.[0]] ?? 0, kb = (other.stats || [])[i]?.[0];
              return (
                <li key={k} className="grid grid-cols-[28px_1fr_42px_1fr_28px] items-center gap-1.5 text-[12px]">
                  <span className={`num text-right font-bold ${va > vb ? "text-emerald" : va < vb ? "text-fg-3" : "text-fg-1"}`}>{va}</span>
                  <span className="flex h-1.5 justify-end overflow-hidden rounded-full bg-white/[.07]"><span className="block h-full rounded-full bg-emerald" style={{ width: `${va}%` }} /></span>
                  <span className="text-center text-[10.5px] font-bold text-fg-3">{k === kb ? k : `${k}/${kb}`}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-white/[.07]"><span className="block h-full rounded-full bg-info" style={{ width: `${vb}%` }} /></span>
                  <span className={`num font-bold ${vb > va ? "text-info" : vb < va ? "text-fg-3" : "text-fg-1"}`}>{vb}</span>
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={() => setOther(null)} className="text-[12px] font-semibold text-fg-3 hover:text-fg-1">← Compare with another card</button>
        </>
      )}
    </div>
  );
}

function Bio({ p, inXI, inSbc, onInspect }) {
  const at = gotAt(p);
  const rows = [
    ["Joined the club", at ? new Date(at).toLocaleDateString(getLang(), { day: "numeric", month: "short", year: "numeric" }) : "—"],
    ["Came from", p.from || "—"],
    ["Quick sell value", `${fmt(sellValue(p))} coins`],
    ["Market value", `${fmt(marketPrice(p))} coins`],
    ["In your squad", inXI ? "Yes" : "No"],
    ["In an SBC squad", inSbc ? "Yes" : "No"],
  ];
  return (
    <div className="space-y-2 rounded-[12px] border border-line bg-bg-0/40 p-3 text-[12.5px]">
      <dl className="space-y-1">{rows.map(([a, b]) => <div key={a} className="flex justify-between gap-3"><dt className="text-fg-3">{a}</dt><dd className="truncate text-right font-semibold text-fg-1">{b}</dd></div>)}</dl>
      <p className="text-[11px] text-fg-3">Club cards don't play matches in Z1-FUT yet, so there are no match or goal stats for them.</p>
      <Button size="sm" variant="outline" block onClick={onInspect}>Card details and traits</Button>
    </div>
  );
}
