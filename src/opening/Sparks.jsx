import { useMemo } from "react";
import { motion } from "framer-motion";

// One-shot burst of sparks and confetti from the centre, with gravity.
export default function Sparks({ colors, count = 70 }) {
  const parts = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = Math.random() * Math.PI * 2, v = 220 + Math.random() * 520, conf = i % 3 === 0;
    const dx = Math.cos(a) * v, dy = Math.sin(a) * v * .75;
    return { dx, dy, conf, c: colors[i % colors.length], s: conf ? 6 + Math.random() * 6 : 3 + Math.random() * 3, d: 1.4 + Math.random() * 1.2, r: Math.random() * 900 - 450, delay: Math.random() * .12 };
  }), [colors, count]);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2">
      {parts.map((p, i) => (
        <motion.div key={i} className="absolute" style={{ width: p.s, height: p.conf ? p.s * .45 : p.s, marginLeft: -p.s / 2, borderRadius: p.conf ? 1 : 99, background: p.c, boxShadow: p.conf ? "none" : `0 0 10px 2px ${p.c}` }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{ x: [0, p.dx * .8, p.dx], y: [0, p.dy * .8, p.dy + 260], opacity: [1, 1, 0], scale: p.conf ? 1 : [1.4, 1, .3], rotate: p.conf ? p.r : 0 }}
          transition={{ duration: p.d, delay: p.delay, times: [0, .35, 1], ease: [.15, .7, .4, 1] }} />
      ))}
    </div>
  );
}
