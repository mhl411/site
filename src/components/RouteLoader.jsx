import LogoMark from "./LogoMark.jsx";
// Z1 transition screen. Shown only while a tab switch is still rendering (React transition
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
    const t = setTimeout(() => setLive(null), 350);
    return () => clearTimeout(t);
  }, [flash]);
  if (!show && !live) return null;
  const quick = !!live && !show;
  return (
    <div key={quick ? `f${live}` : "loop"} role="status" aria-live="polite" aria-label="Loading"
      className={`${quick ? "route-flash" : "route-loader"} pointer-events-none fixed inset-0 z-[80] grid place-items-center bg-[#050507]/80 backdrop-blur-md`}>
      <div className="relative grid place-items-center">
        {/* orbit rings */}
        <svg viewBox="0 0 200 200" className="route-ring absolute h-[78px] w-[78px]" aria-hidden="true">
          <defs>
            <linearGradient id="rl-ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#19F5A6" /><stop offset=".6" stopColor="#22d3ee" stopOpacity=".6" /><stop offset="1" stopColor="#19F5A6" stopOpacity="0" /></linearGradient>
          </defs>
          <circle cx="100" cy="100" r="86" fill="none" stroke="rgb(255 255 255 / .06)" strokeWidth="2" />
          <circle cx="100" cy="100" r="86" fill="none" stroke="url(#rl-ring)" strokeWidth="5" strokeLinecap="round" strokeDasharray="180 360" />
        </svg>
        <svg viewBox="0 0 200 200" className="route-ring-rev absolute h-[64px] w-[64px]" aria-hidden="true">
          <circle cx="100" cy="100" r="88" fill="none" stroke="#fcd34d" strokeOpacity=".7" strokeWidth="4" strokeLinecap="round" strokeDasharray="60 512" />
        </svg>
        {/* monogram tile */}
        <div className="route-tile relative grid h-11 w-11 place-items-center overflow-hidden rounded-[12px] border border-brand/40 bg-bg-1 shadow-[0_10px_30px_-10px_rgb(var(--brand)/.7)]">
          <LogoMark draw />
          <span className="route-sweep pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        </div>
      </div>
    </div>
  );
}
