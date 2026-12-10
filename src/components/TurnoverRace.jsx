import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bot, Crown, Info, Flag, Gamepad2, Store, Ticket, Disc3, TrendingUp, ChevronUp } from "lucide-react";
import { CUP_PRIZES, seasonOf, standings, xpOf, xpBy, XP_RATES } from "../cup.js";
import { fmtLeft } from "./Timer.jsx";
import { CoinBundleVisual, GoldCoinIcon } from "./CurrencyIcons.jsx";
import { Trophy } from "./FootballArt.jsx";
import VipSavingsBanner from "./VipSavingsBanner.jsx";
import { Button, Card, Badge } from "../ui/index.js";
import { ease, spring } from "../motion.js";
import { fmt, fmtShort } from "../data.js";

// Weekly Turnover Race, its own screen.
//
// - Hero: title, live countdown to the end of the week, the visitor's rank and turnover.
// - Podium: 2nd / 1st / 3rd on metallic steps. Each step carries its prize on a plaque in
//   front of it (coin bundle + perk), the winner gets a floating trophy and a crown.
// - Places 4–10: rows with a bar against the leader and the prize for that place.
// - The visitor's own row stays pinned with the gap to the next place.
// All rivals are labelled CPU: the site is single-player. Prizes are demo coins and perks.
const METAL = [
  { name: "Gold", a: "#fde68a", b: "#f59e0b", c: "#92400e", text: "#fff7d6", glow: "251 191 36" },
  { name: "Silver", a: "#f1f5f9", b: "#94a3b8", c: "#334155", text: "#f8fafc", glow: "203 213 225" },
  { name: "Bronze", a: "#fed7aa", b: "#c2410c", c: "#5a2508", text: "#ffedd5", glow: "251 146 60" },
];
const STEP_H = ["clamp(104px, 13vw, 150px)", "clamp(80px, 10vw, 112px)", "clamp(62px, 7.5vw, 88px)"];
const perkOf = pr => (pr?.vip ? { icon: Crown, label: "VIP 15% off" } : pr?.code ? { icon: Ticket, label: `Code ${pr.code}` } : pr?.spins ? { icon: Disc3, label: `${pr.spins} wheel spins` } : null);

