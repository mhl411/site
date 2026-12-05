// Z1-FUT transition screen. Shown only while a tab switch is still rendering (React transition
// pending), and it fades in after a short delay, so a fast switch never flashes it.
// Everything moves with CSS transform/opacity/stroke-dashoffset, so it keeps animating even
// while the main thread is busy rendering the next screen.
//
// flash: a key that changes on every section switch. It plays a short (~0.55 s) one-shot
// version of the same screen, then removes itself. If the switch is still rendering when the
// flash ends, the looping version (show) takes over.
import { useEffect, useState } from "react";

export default function RouteLoader({ show, flash }) {
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (!flash || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setLive(flash);
    const t = setTimeout(() => setLive(null), 600);
    return () => clearTimeout(t);
  }, [flash]);
  if (!show && !live) return null;
  const quick = !!live && !show;
  return (
    <div key={quick ? `f${live}` : "loop"} role="status" aria-live="polite" aria-label="Loading"
      className={`${quick ? "route-flash" : "route-loader"} pointer-events-none fixed inset-0 z-[80] grid place-items-center bg-bg-0/95`}>
      <div className="relative grid place-items-center">
        {/* orbit rings */}
        <svg viewBox="0 0 200 200" className="route-ring absolute h-[180px] w-[180px]" aria-hidden="true">
          <defs>
            <linearGradient id="rl-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#19F5A6" /><stop offset=".6" stopColor="#22d3ee" stopOpacity=".6" /><stop offset="1" stopColor="#19F5A6" stopOpacity="0" /></linearGradient>
          </defs>
          <circle cx="100" cy="100" r="86" fill="none" stroke="rgb(255 255 255 / .06)" strokeWidth="2" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="url(#rl-ring)" strokeWidth="3" strokeLinecap="round" strokeDasharray="180 360" />
        </svg>
        <svg viewBox="0 0 200 200" className="route-ring-rev absolute h-[150px] w-[150px]" aria-hidden="true">
          <circle cx="100" cy="100" r="88" fill="none" stroke="#fcd34d" strokeOpacity=".55" strokeWidth="2" strokeLinecap="round" strokeDasharray="40 512" />
        </svg>
        {/* monogram tile */}
        <div className="route-tile relative grid h-[92px] w-[92px] place-items-center overflow-hidden rounded-[22px] border border-brand/40 bg-bg-1 shadow-[0_20px_60px_-20px_rgb(var(--brand)/.7)]">
          <svg viewBox="0 0 64 64" className="h-14 w-14" aria-hidden="true">
            <defs><linearGradient id="rl-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#86FFD3" /><stop offset=".55" stopColor="#19F5A6" /><stop offset="1" stopColor="#08B276" /></linearGradient></defs>
            <path className="route-draw" pathLength="100" d="M19 22h15l-15 20h15" fill="none" stroke="url(#rl-g)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <path className="route-draw route-draw-2" pathLength="100" d="M40 22l4-3v23" fill="none" stroke="#F1F5F9" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="route-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </div>
      </div>
      <div className="route-word absolute left-1/2 top-[calc(50%+112px)] -translate-x-1/2 text-center">
        <div className="font-display text-[26px] font-bold tracking-[.14em] text-fg-1">Z1-<span className="text-brand">FUT</span></div>
        <div className="mt-1 text-[10px] font-semibold uppercase tracking-[.3em] text-fg-3">Loading</div>
      </div>
    </div>
  );
}
