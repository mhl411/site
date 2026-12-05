import { useRef, useState } from "react";
import { motion } from "framer-motion";
import PackVisual from "./PackVisual.jsx";
import useTilt from "./useTilt.js";
import Countdown from "./Countdown.jsx";
import BuyButtons from "./BuyButtons.jsx";
import { Badge } from "../ui/index.js";
import { ease, dur, spring, staggerDelay, usePauseOffscreen } from "../motion.js";

// Hex "#22d3ee" -> "34 211 238", for the spotlight and other rgb(var()) colours.
export const hexToRgb = hex => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

// Small label + value tile used under each pack and in the hero.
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
// Desktop: the pack tilts toward the cursor, rises 12 px and its floor light brightens.
// Touch: no hover state at all; the card stays still while the page scrolls under the finger.
// The card fades up once when it scrolls into view (staggered by index) and pauses its
// decorative loops while it is off screen.
export default function PackCard({ pack, coins, points, onBuy, onOdds, onTopUp, index = 0 }) {
  const { rx, ry, gx, gy, handlers } = useTilt();
  const [hover, setHover] = useState(false);
  const ref = useRef(null);
  usePauseOffscreen(ref);
  const t = pack.theme;
  const fine = e => e.pointerType !== "touch";

  return (
    <motion.article
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: dur.enter * 1.6, delay: staggerDelay(index), ease: ease.out }}
      aria-labelledby={`pack-${pack.id}`}
      className="group surface-1 relative isolate flex min-w-0 flex-col overflow-hidden rounded-panel transition-[border-color,box-shadow] duration-hover ease-out hover:border-line-strong hover:shadow-e3"
      style={{ "--pack-a": hexToRgb(t.a) }}
    >
      {/* accent line and the coloured light that falls from the top edge */}
      <span aria-hidden="true" className="absolute inset-x-8 top-0 z-[1] h-px" style={{ background: `linear-gradient(90deg, transparent, ${t.a}, ${t.b}, transparent)` }} />
      <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-64 w-[130%] -translate-x-1/2 opacity-60 transition-opacity duration-enter ease-out group-hover:opacity-100"
        style={{ background: `radial-gradient(50% 70% at 50% 0%, ${t.a}30, transparent)` }} />

      {/* stage */}
      <div className="relative flex h-[360px] items-center justify-center pt-14 [perspective:1100px] sm:h-[360px] sm:pt-0"
        {...handlers}
        onPointerEnter={e => fine(e) && setHover(true)}
        onPointerLeave={e => { handlers.onPointerLeave(e); setHover(false); }}>
        <span aria-hidden="true" className="absolute bottom-6 left-1/2 h-6 w-44 -translate-x-1/2 rounded-[50%] bg-black/70 blur-md" />
        <span aria-hidden="true" className="absolute bottom-4 left-1/2 h-2 w-52 -translate-x-1/2 rounded-[50%] blur-md transition-opacity duration-enter ease-out"
          style={{ background: t.a, opacity: hover ? 0.7 : 0.35 }} />
        <motion.div animate={{ y: hover ? -12 : 0, scale: hover ? 1.04 : 1 }} transition={spring.soft}>
          <PackVisual pack={pack} w={196} rx={rx} ry={ry} gx={gx} gy={gy} hovered={hover} />
        </motion.div>

        <div className="absolute left-4 top-4 flex flex-col items-start gap-1.5">
          <span className="inline-flex h-6 items-center rounded-md px-2 text-label font-semibold uppercase tracking-label ring-1 ring-inset"
            style={{ background: `${t.a}1f`, color: t.a, "--tw-ring-color": `${t.a}55` }}>{pack.tier}</span>
          {pack.limit && <Badge tone="neutral" size="sm">{pack.limit}</Badge>}
        </div>
        {pack.endsInH && (
          <Countdown hours={pack.endsInH}
            className="absolute right-4 top-4 h-6 rounded-md bg-bg-0/60 px-2 text-small font-semibold text-danger ring-1 ring-inset ring-danger/30" />
        )}
      </div>

      {/* info */}
      <div className="relative flex flex-1 flex-col gap-4 border-t border-line p-5 sm:p-6">
        <div>
          <h3 id={`pack-${pack.id}`} className="font-display text-[1.875rem] font-bold uppercase leading-none tracking-[.01em] text-fg-1">{pack.name}</h3>
          <p className="mt-2 text-small leading-relaxed text-fg-2">{pack.blurb}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <PackFact label="Items" value={pack.items} />
          <PackFact label="Rare" value={pack.rare} />
          <PackFact label="Guaranteed" value={pack.guarantee} accent={t.a} wide />
        </div>
        <OddsButton onClick={() => onOdds(pack)} color={t.a} />
        <div className="mt-auto">
          <BuyButtons pack={pack} coins={coins} points={points} onBuy={onBuy} onTopUp={onTopUp} />
        </div>
      </div>
    </motion.article>
  );
}

// "Pack probabilities" row that opens the odds window. Required by the disclosure rules,
// so it is always visible next to the buy buttons, never hidden behind a menu.
export function OddsButton({ onClick, color, className = "" }) {
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog"
      className={`pressable group/odds flex h-11 w-full items-center justify-between rounded-field border border-line bg-bg-2/40 px-3 text-label font-semibold uppercase tracking-label text-fg-2 transition-colors duration-hover ease-out hover:border-line-strong hover:bg-bg-3/60 hover:text-fg-1 ${className}`}>
      <span className="flex items-center gap-2">
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke={color} strokeWidth="1.8" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" /><path d="M10 9v5M10 6.2v.1" strokeLinecap="round" />
        </svg>
        Pack probabilities
      </span>
      <svg viewBox="0 0 16 16" className="h-4 w-4 text-fg-3 transition-transform duration-hover ease-out group-hover/odds:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M6 3.5 10.5 8 6 12.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
