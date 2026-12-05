import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Star, Timer, ChevronRight } from "lucide-react";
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
    <section aria-labelledby="weekly-title" className="mx-auto w-full max-w-4xl rounded-card border border-brand/20 bg-[linear-gradient(100deg,rgb(var(--bg-1)/.9),rgb(6_40_31/.55)_60%,rgb(var(--bg-1)/.9))] px-3 py-2.5 sm:px-4">
      <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:gap-4">
        <div className="flex min-w-0 items-center justify-between gap-3 md:block md:shrink-0">
          <h2 id="weekly-title" className="flex items-center gap-1.5 font-display text-[1.05rem] font-bold uppercase italic leading-none tracking-wide text-fg-1"><Star className="h-3.5 w-3.5 text-brand" />Stars of the Week</h2>
          <div className="flex items-center gap-1 text-[11px] text-fg-3 md:mt-1"><Timer className="h-3 w-3 text-gold" /><span className="num">{left(weekEndsAt(now) - now)}</span></div>
        </div>
        <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto md:justify-center">
          {cards.map((p, i) => (
            <motion.li key={p.pid} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring.pop, delay: i * 0.05 }} className="shrink-0">
              <button type="button" onClick={() => onInspect(p)} aria-label={`Details: ${p.first} ${p.name}, ${p.rating}`}
                className="pressable flex h-8 items-center gap-1.5 rounded-full border border-line bg-bg-0/60 pl-1 pr-3 text-[12px] outline-none transition-colors hover:border-brand/50 focus-visible:ring-2 focus-visible:ring-brand">
                <span className="num grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1 font-display text-[13px] font-bold text-[#3b2300]">{p.rating}</span>
                <span className="text-[10px] font-semibold text-fg-3">{p.pos}</span>
                <span className="max-w-[9rem] truncate font-semibold text-fg-1">{p.name}</span>
              </button>
            </motion.li>
          ))}
        </ul>
        <button type="button" onClick={onShowPack} className="pressable hidden shrink-0 items-center gap-0.5 text-[12px] font-semibold text-brand hover:underline md:flex">Matchday Stars<ChevronRight className="h-3.5 w-3.5" /></button>
      </div>
    </section>
  );
}
