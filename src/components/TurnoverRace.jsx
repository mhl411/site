import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Crown, Info, Flag, Gamepad2, Store, Ticket, Disc3, TrendingUp, ChevronUp } from "lucide-react";
import { CUP_PRIZES, seasonOf, standings, xpOf, xpBy, XP_RATES } from "../cup.js";
import { fmtLeft } from "./Timer.jsx";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import VipSavingsBanner from "./VipSavingsBanner.jsx";
import { Button, Card, Badge } from "../ui/index.js";
import { ease, spring } from "../motion.js";
import { fmt, fmtShort } from "../data.js";

// Weekly Turnover Race, its own screen.
//
// - Hero: title, live countdown to the end of the week, the visitor's rank and turnover.
// - Top three: table rows with rank numeral, XP and prize (right-aligned tabular numbers).
// - Places 4–10: rows with a bar against the leader and the prize for that place.
// - The visitor's own row stays pinned with the gap to the next place.
// All rivals are labelled CPU: the site is single-player. Prizes are demo coins and perks.
const METAL = [{ name: "Gold", c: "rgb(var(--gold))" }, { name: "Silver", c: "rgb(var(--fg-2))" }, { name: "Bronze", c: "#a9713f" }];
const perkOf = pr => (pr?.vip ? { icon: Crown, label: "VIP 15% off" } : pr?.code ? { icon: Ticket, label: `Code ${pr.code}` } : pr?.spins ? { icon: Disc3, label: `${pr.spins} wheel spins` } : null);

function Avatar({ p, size = 40 }) {
  const style = { width: size, height: size };
  if (p.you) return <div style={style} className="grid shrink-0 place-items-center rounded-full bg-brand font-display text-[.8em] font-bold text-bg-0">YOU</div>;
  const ini = p.name.replace(/[^A-Z]/g, "").slice(0, 2) || p.name.slice(0, 2).toUpperCase();
  return (
    <div style={{ ...style, background: p.color }} className="grid shrink-0 place-items-center rounded-full font-display font-bold text-white ring-1 ring-white/15">
      <span style={{ fontSize: size * 0.36 }}>{ini}</span>
    </div>
  );
}
const CpuTag = () => <span className="inline-flex items-center gap-0.5 rounded-field bg-bg-3 px-1 py-px text-[10px] font-bold uppercase tracking-wide text-fg-3"><Bot className="h-2.5 w-2.5" />CPU</span>;

// One of the top three: a table row with rank numeral, name, XP and prize.
function Place({ p, place, delay }) {
  const m = METAL[place - 1], pr = CUP_PRIZES[place - 1], perk = perkOf(pr);
  return (
    <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay }}
      className={`grid grid-cols-[28px_auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-line px-3 py-2.5 ${p.you ? "bg-brand/[.06]" : ""}`}>
      <span className="num text-center font-display text-[1.5rem] font-bold leading-none" style={{ color: m.c }} aria-label={m.name}>{place}</span>
      <Avatar p={p} size={36} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5"><span className="truncate text-small font-semibold text-fg-1">{p.you ? "You" : p.name}</span>{p.cpu && <CpuTag />}</span>
        {perk && <span className="mt-0.5 flex items-center gap-1 text-[11px] text-fg-3"><perk.icon className="h-3 w-3 shrink-0" /><span className="truncate">{perk.label}</span></span>}
      </span>
      <span className="text-right">
        <span className="num block font-display text-[1.25rem] font-bold leading-none text-fg-1">{fmt(p.score)} <span className="text-[11px] text-fg-3">XP</span></span>
        <span className="num mt-1 inline-flex items-center gap-1 text-[12px] font-semibold text-gold"><GoldCoinIcon className="h-3.5 w-3.5" glow={false} />{fmtShort(pr.coins)}</span>
      </span>
    </motion.li>
  );
}

function Row({ p, lead, index }) {
  const pr = CUP_PRIZES[p.rank - 1];
  return (
    <motion.li layout="position" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring.soft, delay: 0.6 + index * 0.04 }}
      className={`relative grid grid-cols-[28px_auto_minmax(0,1fr)_auto] items-center gap-2.5 border-b border-line px-3 py-1.5 ${p.you ? "bg-brand/[.06]" : ""}`}>
      <span className="num text-center font-display text-[1.1rem] font-bold text-fg-3">{p.rank}</span>
      <Avatar p={p} size={28} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5"><span className="truncate text-small font-semibold text-fg-1">{p.you ? "You" : p.name}</span>{p.cpu && <CpuTag />}</span>
        <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/[.07]">
          <span className="block h-full origin-left rounded-full bg-brand" style={{ transform: `scaleX(${Math.min(1, p.score / Math.max(1, lead))})` }} />
        </span>
      </span>
      <span className="text-right">
        <span className="num block font-display text-[1rem] font-bold leading-none text-fg-1">{fmt(p.score)}</span>
        {pr && <span className="mt-0.5 inline-flex items-center gap-1 num text-[11px] font-semibold text-gold"><GoldCoinIcon className="h-3 w-3" glow={false} />{fmtShort(pr.coins)}</span>}
      </span>
    </motion.li>
  );
}

