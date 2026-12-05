import { useCallback, useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { ease, usePrefersReducedMotion } from "../motion.js";
import { useInViewOnce } from "./hooks.js";

const defaultFormat = n => Math.round(n).toLocaleString("en-US");

// Number that counts up from 0 the first time it scrolls into view (800 ms), and then
// rolls smoothly between values when it changes. Text only: no layout or paint cost
// beyond the digits themselves, which use tabular figures so the width never wobbles.
export function CountUp({ value, format = defaultFormat, duration = 0.8, className = "" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  const started = useRef(false), current = useRef(0), ctrl = useRef(null);
  const reduced = usePrefersReducedMotion();

  const run = useCallback(to => {
    ctrl.current?.stop();
    if (reduced) { current.current = to; setShown(to); return; }
    ctrl.current = animate(current.current, to, {
      duration, ease: ease.out,
      onUpdate: v => { current.current = v; setShown(v); },
    });
  }, [duration, reduced]);

  useInViewOnce(ref, () => { started.current = true; run(value); });
  useEffect(() => { if (started.current) run(value); }, [value, run]);
  useEffect(() => () => ctrl.current?.stop(), []);

  return <span ref={ref} className={`num ${className}`}>{format(shown)}</span>;
}

// Metric tile: label, value and an optional icon, hint or delta.
//
//   <Stat label="Coins exchanged" value={1250000} icon={<GoldCoinIcon />} delta="+12%" />
//
// - value: number (counts up) or string (shown as is)
// - tone: tints the value (fg | brand | gold | emerald | danger)
// - progress: 0..1 draws a thin bar under the value
const TONE = { fg: "text-fg-1", brand: "text-brand", gold: "text-gold", emerald: "text-emerald", danger: "text-danger" };

export default function Stat({ label, value, icon, hint, delta, tone = "fg", progress, format, className = "" }) {
  const up = typeof delta === "string" ? !delta.trim().startsWith("-") && !delta.trim().startsWith("−") : delta >= 0;
  return (
    <div className={`relative rounded-field border border-line bg-bg-2/50 p-4 shadow-hairline ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-label uppercase text-fg-3">{label}</span>
        {icon && <span className="text-fg-3 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className={`font-display text-[1.75rem] font-bold leading-none ${TONE[tone]}`}>
          {typeof value === "number" ? <CountUp value={value} format={format} /> : value}
        </span>
        {delta != null && <span className={`text-small font-semibold ${up ? "text-emerald" : "text-danger"}`}>{delta}</span>}
      </div>
      {progress != null && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[.06]">
          <div className="h-full origin-left rounded-full bg-brand transition-transform duration-page ease-out" style={{ transform: `scaleX(${Math.max(0, Math.min(1, progress))})` }} />
        </div>
      )}
      {hint && <p className="mt-2 text-small text-fg-3">{hint}</p>}
    </div>
  );
}
