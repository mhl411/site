import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, X, Lock, Search, ShoppingCart, Trash2, Puzzle, Gift, AlertTriangle, Sparkles, Users, Crown, Clock, Flame } from "lucide-react";
import Pitch from "./Pitch.jsx";
import PlayerCard from "./PlayerCard.jsx";
import PackVisual from "./PackVisual.jsx";
import Modal from "./Modal.jsx";
import Timer from "./Timer.jsx";
import { CoinIcon } from "./Icons.jsx";
import { Button, Card, Badge, Segmented, Input } from "../ui/index.js";
import { ease, spring, usePrefersReducedMotion } from "../motion.js";
import { fmt, fmtShort, packById } from "../data.js";
import { CHALLENGES, challengeById, FORMATIONS, BANDS, evaluate, fits, marketOffers, marketPrice, rewardCard } from "../sbc.js";
import { leftFor, refreshAt } from "../store.js";

// Squad Challenges.
//
// List: three challenges (Starter / Advanced / Elite) with reward, requirements and the
// refresh timer once completed.
// Workspace: the pitch on the left, the live requirements tracker on the right. A slot
// opens "My club" (filters by rating and position) with a Market tab that sells a card
// for demo coins when the club has nothing that fits. Submit asks for confirmation, then
// the cards burn into the reward and the walkout starts (in App).
const LEVEL_TONE = { Starter: "gold", Advanced: "info", Elite: "danger" };

