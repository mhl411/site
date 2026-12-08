import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Dices, Target, Flame, ShieldCheck, Rocket, Gift, Zap, Sparkles, CalendarDays, Crown, Shuffle } from "lucide-react";
import PackVisual from "./PackVisual.jsx";
import useTilt from "./useTilt.js";
import PackActions, { PackBadges, PackContents, PackTimer } from "./PackActions.jsx";
import { ease, dur, spring, staggerDelay, usePauseOffscreen } from "../motion.js";
import { useMedia } from "../ui/hooks.js";

// Each pack's own hook ribbon (data.js pack.hook/hookIcon) — a different one-line reason to
// buy per pack, so the store doesn't read as 12 copies of the same "guarantee X+" plaque.
const HOOK_ICONS = { dices: Dices, target: Target, flame: Flame, shield: ShieldCheck, rocket: Rocket, gift: Gift, zap: Zap, sparkles: Sparkles, calendar: CalendarDays, crown: Crown, shuffle: Shuffle };
export function PackHook({ pack, compact = false, className = "" }) {
  if (!pack.hook) return null;
  const Icon = HOOK_ICONS[pack.hookIcon] || Sparkles;
  return (
    <div className={`flex items-center gap-1.5 rounded-field border px-2 font-semibold leading-tight ${compact ? "h-6 text-[10px]" : "h-8 text-[12px] sm:text-small"} ${className}`}
      style={{ borderColor: `${pack.theme.a}40`, background: `${pack.theme.a}14`, color: pack.theme.a }}>
      <Icon className={compact ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"} aria-hidden="true" />
      <span className="truncate">{pack.hook}</span>
    </div>
  );
}

// Hex "#22d3ee" -> "34 211 238", for the spotlight and other rgb(var()) colours.
export const hexToRgb = hex => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

// Small label + value tile used in the hero.
export function PackFact({ label, value, accent, wide = false, className = "" }) {
  return (
    <div className={`min-w-0 rounded-field border border-line bg-bg-2/50 px-3 py-2 ${wide ? "col-span-full" : ""} ${className}`}>
      <div className="text-[10px] font-semibold uppercase tracking-label text-fg-3">{label}</div>
      <div className="num truncate font-display text-[1.125rem] font-bold leading-tight text-fg-1" style={accent ? { color: accent } : undefined}>{value}</div>
    </div>
  );
}

// One pack in the store grid.
//
// Reads in two seconds: badges (tier, recommended, club only) and a timer on the stage;
// name, contents line (players · rare · guarantee), then availability (limit left, refresh
// timer, simulated lightning stock, free preview) right above the buy buttons.
// Desktop: the pack tilts toward the cursor and rises. Touch: no hover state.
export default function PackCard({ pack, coins, points, buys, previews, now, onBuy, onOdds, onTopUp, onPreview, index = 0 }) {
  const { rx, ry, gx, gy, handlers } = useTilt();
  const [hover, setHover] = useState(false);
  const sm = useMedia("(min-width: 640px)");
  const ref = useRef(null);
  usePauseOffscreen(ref);
  const t = pack.theme;
  const fine = e => e.pointerType !== "touch";

  return (
    <motion.article data-pack={pack.id}
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: dur.enter * 1.6, delay: staggerDelay(index), ease: ease.out }}
      aria-labelledby={`pack-${pack.id}`}
      className="group surface-1 relative isolate flex min-w-0 flex-col overflow-hidden rounded-panel transition-[border-color,box-shadow] duration-hover ease-out hover:border-line-strong hover:shadow-e3"
    >
      <span aria-hidden="true" className="absolute inset-x-8 top-0 z-[1] h-px" style={{ background: `linear-gradient(90deg, transparent, ${t.a}, ${t.b}, transparent)` }} />
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-64 w-[130%] -translate-x-1/2 opacity-60 transition-opacity duration-enter ease-out group-hover:opacity-100"
        style={{ background: `radial-gradient(50% 70% at 50% 0%, ${t.a}30, transparent)` }} />

      {/* stage */}
      <div className="relative flex h-[128px] items-center justify-center pt-4 [perspective:1100px] sm:h-[250px] sm:pt-10"
        {...handlers}
        onPointerEnter={e => fine(e) && setHover(true)}
        onPointerLeave={e => { handlers.onPointerLeave(e); setHover(false); }}>
        <span aria-hidden="true" className="absolute bottom-5 left-1/2 h-5 w-32 -translate-x-1/2 rounded-[50%] bg-black/70 blur-md" />
        <span aria-hidden="true" className="absolute bottom-3 left-1/2 h-2 w-36 -translate-x-1/2 rounded-[50%] blur-md transition-opacity duration-enter ease-out"
          style={{ background: t.a, opacity: hover ? 0.7 : 0.35 }} />
        <motion.div animate={{ y: hover ? -8 : 0, scale: hover ? 1.04 : 1 }} transition={spring.soft}>
          <PackVisual pack={pack} w={sm ? 128 : 68} rx={rx} ry={ry} gx={gx} gy={gy} hovered={hover} />
        </motion.div>
        <div className="absolute left-2 top-2 sm:left-4 sm:top-4"><PackBadges pack={pack} compact={!sm} /></div>
        <div className="absolute right-2 top-2 sm:right-4 sm:top-4"><PackTimer pack={pack} buys={buys} now={now} compact={!sm} /></div>
      </div>

      {/* info */}
      <div className="relative flex flex-1 flex-col gap-1.5 border-t border-line p-2.5 sm:gap-3.5 sm:p-5">
        <div>
          <h3 id={`pack-${pack.id}`} className="truncate font-display text-[0.9375rem] font-bold uppercase leading-none tracking-[.01em] text-fg-1 sm:text-[1.75rem]">{pack.name}</h3>
          <PackHook pack={pack} compact={!sm} className="mt-1.5 sm:mt-2.5" />
          <PackContents pack={pack} className="mt-1.5 sm:mt-2" compact={!sm} />
          <p className="mt-1.5 hidden text-small leading-relaxed text-fg-3 sm:mt-2 sm:block">{pack.blurb}</p>
        </div>
        <OddsButton onClick={() => onOdds(pack)} color={t.a} className="h-7 sm:h-10" compact={!sm} />
        <div className="mt-auto">
          <PackActions pack={pack} coins={coins} points={points} buys={buys} previews={previews} now={now} onBuy={onBuy} onTopUp={onTopUp} onPreview={onPreview} compact={!sm} />
        </div>
      </div>
    </motion.article>
  );
}

// "Pack probabilities" row that opens the odds window. Always visible next to the buy
// buttons, never hidden behind a menu.
export function OddsButton({ onClick, color, className = "h-10", compact = false }) {
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog" aria-label="Pack probabilities"
      className={`pressable group/odds flex w-full items-center justify-between rounded-field border border-line bg-bg-2/40 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-fg-2 transition-colors duration-hover ease-out hover:border-line-strong hover:bg-bg-3/60 hover:text-fg-1 sm:px-3 sm:text-label sm:tracking-label ${className}`}>
      <span className="flex items-center gap-1.5 sm:gap-2">
        <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" fill="none" stroke={color} strokeWidth="1.8" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" /><path d="M10 9v5M10 6.2v.1" strokeLinecap="round" />
        </svg>
        {compact ? "Odds" : "Pack probabilities"}
      </span>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 text-fg-3 transition-transform duration-hover ease-out group-hover/odds:translate-x-0.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