function Avatar({ p, size = 40, ring }) {
  const style = { width: size, height: size };
  if (p.you) {
    return <div style={style} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-cyan-400 font-display text-[.8em] font-black text-bg-0 ring-2 ring-white/80">YOU</div>;
  }
  const ini = p.name.replace(/[^A-Z]/g, "").slice(0, 2) || p.name.slice(0, 2).toUpperCase();
  return (
    <div style={{ ...style, background: `linear-gradient(135deg, ${p.color}, #0b0e14)`, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-bold text-white ring-1 ring-white/20">
      <div className="absolute inset-x-0 bottom-0 h-1/3 opacity-60" style={{ background: `repeating-linear-gradient(90deg, ${p.color} 0 4px, #fff3 4px 8px)` }} />
      <span className="relative" style={{ fontSize: size * 0.36 }}>{ini}</span>
    </div>
  );
}
const CpuTag = () => <span className="inline-flex items-center gap-0.5 rounded bg-white/10 px-1 py-px text-[9px] font-bold uppercase tracking-wider text-fg-3"><Bot className="h-2.5 w-2.5" />CPU</span>;

// Laurel half, mirrored for the other side.
function Laurel({ color, flip }) {
  return (
    <svg viewBox="0 0 40 80" className="h-full w-auto" style={{ transform: flip ? "scaleX(-1)" : undefined }} aria-hidden="true">
      <path d="M30 76C12 66 6 44 14 8" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
      {[0, 1, 2, 3, 4, 5].map(i => { const y = 66 - i * 11, x = 26 - i * 2.4 - (i > 3 ? (i - 3) * 1.5 : 0); return (
        <g key={i}><ellipse cx={x - 7} cy={y - 2} rx="7" ry="3.2" fill={color} transform={`rotate(-35 ${x - 7} ${y - 2})`} /><ellipse cx={x + 4} cy={y - 6} rx="6" ry="2.8" fill={color} opacity=".85" transform={`rotate(-70 ${x + 4} ${y - 6})`} /></g>
      ); })}
    </svg>
  );
}

// One podium place: the player on top, the metallic step and the prize plaque in front.
function Place({ p, place, delay }) {
  const m = METAL[place - 1], pr = CUP_PRIZES[place - 1], perk = perkOf(pr), first = place === 1;
  return (
    <div className="relative flex min-w-0 flex-col items-center justify-end">
      {/* player */}
      <motion.div className="relative z-10 flex min-w-0 flex-col items-center px-1 text-center"
        initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.soft, delay: delay + 0.35 }}>
        {first && (
          <div className="race-float decor-loop pointer-events-none -mb-1 w-[clamp(40px,4.5vw,60px)]">
            <Trophy className="w-full drop-shadow-[0_10px_18px_rgba(0,0,0,.55)]" />
          </div>
        )}
        <div className="relative">
          {first && <Crown className="absolute -top-4 left-1/2 h-5 w-5 -translate-x-1/2 text-gold drop-shadow-[0_2px_4px_rgba(0,0,0,.6)]" />}
          <div className="sm:hidden"><Avatar p={p} size={first ? 48 : 40} ring={m.b} /></div>
          <div className="hidden sm:block"><Avatar p={p} size={first ? 52 : 44} ring={m.b} /></div>
        </div>
        <div className="mt-1.5 flex max-w-full items-center justify-center gap-1">
          <span className="truncate text-[12px] font-semibold text-fg-1 sm:text-small">{p.you ? "You" : p.name}</span>
          {p.cpu && <span className="hidden sm:inline"><CpuTag /></span>}
        </div>
        <div className="num font-display text-[1.05rem] font-bold leading-tight sm:text-[1.2rem]" style={{ color: m.a }}>{fmt(p.score)} XP</div>
      </motion.div>

      {/* step */}
      <motion.div className="relative mt-2 w-full origin-bottom" style={{ height: STEP_H[place - 1] }}
        initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.7, delay, ease: ease.out }}>
        {/* top face */}
        <div className="absolute inset-x-0 -top-2.5 h-3 rounded-t-[10px]" style={{ background: `linear-gradient(180deg, ${m.a}, ${m.b})`, transform: "perspective(200px) rotateX(35deg)", transformOrigin: "bottom" }} />
        {/* front face */}
        <div className="absolute inset-0 overflow-hidden rounded-b-md border-x border-b"
          style={{ borderColor: `${m.c}`, background: `linear-gradient(180deg, ${m.b} 0%, ${m.c} 100%)`, boxShadow: `inset 0 1px 0 ${m.a}, 0 30px 60px -20px rgb(${m.glow} / .45)` }}>
          <div aria-hidden="true" className="absolute inset-0 opacity-30" style={{ background: "repeating-linear-gradient(90deg, rgba(255,255,255,.12) 0 1px, transparent 1px 7px)" }} />
          <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-white/25 to-transparent" />
          <div className="relative flex h-full flex-col items-center pt-2 sm:pt-3">
            <div className="flex h-[38%] max-h-[64px] items-center gap-1">
              <Laurel color={m.a} /><span className="font-display text-[clamp(1.8rem,4vw,2.8rem)] font-black italic leading-none" style={{ color: m.text, textShadow: `0 2px 0 ${m.c}, 0 0 18px rgb(${m.glow} / .6)` }}>{place}</span><Laurel color={m.a} flip />
            </div>
            <div className="mt-1 text-[9px] font-bold uppercase tracking-[.25em] sm:text-[10px]" style={{ color: m.text, opacity: 0.8 }}>{m.name}</div>
          </div>
        </div>
      </motion.div>

      {/* prize plaque in front of the step */}
      <motion.div className="relative z-10 -mt-3 w-[92%] rounded-card border bg-bg-0/90 px-1.5 pb-2 pt-1 text-center shadow-e2 backdrop-blur-sm sm:px-3"
        style={{ borderColor: `rgb(${m.glow} / .45)` }}
        initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.soft, delay: delay + 0.55 }}>
        <div className="race-float decor-loop mx-auto -mt-5 w-fit" style={{ animationDelay: `${place * -1.3}s` }}>
          <CoinBundleVisual level={6 - place} className="h-10 sm:h-12" />
        </div>
        <div className="num flex items-center justify-center gap-1 font-display text-[1.05rem] font-bold leading-none text-gold sm:text-[1.15rem]"><GoldCoinIcon className="h-4 w-4" glow={false} />{fmtShort(pr.coins)}</div>
        {perk && <div className="mt-1 flex items-center justify-center gap-1 text-[10px] font-semibold leading-tight text-fg-2 sm:text-[12px]"><perk.icon className="hidden h-3 w-3 shrink-0 sm:block" style={{ color: m.a }} /><span>{perk.label}</span></div>}
      </motion.div>
    </div>
  );
}