export default function SquadChallenges({ players, coins, done = {}, drafts = {}, badges = [], onDraft, onBuyCard, onSubmit, onTopUp }) {
  const [openId, setOpenId] = useState(null);
  const now = Date.now();
  const ch = openId ? challengeById[openId] : null;
  if (ch) {
    return <Workspace key={ch.id} ch={ch} players={players} coins={coins} draft={drafts[ch.id] || {}} available={leftFor(ch, done, now) > 0}
      onBack={() => setOpenId(null)} onDraft={d => onDraft(ch.id, d)} onBuyCard={onBuyCard} onTopUp={onTopUp}
      onSubmit={uids => { onSubmit(ch.id, uids); setOpenId(null); }} />;
  }
  return (
    <div className="space-y-section-sm">
      <Card as="section" tone={1} pad="none" radius="panel" className="overflow-hidden" aria-labelledby="sbc-title">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_100%_at_100%_0%,rgb(var(--brand)/.14),transparent_60%),radial-gradient(50%_80%_at_0%_100%,rgb(244_114_182/.1),transparent_60%)]" />
        <div className="relative flex flex-wrap items-end justify-between gap-5 p-5 sm:p-8">
          <div className="min-w-0 max-w-2xl">
            <Badge tone="brand" icon={<Puzzle />}>Squad Challenges</Badge>
            <h1 id="sbc-title" className="mt-3 font-display text-[clamp(2.5rem,6vw,4rem)] font-black uppercase italic leading-[.9] text-fg-1">
              Build. Submit. <span className="text-brand-grad pr-1">Upgrade.</span>
            </h1>
            <p className="mt-2 text-small text-fg-2">Hand in cards from your club that meet the requirements and get a top reward. Missing a player? Buy one on the demo market for coins.</p>
          </div>
          {badges.includes("nation-idol") && <Badge tone="danger" size="md" icon={<Crown />}>Pride of the Nation badge</Badge>}
        </div>
      </Card>

      <ul className="grid gap-4 md:grid-cols-3">
        {CHALLENGES.map((c, i) => {
          const avail = leftFor(c, done, now) > 0, started = Object.keys(drafts[c.id] || {}).length > 0;
          return (
            <motion.li key={c.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: i * 0.08, ease: ease.out }}>
              <Card tone={1} pad="none" interactive spot={c.accent} className="flex h-full flex-col overflow-hidden">
                <div className="relative grid h-56 place-items-center overflow-hidden border-b border-line" style={{ background: `radial-gradient(70% 80% at 50% 40%, ${c.accent}33, transparent 70%)` }}>
                  <div className="absolute left-4 top-4"><Badge tone={LEVEL_TONE[c.level]} variant="solid" size="sm">{c.level}</Badge></div>
                  <div className="absolute right-4 top-4 text-[12px] text-fg-3">{c.formation === "five" ? "5 players" : "4-3-3 · 11 players"}</div>
                  <RewardArt c={c} />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h2 className="font-display text-[1.6rem] font-bold uppercase leading-none text-fg-1">{c.name}</h2>
                  <p className="mt-1.5 text-small text-fg-2">{c.blurb}</p>
                  <div className="mt-3 flex items-start gap-2 rounded-field border border-gold/25 bg-gold/[.06] px-3 py-2 text-small font-semibold text-gold"><Gift className="mt-0.5 h-4 w-4 shrink-0" />{c.reward.label}</div>
                  <ul className="mt-3 space-y-1.5 text-[13px] text-fg-2">
                    {c.req.map(r => <li key={r.id} className="flex items-start gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rotate-45 bg-fg-3" />{r.label}</li>)}
                  </ul>
                  <div className="mt-auto pt-5">
                    {avail ? (
                      <Button variant="primary" size="md" block sheen onClick={() => setOpenId(c.id)} className="uppercase tracking-[.08em]">{started ? "Continue squad" : "Start challenge"}</Button>
                    ) : (
                      <div className="flex h-11 items-center justify-center gap-2 rounded-field border border-line bg-bg-2/40 text-small text-fg-3">
                        <Check className="h-4 w-4 text-brand" />Completed · back in <Timer to={refreshAt(c, now)} className="font-semibold text-fg-1" />
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-fg-3"><Clock className="h-3 w-3" />Repeatable every {c.refreshH >= 168 ? "week" : c.refreshH >= 48 ? `${c.refreshH / 24} days` : "day"}</div>
                  </div>
                </div>
              </Card>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

function RewardArt({ c, small }) {
  const card = useMemo(() => (c.reward.kind === "card" ? rewardCard(c.reward.card) : null), [c]);
  if (card) return <div className="race-float decor-loop"><PlayerCard p={card} w={small ? 110 : 128} glow /></div>;
  return <div className="race-float decor-loop"><PackVisual pack={packById[c.reward.pack]} w={small ? 92 : 108} particles={false} /></div>;
}

// ------------------------------------------------------------------------- workspace
function Workspace({ ch, players, coins, draft, available, onBack, onDraft, onBuyCard, onSubmit, onTopUp }) {
  const F = FORMATIONS[ch.formation];
  const byUid = useMemo(() => Object.fromEntries(players.map(p => [p.uid, p])), [players]);
  // The draft stores uids; cards sold or used elsewhere drop out.
  const squad = useMemo(() => Object.fromEntries(F.slots.map(s => [s.id, byUid[draft[s.id]] || null])), [draft, byUid, F]);
  const ev = useMemo(() => evaluate(ch, squad), [ch, squad]);
  const [slot, setSlot] = useState(null), [confirm, setConfirm] = useState(false), [burning, setBurning] = useState(null);
  const cardRefs = useRef({});
  const set = (id, p) => onDraft({ ...draft, [id]: p ? p.uid : undefined });
  const used = new Set(Object.values(draft).filter(Boolean));
  const filled = F.slots.filter(s => squad[s.id]).length;

  // Card positions are read before the overlay mounts; the overlay animates copies.
  const submit = () => {
    setConfirm(false);
    setBurning(F.slots.filter(s => squad[s.id]).map(s => ({ id: s.id, p: squad[s.id], r: cardRefs.current[s.id]?.getBoundingClientRect() })).filter(x => x.r && x.r.width));
  };
  const uids = F.slots.map(s => squad[s.id]?.uid).filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" icon={<ArrowLeft />} onClick={onBack}>All challenges</Button>
        <div className="flex items-center gap-2"><Badge tone={LEVEL_TONE[ch.level]} variant="solid" size="sm">{ch.level}</Badge><span className="font-display text-[1.5rem] font-bold uppercase leading-none text-fg-1">{ch.name}</span></div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-label="Pitch" className="min-w-0">
          <Pitch formation={ch.formation} squad={squad} per={ev.per} active={slot} onSlot={setSlot} cardRefs={cardRefs} hideCards={!!burning} />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-small text-fg-3">{filled} / {F.slots.length} slots filled · tap a slot to add a player</span>
            {filled > 0 && <Button variant="ghost" size="sm" icon={<Trash2 />} onClick={() => onDraft({})}>Clear squad</Button>}
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
          <Card tone={1} pad="md">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-display-m uppercase text-fg-1">Requirements</h2>
              <Badge tone={ev.ok ? "brand" : "neutral"} dot={ev.ok}>{ev.req.filter(r => r.ok).length} / {ev.req.length}</Badge>
            </div>
            <Meter label="Team rating" v={ev.ovr} t={ch.req.find(r => r.id === "ovr") ? ev.req.find(r => r.id === "ovr").t : 0} max={99} min={60} />
            {ch.formation !== "five" && <Meter label="Chemistry" v={ev.chem} t={ev.req.find(r => r.id === "chem")?.t || 0} max={ev.chemMax} min={0} suffix={` / ${ev.chemMax}`} />}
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
              <div className="shrink-0 scale-[.55] -m-8"><RewardArt c={ch} small /></div>
              <div className="min-w-0 text-small"><div className="text-[11px] uppercase tracking-label text-fg-3">Reward</div><div className="font-semibold text-gold">{ch.reward.label}</div></div>
            </div>
            <Button variant={ev.ok && available ? "gold" : "outline"} size="lg" block sheen={ev.ok} magnetic={ev.ok} className="mt-4 uppercase tracking-[.08em]"
              disabled={!ev.ok || !available || burning} icon={ev.ok ? <Sparkles /> : <Lock />} onClick={() => setConfirm(true)}>
              {!available ? "Completed for now" : ev.ok ? "Submit squad" : "Meet all requirements"}
            </Button>
          </Card>
          <p className="text-[11px] leading-relaxed text-fg-3">Team rating = average rating plus a bonus for every player above the average. Chemistry: a player on his natural position gets 1, a linked neighbour from the same club or nation adds more, up to 3 each.</p>
        </aside>
      </div>

      <Picker open={!!slot} ch={ch} slotId={slot} squad={squad} players={players} used={used} coins={coins}
        onClose={() => setSlot(null)} onPick={p => { set(slot, p); setSlot(null); }} onRemove={() => { set(slot, null); setSlot(null); }}
        onBuy={(p) => { if (onBuyCard(p)) { set(slot, p); setSlot(null); } }} onTopUp={onTopUp} />

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit squad?" width={460} accent="#f59e0b">
        <div className="px-4 pb-6 pt-4 sm:px-6">
        <div className="flex gap-3 rounded-field border border-gold/40 bg-gold/[.08] p-3 text-small text-fg-1">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
          <p><b>Warning!</b> The {uids.length} cards used in this challenge will be removed from your club for good, in exchange for the reward.</p>
        </div>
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

function Meter({ label, v, t, max, min, suffix = "" }) {
  const ok = v >= t, f = x => Math.max(0, Math.min(1, (x - min) / (max - min)));
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between text-small"><span className="text-fg-2">{label}</span>
        <span className={`num font-display text-[1.4rem] font-bold leading-none ${ok ? "text-brand" : "text-fg-1"}`}>{v}<span className="text-[.75em] text-fg-3">{suffix}</span></span></div>
      <div className="relative mt-2 h-2 overflow-hidden rounded-full bg-white/[.07]">
        <div className={`h-full origin-left rounded-full transition-transform duration-500 ease-out ${ok ? "bg-brand" : "bg-[linear-gradient(90deg,rgb(var(--danger)),rgb(var(--gold)))]"}`} style={{ transform: `scaleX(${f(v)})` }} />
        {t > 0 && <div className="absolute inset-y-0 w-0.5 bg-white" style={{ left: `${f(t) * 100}%` }} title={`Required ${t}`} />}
      </div>
      {t > 0 && <div className="mt-1 text-right text-[11px] text-fg-3">required {t}</div>}
    </div>
  );
}

// ------------------------------------------------------------------------- picker
function Picker({ open, ch, slotId, squad, players, used, coins, onClose, onPick, onRemove, onBuy, onTopUp }) {
  const F = FORMATIONS[ch.formation], slot = F.slots.find(s => s.id === slotId);
  const [tab, setTab] = useState("club"), [fit, setFit] = useState("fit"), [min, setMin] = useState(0), [q, setQ] = useState(""), [band, setBand] = useState("rare"), [seed, setSeed] = useState(0);
  useEffect(() => { if (open) { setTab("club"); setQ(""); } }, [open, slotId]);
  const list = useMemo(() => {
    if (!slot) return [];
    const s = q.trim().toLowerCase();
    return players.filter(p => !used.has(p.uid) && p.rating >= min && (fit === "all" || fits(slot.pos, p)) && (!s || `${p.first} ${p.name}`.toLowerCase().includes(s)))
      .sort((a, b) => b.rating - a.rating).slice(0, 60);
  }, [players, used, min, fit, q, slot]);
  const offers = useMemo(() => (slot ? marketOffers(ch.formation, slotId, squad, band, seed) : []), [slot, slotId, band, seed, open]);
  if (!slot) return <Modal open={false} onClose={onClose} label="Choose a player" />;
  const current = squad[slotId];
  return (
    <Modal open={open} onClose={onClose} title={slot.id === slot.pos ? slot.pos : `${slot.id} · ${slot.pos}`} width={760}>
      {/* clip, not hidden: a scrolled-into-view filter must not shift the whole sheet sideways */}
      <div className="min-w-0 px-4 pb-6 pt-4 [overflow-x:clip] sm:px-6">
      <Segmented block size="md" label="Source" value={tab} onChange={setTab}
        options={[{ value: "club", label: <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" />My club</span> }, { value: "market", label: <span className="inline-flex items-center gap-1.5"><ShoppingCart className="h-4 w-4" />Market</span> }]} />
      {current && <Button variant="ghost" size="sm" className="mt-3" icon={<Trash2 />} onClick={onRemove}>Remove {current.name} from this slot</Button>}
      {tab === "club" ? (
        <>
          <div className="mt-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
            <Input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name" prefix={<Search />} aria-label="Search players" />
            <Segmented size="sm" label="Position" value={fit} onChange={setFit} options={[{ value: "fit", label: `Fits ${slot.pos}` }, { value: "all", label: "All" }]} />
          </div>
          <div className="mt-2"><Segmented size="sm" label="Minimum rating" value={min} onChange={setMin} options={[0, 80, 84, 87, 90].map(v => ({ value: v, label: v ? `${v}+` : "Any" }))} /></div>
          {list.length ? (
            <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {list.map(p => (
                <li key={p.uid}><button type="button" onClick={() => onPick(p)} aria-label={`Pick ${p.first} ${p.name}, ${p.rating} ${p.pos}`} className="pressable w-full rounded-[10px] transition-transform duration-hover hover:-translate-y-1"><PlayerCard p={p} w={96} glow={false} /></button></li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 rounded-card border border-dashed border-line-strong px-4 py-8 text-center text-small text-fg-2">
              No cards in your club match. <button type="button" className="font-semibold text-brand underline-offset-2 hover:underline" onClick={() => setTab("market")}>Buy one on the market</button>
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