export default function TurnoverRace({ cup, actions = 0, onEndSeason, onArcade, onStore, vipActive, vipSub, onOpenVip }) {
  const turnover = xpOf(cup), by = xpBy(cup);
  const [howOpen, setHowOpen] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);
  // Rivals move every 15 s; the countdown every second.
  const slot = Math.floor(now / 15000);
  const season = useMemo(() => seasonOf(now), [slot]);
  const table = useMemo(() => standings(season, turnover, slot * 15000), [season, turnover, slot]);
  const me = table.find(p => p.you), lead = table[0].score;
  const ahead = me.rank > 1 ? table[me.rank - 2] : null, gapUp = ahead ? ahead.score - me.score + 1 : 0;
  const tenth = table[9], myPrize = CUP_PRIZES[me.rank - 1];
  const rest = table.slice(3, 10);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      {/* hero */}
      <Card as="section" tone={1} pad="none" radius="card" className="hero-pop overflow-hidden" aria-labelledby="race-title">
        <div className="relative flex flex-wrap items-end justify-between gap-4 p-5 sm:px-7 sm:py-5 xl:flex-nowrap">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="gold" dot>Weekly season · live</Badge>
              {vipActive && <Badge tone="gold" className="!bg-gold/15">2× VIP</Badge>}
            </div>
            <h1 id="race-title" className="mt-2 font-display text-[clamp(2.2rem,4vw,3.2rem)] font-black uppercase leading-[.9] text-fg-1">
              Turnover <span className="text-gold pr-1">Race</span>
            </h1>
            <p className="mt-1.5 max-w-sm text-[13px] leading-snug text-fg-2">Every demo coin you move this week, in every section, earns XP. Finish in the top 10 to win a prize.</p>
          </div>
          <div className="grid w-full shrink-0 grid-cols-3 gap-2 sm:w-auto sm:gap-3">
            <div className="rounded-card border border-line bg-bg-0/50 px-3 py-2 sm:px-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[.06em] text-fg-3">Ends in</div>
              <div className="num mt-1 font-display text-[1.25rem] font-bold leading-none text-fg-1 sm:text-[1.35rem]">{fmtLeft(season.end - now)}</div>
            </div>
            <div className="rounded-card border border-line bg-bg-0/50 px-3 py-2 sm:px-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[.06em] text-fg-3">Your place</div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={me.rank} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}
                  className="num mt-1 font-display text-[1.25rem] font-bold leading-none text-brand sm:text-[1.35rem]">#{me.rank}</motion.div>
              </AnimatePresence>
            </div>
            <div className="rounded-card border border-line bg-bg-0/50 px-3 py-2 sm:px-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-[.06em] text-fg-3">Race XP</div>
              <div className="num mt-1 font-display text-[1.25rem] font-bold leading-none text-gold sm:text-[1.35rem]">{fmt(turnover)}</div>
            </div>
          </div>
        </div>

        {/* top three */}
        <ol className="border-t border-line" aria-label="Top three">
          <Place p={table[0]} place={1} delay={0} />
          <Place p={table[1]} place={2} delay={0.05} />
          <Place p={table[2]} place={3} delay={0.1} />
        </ol>
      </Card>

      {!vipActive && (
        <VipSavingsBanner vipSub={vipSub} onOpenVip={onOpenVip}
          headline="Climbing with 1× XP"
          compare={[{ without: "1× XP on every coin of turnover", withVip: "2× XP on every coin of turnover" }]}
          note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins, VIP only." />
      )}

      <div className="space-y-3">
        {/* places 4-10 + pinned own row */}
        <section aria-labelledby="race-table" className="min-w-0">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 id="race-table" className="font-display text-[1.4rem] font-bold uppercase leading-none text-fg-1">Places 4–10</h2>
            <span className="text-[12px] text-fg-3">Prize {fmtShort(CUP_PRIZES[3].coins)} each{tenth && !myPrize ? ` · top 10 from ${fmt(tenth.score)} XP` : ""}</span>
          </div>
          <div className="mb-2 rounded-card border border-line bg-bg-1 px-3 py-2">
            <div className="flex items-center gap-3">
              <Avatar p={me} size={32} />
              <div className="min-w-0 flex-1">
                <div className="text-small font-semibold text-fg-1">You · <span className="num font-display text-[1.15rem] text-brand">#{me.rank}</span> · <span className="num">{fmt(turnover)}</span> XP</div>
                <div className="text-[11.5px] text-fg-3">{`Total: ${fmt(turnover)} XP (Shop: ${fmt(by.shop)} XP • Games and packs: ${fmt(turnover - by.shop)} XP)`}</div>
                <div className="mt-0.5 text-[12px] text-fg-3">
                  {ahead ? <><ChevronUp className="-mt-0.5 inline h-3.5 w-3.5 text-brand" /><b className="text-fg-1">{`${fmt(gapUp)} XP`}</b> more to pass {ahead.name} (#{ahead.rank})</> : "You lead the race!"}
                  {myPrize ? <> · prize {fmtShort(myPrize.coins)}</> : null}
                </div>
              </div>
            </div>
            {ahead && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-brand transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, me.score / Math.max(1, ahead.score))})` }} /></div>}
          </div>
          <ul className="overflow-hidden rounded-card border border-line bg-bg-1 border-b-0">{rest.map((p, i) => <Row key={p.id} p={p} lead={lead} index={i} />)}</ul>

        </section>

        {/* how it works */}
        <Card tone={1} pad="none" className="p-4">
          <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-gold" /><h2 className="font-display text-[1.2rem] font-bold uppercase leading-none text-fg-1">How to climb</h2><span className="ml-auto text-[11px] text-fg-3">{actions} {actions === 1 ? "action" : "actions"} this week</span></div>
          <p className="mt-1.5 text-[12px] leading-snug text-fg-2">Coin Shop exchanges, packs, the Draft and Arcade rounds all count.</p>
          <button type="button" onClick={() => setHowOpen(v => !v)} aria-expanded={howOpen} className="mt-2 flex w-full items-center justify-between rounded-card border border-line px-3 py-2 text-left text-[12.5px] font-semibold text-fg-1 hover:bg-white/5">
            How are points earned?<ChevronUp className={`h-4 w-4 text-fg-3 transition-transform ${howOpen ? "" : "rotate-180"}`} />
          </button>
          <AnimatePresence initial={false}>
            {howOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <ul className="mt-2 space-y-1.5 text-[12px]">
                  {[["Balance top-up (Coin Shop exchange)", XP_RATES.shop, by.shop], ["Packs and market buys", XP_RATES.packs, by.packs], ["Football Draft entry", XP_RATES.draft, by.draft], ["Arcade rounds", XP_RATES.arcade, by.arcade]].map(([l, r, v]) => (
                    <li key={l} className="flex items-center justify-between gap-2 rounded-field bg-bg-2 px-2.5 py-1.5">
                      <span className="text-fg-2">{l}</span>
                      <span className="flex shrink-0 items-center gap-2 whitespace-nowrap"><span className="num text-fg-3">{`${fmt(v)} XP`}</span><span className={`num rounded-field px-1.5 py-0.5 text-[11px] font-bold ${r > 1 ? "bg-gold/15 text-gold" : "bg-white/10 text-fg-1"}`}>{`x${r.toFixed(1)} XP`}</span></span>
                    </li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] text-fg-3">{`1 XP for every 10,000 coins of turnover, times the rate. Example: a 1M Coin Shop order gives 150 XP, a 100K pack 10 XP, a 150K Draft entry 15 XP.`}</p>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <Button variant="primary" size="sm" icon={<Gamepad2 />} onClick={onArcade}>Arcade</Button>
            <Button variant="outline" size="sm" icon={<Store />} onClick={onStore}>Store</Button>
          </div>
          <p className="mt-2.5 flex gap-1.5 text-[10.5px] leading-snug text-fg-3"><Info className="mt-px h-3 w-3 shrink-0" />Single-player: the other names are CPU rivals. Prizes are demo coins and Coin Shop perks, credited when the season ends. No real money.</p>
          {onEndSeason && <button type="button" onClick={onEndSeason} className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-fg-2 underline-offset-2 hover:text-fg-1 hover:underline"><Flag className="h-3 w-3" />End season now (demo)</button>}
        </Card>
      </div>
    </div>
  );
}
