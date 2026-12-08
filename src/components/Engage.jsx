import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, X, Timer, Sparkles, Trophy, Gamepad2, Coins } from "lucide-react";
import { ease } from "../motion.js";
import { EVENT_PCT, eventLive, emitActivity, feedOff, setFeedOff } from "../engage.js";
import { live as liveCfg } from "../live.js";

export { emitActivity };
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };

// Ticks once a second while `on`.
export function useClock(on) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!on) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [on]);
  return now;
}

// Live status pills: both are true for this site (it runs in the browser, credit is instant).
function StatusPills() {
  return (
    <span className="hidden items-center gap-2 lg:flex">
      <span className="flex items-center gap-1.5 rounded-full border border-emerald/30 bg-emerald/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald">
        <span className="relative flex h-2 w-2"><span className="decor-loop absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" /></span>
        Credit: instant
      </span>
    </span>
  );
}

// Top strip of the sticky header: the event bonus with its real countdown, plus live status.
// Owns its own 1Hz countdown tick (useClock) so the second-by-second re-render stays local to
// this small component instead of propagating up through the whole App tree.
export function EventBar({ event, onActivate, happy = false }) {
  const now = useClock(!happy && eventLive(event, Date.now()));
  const live = !happy && eventLive(event, now);
  return (
    <div className="relative border-b border-line bg-[linear-gradient(90deg,rgb(var(--gold)/.14),rgb(var(--bg-1)/.95)_35%,rgb(var(--bg-1)/.95)_65%,rgb(var(--emerald)/.12))]">
      <div className="mx-auto flex h-7 max-w-content items-center justify-between gap-3 px-3 py-1 sm:h-auto sm:min-h-9 sm:px-8">
        <StatusPills />
        <AnimatePresence initial={false}>
          {live ? (
            <motion.div key="ev" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: ease.out }}
              className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-[10px] sm:gap-3 sm:text-[12px]">
              <Sparkles className="hidden h-3.5 w-3.5 shrink-0 text-gold sm:block" aria-hidden="true" />
              <span className="min-w-0 truncate text-fg-2">
                <span className="hidden md:inline">Game event: </span><b className="font-bold uppercase text-gold">+{EVENT_PCT}% bonus coins</b><span className="hidden sm:inline"> on your next Coin Shop order</span>
              </span>
              <span className="num flex shrink-0 items-center gap-1 rounded-[6px] bg-bg-0/60 px-1.5 py-0.5 font-bold text-fg-1" aria-label={`Ends in ${mmss(event.endsAt - now)}`}>
                <Timer className="h-3 w-3 text-gold" aria-hidden="true" />{mmss(event.endsAt - now)}
              </span>
              {event.activated ? (
                <span className="shrink-0 rounded-[6px] bg-emerald/15 px-2 py-0.5 font-bold uppercase tracking-wider text-emerald">Active</span>
              ) : (
                <button type="button" onClick={onActivate}
                  className="pressable shrink-0 rounded-[6px] bg-gold-fill px-2.5 py-0.5 font-bold uppercase tracking-wider text-[#3b2300]">Activate</button>
              )}
            </motion.div>
          ) : happy ? (
            <motion.div key="happy" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.3, ease: ease.out }}
              className="flex min-w-0 flex-1 items-center justify-center gap-1.5 text-[10px] sm:text-[12px]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
              <span className="min-w-0 truncate text-fg-2"><b className="font-bold uppercase text-gold">Happy hour</b> · +{EVENT_PCT}% bonus coins on every Coin Shop order</span>
              <span className="shrink-0 rounded-[6px] bg-emerald/15 px-2 py-0.5 font-bold uppercase tracking-wider text-emerald">Live</span>
            </motion.div>
          ) : <span className="flex-1" />}
        </AnimatePresence>
        <span className="hidden w-[214px] lg:block" aria-hidden="true" />
      </div>
    </div>
  );
}

