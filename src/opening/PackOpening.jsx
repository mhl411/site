import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PlayerCard from "../components/PlayerCard.jsx";
import { Button, Badge, useFocusTrap, useScrollLock, useMedia } from "../ui/index.js";
import { usePrefersReducedMotion, ease, spring } from "../motion.js";
import { useMuted } from "../sfx.js";
import { sfx } from "../sfx.js";
import { Stadium, Rail, Fx, Burst, NationScene, PositionScene, ClubScene, RatingScene, WalkScene } from "./Walkout.jsx";
import { RARITY, clubOf, nationOf, nationLabel, clubLabel } from "../players.js";
import { cardKey, isWalkout, sellValue } from "../odds.js";
import BuyButtons from "../components/BuyButtons.jsx";
import { CoinIcon } from "../components/Icons.jsx";
import { fmt } from "../data.js";
import { Shirt, Archive, Volume2, VolumeX } from "lucide-react";
// Pack opening: a night-stadium walkout. Scenes (see DURS for timing): light burst → nation → position →
// club → rolling rating → the player walks out of the tunnel → the shield card. Skip jumps to the card.
const SPRING = { type: "spring", stiffness: 260, damping: 20 };
export const EASE = ease.out;
const ORDER = ["burst", "nation", "pos", "club", "rating", "walk", "card"];
// seconds per scene (burst … walk) by rarity level: 0 common, 1 rare, 2 big pull
const DURS = [[0.9, 1.0, 0.9, 1.0, 1.7, 2.6], [1.1, 1.3, 1.2, 1.3, 2.0, 3.0], [1.3, 1.6, 1.5, 1.6, 2.3, 3.6]];

