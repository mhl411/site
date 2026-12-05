import { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { usePerfMode } from "../motion.js";

// Walkout tunnel: octagon rings flying at the camera, a moving floor grid, light streaks
// and swinging spotlights.
//
// Everything that loops is a CSS keyframe on transform / opacity (see "opening" in
// index.css), so it runs on the compositor and never waits for React or the main thread.
// The only Framer animation is the one-off fade in / dim. In low-performance mode there are
// fewer rings and streaks and the spotlights stand still.
const OCT = "30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30";
const RING_TIME = 2.6;

function Tunnel({ c1, c2, dim = false }) {
  const low = usePerfMode() === "low";
  const rings = low ? 5 : 9;
  const streaks = useMemo(() => Array.from({ length: low ? 18 : 40 }, (_, i) => ({
    a: Math.random() * 360,
    d: 0.7 + Math.random() * 0.9,
    delay: Math.random() * 1.6,
    w: 40 + Math.random() * 120,
    h: Math.random() < 0.3 ? 3 : 2,
    c: i % 3 ? c1 : i % 2 ? c2 : "#ffffff",
  })), [c1, c2, low]);
  const beams = [
    { l: "8%", c: c1, from: -28, to: 18, d: 3.6, o: 0.6 },
    { l: "92%", c: c2, from: 26, to: -16, d: 4.2, o: 0.6 },
    { l: "30%", c: "#ffffff", from: -10, to: 22, d: 5, o: 0.35 },
    { l: "70%", c: c1, from: 12, to: -24, d: 4.6, o: 0.35 },
  ];

  return (
    <motion.div aria-hidden="true" className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: dim ? 0.45 : 1 }} transition={{ duration: 0.6 }}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(60% 55% at 50% 50%, ${c1}33, #03040b 62%), #03040b` }} />

      {/* floor and ceiling grids: the grid layer slides by one cell and loops (transform only) */}
      <div className="absolute inset-x-[-50%] bottom-[-10%] h-[60%] [perspective:500px]">
        <div className="tunnel-plane absolute inset-0 origin-bottom" style={{ transform: "rotateX(72deg)" }}>
          <div className="tunnel-grid decor-loop" style={{ "--c": c1 }} />
        </div>
      </div>
      <div className="absolute inset-x-[-50%] top-[-10%] h-[60%] opacity-40 [perspective:500px]">
        <div className="tunnel-plane tunnel-plane--top absolute inset-0 origin-top" style={{ transform: "rotateX(-72deg)" }}>
          <div className="tunnel-grid tunnel-grid--reverse decor-loop" style={{ "--c": c2 }} />
        </div>
      </div>

      {/* rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        {Array.from({ length: rings }, (_, i) => (
          <svg key={i} viewBox="-2 -2 104 104" preserveAspectRatio="none" className="tunnel-ring absolute w-[70vmin]"
            style={{ height: "48vmin", animationDuration: `${RING_TIME}s`, animationDelay: `${-i * (RING_TIME / rings)}s` }}>
            <polygon points={OCT} fill="none" stroke={i % 2 ? c2 : c1} strokeWidth="2.4" strokeOpacity=".35" vectorEffect="non-scaling-stroke" />
            <polygon points={OCT} fill="none" stroke={i % 2 ? c2 : c1} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            <polygon points={OCT} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth=".6" vectorEffect="non-scaling-stroke" />
          </svg>
        ))}
      </div>

      {/* light streaks flying outwards */}
      <div className="absolute left-1/2 top-1/2">
        {streaks.map((s, i) => (
          <div key={i} className="absolute left-0 top-0" style={{ transform: `rotate(${s.a}deg)` }}>
            <div className="tunnel-streak rounded-full"
              style={{ width: s.w, height: s.h, background: `linear-gradient(90deg, transparent, ${s.c})`, animationDuration: `${s.d}s`, animationDelay: `${s.delay}s` }} />
          </div>
        ))}
      </div>

      {/* spotlights: blurred once, then only rotated */}
      {beams.map((b, i) => (
        <div key={i} className="tunnel-beam decor-loop absolute top-[-8%] h-[130vh] w-[38vmin] origin-top mix-blend-screen"
          style={{
            left: b.l, marginLeft: "-19vmin", opacity: b.o,
            background: `linear-gradient(to bottom, ${b.c}aa, ${b.c}22 55%, transparent 85%)`,
            clipPath: "polygon(46% 0, 54% 0, 100% 100%, 0 100%)",
            "--from": `${b.from}deg`, "--to": `${b.to}deg`, animationDuration: `${b.d}s`,
          }} />
      ))}

      <div className="absolute inset-0" style={{ background: "radial-gradient(closest-side, transparent 55%, rgba(0,0,0,.75))" }} />
    </motion.div>
  );
}

export default memo(Tunnel);