// Hint toward the next real reward threshold in the Coin Shop.
export function MilestoneHint({ k, onAdd, fmtK }) {
  // Thresholds: +50K at 500K, the wheel at live().wheelMin (Admin panel), +5% volume at 1M.
  const W = liveCfg().wheelMin || 1000, top = Math.max(W, 1000);
  const tier = k < 500 ? 0 : k < top ? 1 : 2;
  const nextAt = tier === 0 ? 500 : [W, 1000].filter(x => x > k).sort((a, b) => a - b)[0] || top;
  const need = nextAt - k;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div key={tier} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease: ease.out }}
        className={`mt-4 flex flex-wrap items-center gap-2 rounded-card border p-3 text-small ${tier === 2 ? "border-gold/60 bg-[linear-gradient(135deg,rgb(var(--gold)/.22),rgb(var(--gold)/.06))] shadow-glow-gold" : "border-emerald/30 bg-emerald/[.06]"}`}>
        {tier === 2 ? (
          <span className="flex items-center gap-2 font-display text-[1rem] font-black uppercase tracking-wide text-gold">
            <Trophy className="h-4 w-4 shrink-0" />Max bonus unlocked <span className="font-sans text-[12px] font-semibold normal-case tracking-normal text-[rgb(254_243_199)]">(+50K bonus · Bonus Wheel · +5% volume)</span>
          </span>
        ) : (
          <>
            <span className="min-w-0 flex-1 text-fg-2">
              {tier === 0
                ? <>Add <b className="text-emerald">{fmtK(need)}</b> more to unlock a <b className="text-emerald">+50K</b> bonus</>
                : <>Only <b className="text-gold">{fmtK(need)}</b> left to {nextAt === W && W === 1000 ? <>a free <b className="text-gold">Bonus Wheel</b> spin and +5% volume bonus</> : nextAt === W ? <>a free <b className="text-gold">Bonus Wheel</b> spin</> : <>the <b className="text-gold">+5% volume bonus</b></>}</>}
            </span>
            <button type="button" onClick={() => onAdd(need)}
              className={`pressable shrink-0 rounded-[8px] px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider ${tier === 0 ? "bg-emerald text-[#022c22]" : "bg-gold-fill text-[#3b2300]"}`}>+{fmtK(need)}</button>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

const ICONS = { pack: Trophy, arcade: Gamepad2, order: Coins, event: Zap };

// Bottom-left feed of the visitor's OWN results (pulls, arcade wins, credited orders).
// One card at a time, 5 s each, at least 8 s apart. The cross turns the feed off.
export function ActivityFeed() {
  const [off, setOff] = useState(feedOff), [cur, setCur] = useState(null);
  const queue = useRef([]), last = useRef(0), timer = useRef(null);
  useEffect(() => {
    if (off) return;
    const pump = () => {
      clearTimeout(timer.current);
      if (!queue.current.length) return;
      const wait = Math.max(0, last.current + 8000 - Date.now());
      timer.current = setTimeout(() => {
        const next = queue.current.shift(); last.current = Date.now(); setCur(next);
        setTimeout(() => setCur(c => (c === next ? null : c)), 5000);
        pump();
      }, wait);
    };
    const on = e => { queue.current = [...queue.current, e.detail].slice(-5); pump(); };
    window.addEventListener("z1:activity", on);
    return () => { window.removeEventListener("z1:activity", on); clearTimeout(timer.current); };
  }, [off]);
  if (off) return null;
  const Icon = cur ? ICONS[cur.kind] || Sparkles : null;
  return (
    <div className="pointer-events-none fixed left-4 z-[65] sm:left-6" style={{ bottom: "calc(var(--bottom-nav) + var(--page-bar, 0px) + 16px)" }} aria-live="polite">
      <AnimatePresence>
        {cur && (
          <motion.div key={cur.id} initial={{ opacity: 0, x: -24, scale: 0.96 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.35, ease: ease.out }}
            className="glass pointer-events-auto flex w-[min(320px,calc(100vw-2rem))] items-start gap-3 rounded-card p-3 pr-2 shadow-[0_18px_40px_-20px_rgb(0_0_0/.9)]">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-gold/15 text-gold"><Icon className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1 leading-snug">
              <span className="block text-[10px] font-bold uppercase tracking-[.16em] text-fg-3">Your activity</span>
              <span className="block text-small text-fg-1">{cur.text}</span>
            </span>
            <button type="button" aria-label="Turn off activity notifications" onClick={() => { setFeedOff(true); setOff(true); }}
              className="pressable grid h-7 w-7 shrink-0 place-items-center rounded-[8px] text-fg-3 hover:bg-white/[.06] hover:text-fg-1"><X className="h-3.5 w-3.5" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