export default function PackOpening({ pack, players, clubKeys, onFinish, preview = null }) {
  // Cards that get their own walkout: up to two big pulls, else the best card.
  const walkouts = useMemo(() => { const w = players.filter(isWalkout).slice(0, 2); return w.length ? w : [players[0]]; }, [players]);
  const [ri, setRi] = useState(0);
  const base = walkouts[ri], rt = base.icon ? RARITY.icon : RARITY[base.tier];
  const best = useMemo(() => ({ ...base, tierLabel: rt.label, isNeon: !!rt.neon }), [base, rt]);
  const level = isWalkout(base) ? 2 : (base.rare || base.rating >= 80) ? 1 : 0;
  const accent = rt.light, palette = useMemo(() => [rt.light, rt.glow, "#ffffff"], [rt]);
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState(reduced ? "card" : "burst");
  const [canGo, setCanGo] = useState(reduced);
  const [muted, setMuted] = useMuted();
  const timers = useRef([]), fx = useRef(null), fanfared = useRef(false);
  const root = useRef(null), contRef = useRef(null);
  const sm = useMedia("(min-width: 640px)");
  const double = walkouts.length > 1;
  const step = ORDER.indexOf(phase) - 1; // 0 before the nation scene

  useScrollLock(true);
  useFocusTrap(root, true);

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const run = () => {
    clear(); fanfared.current = false;
    let t = 0; const d = DURS[level];
    ORDER.slice(1).forEach((ph, i) => { t += d[i] * 1000; timers.current.push(setTimeout(() => setPhase(ph), t)); });
    timers.current.push(setTimeout(() => setCanGo(true), t + 1600));
  };
  useEffect(() => { if (!reduced) run(); return clear; }, [ri]);

  const skip = useCallback(() => { clear(); setPhase("card"); timers.current.push(setTimeout(() => setCanGo(true), 600)); }, []);
  const next = useCallback(() => {
    if (ri < walkouts.length - 1) { setCanGo(reduced); setPhase(reduced ? "card" : "burst"); setRi(r => r + 1); }
    else { clear(); setPhase("items"); }
  }, [ri, walkouts.length, reduced]);

  useEffect(() => {
    const onKey = e => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (!canGo && phase !== "items") skip();
      else if (phase === "card" && canGo) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, canGo, skip, next]);
  useEffect(() => { if (canGo && phase === "card") contRef.current?.focus({ preventScroll: true }); }, [canGo, phase, ri]);

  // the card scene: fanfare (if the walk was skipped) and celebration
  useEffect(() => {
    if (phase !== "card") return;
    if (!fanfared.current) { fanfared.current = true; sfx.walkFanfare(level); if (!reduced) fx.current?.confetti(level); }
    if (level > 0 && !reduced) { const id = setTimeout(() => fx.current?.firework(), 500); return () => clearTimeout(id); }
  }, [phase, ri]);
  useEffect(() => { if (phase === "walk") fanfared.current = true; }, [phase]);

  const bestLabel = `${best.rating} ${best.pos} ${best.first ? best.first + " " : ""}${best.name}, ${rt.label}${best.rare && !rt.neon ? ", rare" : ""}`;
  const cardW = sm ? 300 : 244;
  const showStage = phase !== "items";

  return (
    <motion.div ref={root} role="dialog" aria-modal="true" aria-label={`${preview ? "Previewing" : "Opening"} ${pack.name}`} tabIndex={-1}
      className="fixed inset-0 z-[100] select-none overflow-hidden bg-[#05070b] outline-none"
      initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { duration: 0.4, ease: ease.out } }} exit={{ opacity: 0, transition: { duration: 0.3 } }}>
      <p className="sr-only" aria-live="polite">{phase === "card" && canGo ? `Best pull: ${bestLabel}.` : `Opening ${pack.name}.`}</p>

      {showStage && <Stadium accent={accent} phase={phase} lit={phase === "walk" || phase === "card"} phone={!sm} />}
      {showStage && <Fx fxRef={fx} colors={palette} phone={!sm} />}
      {showStage && phase !== "burst" && <Rail p={best} step={phase === "card" ? 5 : step} accent={accent} />}

      <AnimatePresence>
        {phase === "burst" && <Burst key={`b${ri}`} accent={accent} level={level} packName={pack.name} />}
        {phase === "nation" && <NationScene key={`n${ri}`} p={best} accent={accent} />}
        {phase === "pos" && <PositionScene key={`p${ri}`} p={best} accent={accent} />}
        {phase === "club" && <ClubScene key={`c${ri}`} p={best} accent={accent} />}
        {phase === "rating" && <RatingScene key={`r${ri}`} p={best} accent={accent} level={level} />}
        {phase === "walk" && <WalkScene key={`w${ri}`} p={best} accent={accent} level={level} dur={DURS[level][5]} phone={!sm} fx={fx} />}

        {phase === "card" && (
          <motion.div key={`k${ri}`} className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4" exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.35 } }}>
            {double && <div className="mb-3 font-display text-[12px] font-bold uppercase tracking-[.4em] text-white/60">Double walkout · {ri + 1} / 2</div>}
            <div className="relative">
              <motion.div aria-hidden="true" className="absolute left-1/2 top-1/2 h-[150vmax] w-[150vmax] -translate-x-1/2 -translate-y-1/2 animate-spin-slower"
                style={{ background: `repeating-conic-gradient(from 0deg, ${accent}30 0 5deg, transparent 5deg 16deg)`, maskImage: "radial-gradient(closest-side, #000 8%, transparent 60%)", WebkitMaskImage: "radial-gradient(closest-side, #000 8%, transparent 60%)" }}
                initial={{ opacity: 0 }} animate={{ opacity: level > 0 ? 1 : 0.5 }} transition={{ duration: 1 }} />
              <motion.div className="relative" initial={{ rotateY: 100, scale: 0.55, y: 60, opacity: 0 }} animate={{ rotateY: 0, scale: 1, y: 0, opacity: 1 }} transition={{ ...spring.soft, stiffness: 120, damping: 15 }} style={{ perspective: 1200 }}>
                <PlayerCard p={best} w={cardW} interactive glow />
              </motion.div>
            </div>
            <motion.div className="relative mt-5 font-display text-[15px] font-extrabold uppercase tracking-[.4em]" style={{ color: accent }}
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.6, ease: ease.out }}>
              {rt.label}{best.rare && !rt.neon ? " · Rare" : ""}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {phase === "card" && (
        <motion.div className="absolute inset-x-0 bottom-[max(1.75rem,var(--safe-bottom))] z-30 flex justify-center"
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: canGo ? 1 : 0, y: canGo ? 0 : 10 }} transition={{ duration: 0.5, ease: ease.out }}>
          <button ref={contRef} type="button" disabled={!canGo} onClick={next}
            className="rounded-field px-8 py-3 font-display text-[15px] font-extrabold uppercase tracking-[.25em] text-black transition-transform duration-150 active:scale-[.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            style={{ background: accent }}>
            {double && ri === 0 ? "Next walkout →" : "To club →"}
          </button>
        </motion.div>
      )}

      {showStage && (
        <div className="absolute right-3 top-[max(0.75rem,var(--safe-top,0px))] z-40 flex items-center gap-3 sm:right-6 sm:top-5">
          <button type="button" onClick={() => setMuted(!muted)} aria-label={muted ? "Turn sound on" : "Turn sound off"} aria-pressed={muted}
            className="flex h-9 w-9 items-center justify-center rounded-field border border-white/15 bg-black/40 text-white/70 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white">
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          {!canGo && <button type="button" onClick={skip} className="font-display text-[12px] font-bold uppercase tracking-[.3em] text-white/50 transition-colors hover:text-white">Skip</button>}
        </div>
      )}

      {phase === "items" && <Summary players={players} pack={pack} clubKeys={clubKeys} onFinish={onFinish} preview={preview} />}
    </motion.div>
  );
}