function Row({ p, lead, index }) {
  const pr = CUP_PRIZES[p.rank - 1];
  return (
    <motion.li layout="position" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring.soft, delay: 0.6 + index * 0.04 }}
      className={`relative grid grid-cols-[28px_auto_minmax(0,1fr)_auto] items-center gap-2.5 rounded-card border px-2.5 py-1 ${p.you ? "border-brand/50 bg-brand/[.08]" : "border-line bg-bg-2/40"}`}>
      <span className="num text-center font-display text-[1.1rem] font-bold text-fg-3">{p.rank}</span>
      <Avatar p={p} size={28} />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5"><span className="truncate text-small font-semibold text-fg-1">{p.you ? "You" : p.name}</span>{p.cpu && <CpuTag />}</span>
        <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/[.07]">
          <span className="block h-full origin-left rounded-full bg-[linear-gradient(90deg,rgb(var(--brand)),rgb(var(--gold)))]" style={{ transform: `scaleX(${Math.min(1, p.score / Math.max(1, lead))})` }} />
        </span>
      </span>
      <span className="text-right">
        <span className="num block font-display text-[1rem] font-bold leading-none text-fg-1">{fmt(p.score)}</span>
        {pr && <span className="mt-0.5 inline-flex items-center gap-1 rounded-md bg-gold/10 px-1.5 py-px text-[10px] font-semibold text-gold"><GoldCoinIcon className="h-3 w-3" glow={false} />{fmtShort(pr.coins)}</span>}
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
      <Card as="section" tone={1} pad="none" radius="panel" className="overflow-hidden" aria-labelledby="race-title">
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_90%_at_50%_0%,rgb(var(--gold)/.16),transparent_70%)]" />
        <div className="relative flex flex-wrap items-end justify-between gap-4 p-5 sm:px-7 sm:py-5 xl:flex-nowrap">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="gold" dot pulse>Weekly season · live</Badge>
              {vipActive && <Badge tone="gold" className="!bg-gold/15">2× VIP</Badge>}
            </div>
            <h1 id="race-title" className="mt-2 font-display text-[clamp(2.2rem,4vw,3.2rem)] font-black uppercase italic leading-[.9] text-fg-1">
              Turnover <span className="text-gold-grad pr-1">Race</span>
            </h1>
            <p className="mt-1.5 max-w-sm text-[13px] leading-snug text-fg-2">Every demo coin you move this week, in every section, earns XP. Finish in the top 10 to win a prize.</p>
          </div>
          <div className="grid w-full shrink-0 grid-cols-3 gap-2 sm:w-auto sm:gap-3">
            <div className="rounded-card border border-line bg-bg-0/50 px-3 py-2 sm:px-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-label text-fg-3">Ends in</div>
              <div className="num mt-1 font-display text-[1.25rem] font-bold leading-none text-fg-1 sm:text-[1.35rem]">{fmtLeft(season.end - now)}</div>
            </div>
            <div className="rounded-card border border-brand/40 bg-brand/[.07] px-3 py-2 sm:px-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-label text-fg-3">Your place</div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={me.rank} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}
                  className="num mt-1 font-display text-[1.25rem] font-bold leading-none text-brand sm:text-[1.35rem]">#{me.rank}</motion.div>
              </AnimatePresence>
            </div>
            <div className="rounded-card border border-gold/30 bg-gold/[.06] px-3 py-2 sm:px-3.5">
              <div className="text-[10px] font-semibold uppercase tracking-label text-fg-3">Race XP</div>
              <div className="num mt-1 font-display text-[1.25rem] font-bold leading-none text-gold sm:text-[1.35rem]">{fmt(turnover)}</div>
            </div>
          </div>
        </div>

        {/* podium stage */}
        <div className="relative border-t border-line px-3 pb-5 pt-8 sm:px-8 sm:pt-9">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {[["-24deg", "-14deg", "20%", "rgb(var(--gold)/.18)"], ["-4deg", "4deg", "50%", "rgb(255 255 255/.12)"], ["14deg", "24deg", "80%", "rgb(244 63 94/.14)"]].map(([from, to, left, c], i) => (
              <div key={i} className="race-beam decor-loop absolute -top-10 h-[130%] w-[22%] -translate-x-1/2"
                style={{ left, "--from": from, "--to": to, animationDelay: `${i * -3}s`, background: `linear-gradient(180deg, ${c}, transparent 85%)`, clipPath: "polygon(42% 0, 58% 0, 100% 100%, 0 100%)" }} />
            ))}
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} className="race-twinkle decor-loop absolute h-2 w-2 rotate-45 bg-gold/80"
                style={{ left: `${(i * 37) % 100}%`, top: `${8 + ((i * 53) % 55)}%`, animationDelay: `${(i * 0.37) % 2.6}s`, clipPath: "polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%)" }} />
            ))}
            <div className="absolute inset-x-[8%] bottom-4 h-16 rounded-[50%] bg-[radial-gradient(closest-side,rgb(var(--gold)/.22),transparent)]" />
          </div>
          <div className="relative mx-auto grid max-w-[640px] grid-cols-3 items-end gap-2 sm:gap-5">
            <Place p={table[1]} place={2} delay={0.15} />
            <Place p={table[0]} place={1} delay={0} />
            <Place p={table[2]} place={3} delay={0.3} />
          </div>
        </div>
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
          <div className="mb-2 rounded-card border border-brand/40 bg-brand/[.06] px-3 py-2">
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
            {ahead && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[linear-gradient(90deg,rgb(var(--brand)),rgb(var(--gold)))] transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, me.score / Math.max(1, ahead.score))})` }} /></div>}
          </div>
          <ul className="space-y-1">{rest.map((p, i) => <Row key={p.id} p={p} lead={lead} index={i} />)}</ul>

        </section>

        {/* how it works */}
        <Card tone={1} pad="none" className="p-4">
          <div className="flex items-center gap-2"><TrendingUp className="h-4 w-4 text-gold" /><h2 className="font-display text-[1.2rem] font-bold uppercase leading-none text-fg-1">How to climb</h2><span className="ml-auto text-[11px] text-fg-3">{actions} {actions === 1 ? "action" : "actions"} this week</span></div>
          <p className="mt-1.5 text-[12px] leading-snug text-fg-2">Coin Shop exchanges, packs, the Draft and Arcade rounds all count.</p>
          <button type="button" onClick={() => setHowOpen(v => !v)} aria-expanded={howOpen} className="mt-2 flex w-full items-center justify-between rounded-[10px] border border-line px-3 py-2 text-left text-[12.5px] font-semibold text-fg-1 hover:bg-white/5">
            How are points earned?<ChevronUp className={`h-4 w-4 text-fg-3 transition-transform ${howOpen ? "" : "rotate-180"}`} />
          </button>
          <AnimatePresence initial={false}>
            {howOpen && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <ul className="mt-2 space-y-1.5 text-[12px]">
                  {[["Balance top-up (Coin Shop exchange)", XP_RATES.shop, by.shop], ["Packs and market buys", XP_RATES.packs, by.packs], ["Football Draft entry", XP_RATES.draft, by.draft], ["Arcade rounds", XP_RATES.arcade, by.arcade]].map(([l, r, v]) => (
                    <li key={l} className="flex items-center justify-between gap-2 rounded-[8px] bg-bg-0/50 px-2.5 py-1.5">
                      <span className="text-fg-2">{l}</span>
                      <span className="flex shrink-0 items-center gap-2 whitespace-nowrap"><span className="num text-fg-3">{`${fmt(v)} XP`}</span><span className={`num rounded px-1.5 py-0.5 text-[11px] font-bold ${r > 1 ? "bg-gold/15 text-gold" : "bg-white/10 text-fg-1"}`}>{`x${r.toFixed(1)} XP`}</span></span>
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
