import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Star, Timer, ChevronRight } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { weeklyFeatured, weekEndsAt } from "../odds.js";
import { spring } from "../motion.js";

const left = ms => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d}d ${h}h ${m}m` : `${h}h ${m}m ${s % 60}s`; };

// Stars of the Week: the four cards Matchday Stars packs guarantee one of this week,
// with the time left until the line-up changes (Monday 00:00 UTC).
export default function WeeklyStars({ onShowPack, onInspect }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const cards = weeklyFeatured(now);
  return (
    <section aria-labelledby="weekly-title" className="relative mx-auto w-full max-w-4xl rounded-panel border border-brand/25 bg-[linear-gradient(110deg,rgb(var(--bg-1)),rgb(6_40_31/.8)_60%,rgb(var(--bg-1)))] px-4 py-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="min-w-0 md:w-52 md:shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[.2em] text-brand"><Star className="h-3.5 w-3.5" />Featured</div>
          <h2 id="weekly-title" className="mt-0.5 font-display text-[1.35rem] font-black uppercase italic leading-none text-fg-1">Stars of the Week</h2>
          <p className="mt-1 text-[11px] leading-snug text-fg-3">Every Matchday Stars pack guarantees one of these four.</p>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-fg-2"><Timer className="h-3.5 w-3.5 text-gold" />New line-up in <b className="num text-fg-1">{left(weekEndsAt(now) - now)}</b></div>
          <button type="button" onClick={onShowPack} className="pressable mt-1.5 flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline">Show Matchday Stars<ChevronRight className="h-3.5 w-3.5" /></button>
        </div>
        <ul className="no-scrollbar flex flex-1 gap-3 overflow-x-auto overflow-y-hidden px-1 pb-3 pt-5 md:justify-center">
          {cards.map((p, i) => (
            <motion.li key={p.pid} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.pop, delay: i * 0.06 }} className="shrink-0">
              <button type="button" onClick={() => onInspect(p)} aria-label={`Details: ${p.first} ${p.name}, ${p.rating}`} className="pressable rounded-[12px] outline-none transition-transform hover:-translate-y-1 focus-visible:ring-2 focus-visible:ring-brand">
                <PlayerCard p={p} w={78} glow />
              </button>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