// Every card from the pack, best first.
//
// Duplicates (already in the club, or twice in this pack) get a three-way choice under the
// card: Club, Storage, Sell. Cards from "Club only" packs can't be sold. Any other card can
// be ticked for quick sell. One button at the bottom applies everything.
// In preview mode the screen offers to buy exactly these players instead.
const CHOICES = [["club", "Club"], ["storage", "Storage"], ["sell", "Sell"]];
const CHOICE_ON = {
  club: "bg-emerald/15 text-emerald ring-emerald/50",
  storage: "bg-[#38bdf8]/15 text-[#7dd3fc] ring-[#38bdf8]/55",
  sell: "bg-gold/15 text-gold ring-gold/55",
};
const CHOICE_TEXT = { club: "text-emerald", storage: "text-[#7dd3fc]", sell: "text-gold" };
function ChoiceIcon({ k }) {
  if (k === "club") return <Shirt className="h-4 w-4" strokeWidth={2.2} aria-hidden />;
  if (k === "storage") return <Archive className="h-4 w-4" strokeWidth={2.2} aria-hidden />;
  return <CoinIcon className="h-4 w-4" />;
}

function Summary({ players, pack, clubKeys, onFinish, preview }) {
  const dup = useMemo(() => {
    const seen = new Set(clubKeys);
    return players.map(p => { const k = cardKey(p), d = seen.has(k); seen.add(k); return d; });
  }, [players, clubKeys]);
  const sellable = !preview;
  const [choice, setChoice] = useState(() => Object.fromEntries(players.map((p, i) => [p.uid, dup[i] ? (sellable ? "sell" : "storage") : "club"])));
  const dupes = dup.filter(Boolean).length;
  const avg = Math.round(players.reduce((a, p) => a + p.rating, 0) / players.length);
  const rare = players.filter(p => p.rare).length;
  const sm = useMedia("(min-width: 640px)"), xl = useMedia("(min-width: 1100px)");
  const w = xl ? 160 : sm ? 146 : 140;
  const sendRef = useRef(null);
  useEffect(() => { const id = setTimeout(() => sendRef.current?.focus({ preventScroll: true }), 300); return () => clearTimeout(id); }, []);

  const sells = players.filter(p => choice[p.uid] === "sell");
  const stores = players.filter(p => choice[p.uid] === "storage");
  const gain = sells.reduce((a, p) => a + sellValue(p), 0);
  const toggleSell = p => setChoice(c => ({ ...c, [p.uid]: c[p.uid] === "sell" ? "club" : "sell" }));
  const allDupesSell = () => setChoice(c => ({ ...c, ...Object.fromEntries(players.filter((p, i) => dup[i]).map(p => [p.uid, "sell"])) }));
  const confirm = () => onFinish({
    keep: players.filter(p => choice[p.uid] === "club"),
    storage: stores, sell: sells,
  });
  const facts = [["Players", players.length], ["Rare", rare], ["Avg rating", avg], ...(dupes ? [["Duplicates", dupes, "text-danger"]] : [])];

  return (
    <motion.div className="absolute inset-0 z-20 overflow-y-auto overscroll-contain" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
      <div className="mx-auto flex min-h-full max-w-content flex-col items-center px-4 pt-10 sm:px-8">
        <motion.div initial={{ y: -16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING} className="text-center">
          <div className="text-label font-semibold uppercase tracking-[.3em] text-fg-3">{preview ? "Preview · " : ""}{pack.name}</div>
          <h2 className="mt-1.5 font-display text-[clamp(2.25rem,6vw,3.25rem)] font-black uppercase leading-none tracking-wide text-fg-1">{preview ? "Pack preview" : "Pack summary"}</h2>
          <dl className="mt-4 flex flex-wrap justify-center gap-2">
            {facts.map(([k, v, cls]) => (
              <div key={k} className="flex items-baseline gap-2 rounded-field border border-line bg-bg-1/70 px-3 py-1.5">
                <dt className="text-label uppercase text-fg-3">{k}</dt>
                <dd className={`num font-display text-[1.25rem] font-bold leading-none ${cls || "text-fg-1"}`}>{v}</dd>
              </div>
            ))}
          </dl>
          {!preview && (
            <p className="mx-auto mt-3 max-w-prose text-small text-fg-3">
              {dupes ? "Choose what happens to each duplicate. " : ""}Tap any card to mark it for quick sell.
            </p>
          )}
          {preview && <p className="mx-auto mt-3 max-w-prose text-small text-fg-2">This is your free preview. Buy now to get exactly these players, or come back for the next free preview in 24 hours.</p>}
        </motion.div>

        <ul className="mt-8 grid w-full max-w-[1100px] justify-center gap-x-3 gap-y-7 [perspective:1200px] sm:gap-x-4" style={{ gridTemplateColumns: `repeat(auto-fill, ${w}px)` }}>
          {players.map((p, i) => {
            const c = choice[p.uid], marked = c === "sell";
            return (
              <motion.li key={p.uid} className="relative"
                initial={{ rotateY: 100, opacity: 0, y: 40 }} animate={{ rotateY: 0, opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 140, damping: 16, delay: 0.2 + Math.min(i, 12) * 0.06 }}>
                {i === 0 && <Badge variant="solid" tone="neutral" size="sm" className="absolute -top-2.5 left-1/2 z-10 -translate-x-1/2 !bg-fg-1 !text-bg-0">Best pull</Badge>}
                {dup[i] && <Badge variant="solid" tone="danger" size="sm" className={`absolute left-1/2 z-10 -translate-x-1/2 ${i === 0 ? "top-3" : "-top-2.5"}`}>Duplicate</Badge>}
                <button type="button" disabled={!sellable || dup[i]} onClick={() => toggleSell(p)} aria-pressed={sellable && !dup[i] ? marked : undefined}
                  aria-label={sellable && !dup[i] ? `${marked ? "Unmark" : "Mark"} ${p.name} for quick sell (${fmt(sellValue(p))} coins)` : `${p.rating} ${p.pos} ${p.name}`}
                  className={`relative block rounded-[14px] transition-[transform,opacity] duration-hover ease-out disabled:cursor-default ${marked ? "opacity-60" : ""}`}>
                  <PlayerCard p={p} w={w} glow={i === 0} />
                  {marked && (
                    <span className="absolute inset-x-3 bottom-3 flex h-8 items-center justify-center gap-1 rounded-field bg-bg-0/85 text-[12px] font-bold uppercase tracking-wider text-gold ring-1 ring-inset ring-gold/40">
                      Sell <CoinIcon className="h-3.5 w-3.5" />+{fmt(sellValue(p))}
                    </span>
                  )}
                </button>
                {dup[i] && !preview && (
                  <div className="mt-2 flex flex-col items-center gap-1">
                    <div role="radiogroup" aria-label={`What to do with duplicate ${p.name}`} className="flex gap-1.5">
                      {CHOICES.filter(([k]) => k !== "sell" || sellable).map(([k, label]) => (
                        <button key={k} type="button" role="radio" aria-checked={c === k} title={label} aria-label={label}
                          onClick={() => setChoice(v => ({ ...v, [p.uid]: k }))}
                          className={`pressable grid h-8 w-8 place-items-center rounded-full ring-1 ring-inset transition-colors duration-hover
                            ${c === k ? CHOICE_ON[k] : "bg-bg-1/70 text-fg-3 ring-line hover:text-fg-1 hover:ring-fg-3/40"}`}>
                          <ChoiceIcon k={k} />
                        </button>
                      ))}
                    </div>
                    <span className={`flex items-center gap-1 text-[11px] font-semibold ${CHOICE_TEXT[c]}`} aria-hidden>
                      {c === "club" ? "Keep in club" : c === "storage" ? "To SBC storage" : "Quick sell"}
                    </span>
                  </div>
                )}
              </motion.li>
            );
          })}
        </ul>

        {/* sticky actions with a fade so the cards scroll under them */}
        <motion.div className="sticky bottom-0 z-10 mt-8 w-full bg-[linear-gradient(to_top,rgb(var(--bg-0)/.97)_55%,transparent)] pb-[max(1.25rem,var(--safe-bottom))] pt-8"
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.4 + Math.min(players.length, 12) * 0.06 }}>
          {preview ? (
            <div className="mx-auto flex max-w-md flex-col gap-2">
              <BuyButtons pack={pack} coins={preview.coins} points={preview.points} onBuy={(_, cur) => preview.onBuy(cur)} onTopUp={preview.onTopUp} big />
              <Button ref={sendRef} variant="ghost" size="md" block onClick={preview.onClose}>Not now</Button>
            </div>
          ) : (
            <div className="mx-auto flex max-w-xl flex-col items-stretch gap-2 sm:flex-row sm:justify-center">
              {sellable && dupes > 0 && (
                <Button variant="outline" size="lg" onClick={allDupesSell} className="!font-sans !text-[0.9375rem] !font-semibold !tracking-normal">Sell all duplicates</Button>
              )}
              <Button ref={sendRef} variant="gold" size="lg" magnetic sheen onClick={confirm} className="uppercase tracking-[.08em]">
                {sells.length ? <>Confirm · sell {sells.length} <span className="ml-1 inline-flex items-center gap-1 rounded-md bg-black/15 px-1.5 font-sans text-small font-bold normal-case tracking-normal"><CoinIcon className="h-4 w-4" />+{fmt(gain)}</span></> : "Send all to club"}
              </Button>
            </div>
          )}
          {!preview && stores.length > 0 && <p className="mt-2 text-center text-[12px] text-fg-3">{stores.length} to SBC storage (use them in Squad Challenges).</p>}
        </motion.div>
      </div>
    </motion.div>
  );
}
