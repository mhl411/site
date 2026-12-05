import { useEffect, useMemo, useRef } from "react";
import { usePerfMode } from "../motion.js";

// One-shot burst of sparks and confetti from the centre, falling with gravity.
//
// Each particle is animated with the Web Animations API (el.animate), which runs on the
// compositor: React renders the particles once and never re-renders during the burst.
// Sparks get their glow from a radial gradient instead of a box-shadow (cheap to scale).
// Low-performance mode halves the count; reduced motion skips the burst entirely.
export default function Sparks({ colors, count = 64 }) {
  const root = useRef(null);
  const low = usePerfMode() === "low";
  const n = low ? Math.round(count / 2) : count;

  const parts = useMemo(() => Array.from({ length: n }, (_, i) => {
    const a = Math.random() * Math.PI * 2, v = 220 + Math.random() * 520, conf = i % 3 === 0;
    return {
      dx: Math.cos(a) * v, dy: Math.sin(a) * v * 0.75, conf,
      c: colors[i % colors.length],
      s: conf ? 6 + Math.random() * 6 : 6 + Math.random() * 6,
      d: 1400 + Math.random() * 1200,
      r: Math.random() * 900 - 450,
      delay: Math.random() * 120,
    };
  }), [colors, n]);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const anims = [...el.children].map((node, i) => {
      const p = parts[i];
      const end = p.conf ? `rotate(${p.r}deg)` : "scale(.3)";
      return node.animate([
        { transform: `translate3d(0,0,0) ${p.conf ? "rotate(0deg)" : "scale(1.4)"}`, opacity: 1 },
        { transform: `translate3d(${p.dx * 0.8}px,${p.dy * 0.8}px,0) ${p.conf ? `rotate(${p.r * 0.4}deg)` : "scale(1)"}`, opacity: 1, offset: 0.35 },
        { transform: `translate3d(${p.dx}px,${p.dy + 260}px,0) ${end}`, opacity: 0 },
      ], { duration: p.d, delay: p.delay, easing: "cubic-bezier(.15,.7,.4,1)", fill: "both" });
    });
    return () => anims.forEach(a => a.cancel());
  }, [parts]);

  return (
    <div ref={root} aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2">
      {parts.map((p, i) => (
        <div key={i} className="absolute opacity-0 will-change-transform"
          style={{
            width: p.s, height: p.conf ? p.s * 0.45 : p.s, marginLeft: -p.s / 2, marginTop: -p.s / 2,
            borderRadius: p.conf ? 1 : 99,
            background: p.conf ? p.c : `radial-gradient(closest-side, #fff, ${p.c} 45%, transparent)`,
          }} />
      ))}
    </div>
  );
}
