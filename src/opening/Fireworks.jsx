import { useEffect, useRef } from "react";
import { usePerfMode } from "../motion.js";

// Fireworks for a big pull: rockets rise from the bottom and burst into sparks that fall
// with gravity, in waves.
//
// Particles are plain divs created on demand and animated with the Web Animations API
// (transform / opacity only, on the compositor). Each one removes itself when its animation
// ends, so the DOM never grows. React renders only the empty container.
//
// - colors: palette for the bursts
// - level: 1 (good pull: a few rockets) .. 3 (legend: a long, dense show)
// Low-performance mode fires half as many rockets with fewer sparks; reduced motion skips it.
export default function Fireworks({ colors, level = 1, delay = 500 }) {
  const root = useRef(null);
  const low = usePerfMode() === "low";

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const timers = [];
    const rockets = Math.round([0, 6, 10, 16][level] * (low ? 0.5 : 1));
    const sparks = low ? 18 : 30;
    const W = () => el.clientWidth, H = () => el.clientHeight;

    const dot = (size, color, glow) => {
      const d = document.createElement("div");
      d.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;margin:${-size / 2}px 0 0 ${-size / 2}px;border-radius:99px;will-change:transform,opacity;` +
        (glow ? `background:radial-gradient(closest-side,#fff,${color} 45%,transparent)` : `background:${color}`);
      el.appendChild(d);
      return d;
    };

    const burst = (x, y, color) => {
      const r = 110 + Math.random() * 90;
      for (let i = 0; i < sparks; i++) {
        const ang = (i / sparks) * Math.PI * 2 + Math.random() * 0.2, v = r * (0.75 + Math.random() * 0.25);
        const dx = Math.cos(ang) * v, dy = Math.sin(ang) * v;
        const c = Math.random() < 0.2 ? "#ffffff" : color;
        const p = dot(7, c, true);
        const anim = p.animate([
          { transform: `translate3d(${x}px,${y}px,0) scale(1)`, opacity: 1 },
          { transform: `translate3d(${x + dx * 0.85}px,${y + dy * 0.85}px,0) scale(.9)`, opacity: 1, offset: 0.45 },
          { transform: `translate3d(${x + dx}px,${y + dy + 90}px,0) scale(.3)`, opacity: 0 },
        ], { duration: 1300 + Math.random() * 500, easing: "cubic-bezier(.12,.8,.3,1)", fill: "forwards" });
        anim.onfinish = () => p.remove();
      }
      // a soft flash at the burst point
      const f = dot(160, color, true);
      const fa = f.animate([
        { transform: `translate3d(${x}px,${y}px,0) scale(.2)`, opacity: 0.9 },
        { transform: `translate3d(${x}px,${y}px,0) scale(1.4)`, opacity: 0 },
      ], { duration: 600, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" });
      fa.onfinish = () => f.remove();
    };

    const launch = i => {
      const x = W() * (0.12 + Math.random() * 0.76), y = H() * (0.12 + Math.random() * 0.3);
      const color = colors[i % colors.length];
      const rocket = dot(6, color, true);
      const a = rocket.animate([
        { transform: `translate3d(${x + (Math.random() - 0.5) * 60}px,${H() + 10}px,0)`, opacity: 1 },
        { transform: `translate3d(${x}px,${y}px,0)`, opacity: 1 },
      ], { duration: 700 + Math.random() * 300, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" });
      a.onfinish = () => { rocket.remove(); burst(x, y, color); };
    };

    const gap = level >= 3 ? 260 : 380;
    for (let i = 0; i < rockets; i++) timers.push(setTimeout(() => launch(i), delay + i * gap + Math.random() * 120));

    return () => {
      timers.forEach(clearTimeout);
      el.getAnimations({ subtree: true }).forEach(a => a.cancel());
      el.replaceChildren();
    };
  }, [colors, level, low, delay]);

  return <div ref={root} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />;
}
