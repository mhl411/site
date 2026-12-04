import { useMemo } from "react";
import { motion } from "framer-motion";

// Futuristic tunnel: octagon rings flying at the camera, a moving floor grid,
// light streaks and swinging spotlights. `boost` speeds it up for a beat.
const OCT = "30,0 70,0 100,30 100,70 70,100 30,100 0,70 0,30";

export default function Tunnel({ c1, c2, dim = false }) {
  const streaks = useMemo(() => Array.from({ length: 46 }, (_, i) => ({
    a: Math.random() * 360, d: .7 + Math.random() * .9, delay: Math.random() * 1.6, w: 40 + Math.random() * 120, c: i % 3 ? c1 : i % 2 ? c2 : "#ffffff", h: Math.random() < .3 ? 3 : 2,
  })), [c1, c2]);
  return (
    <motion.div className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: dim ? .45 : 1 }} transition={{ duration: .6 }}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(60% 55% at 50% 50%, ${c1}33, #03040b 62%), #03040b` }} />
      {/* floor grid moving towards the viewer */}
      <div className="absolute inset-x-[-50%] bottom-[-10%] h-[60%] [perspective:500px]">
        <div className="tunnel-floor absolute inset-0 origin-bottom" style={{ "--c": c1, transform: "rotateX(72deg)" }} />
      </div>
      <div className="absolute inset-x-[-50%] top-[-10%] h-[60%] [perspective:500px] opacity-40">
        <div className="tunnel-floor absolute inset-0 origin-top" style={{ "--c": c2, transform: "rotateX(-72deg)" }} />
      </div>
      {/* rings */}
      <div className="absolute inset-0 flex items-center justify-center">
        {Array.from({ length: 9 }, (_, i) => (
          <motion.svg key={i} viewBox="-2 -2 104 104" className="absolute w-[70vmin]" preserveAspectRatio="none" style={{ height: "48vmin", filter: `drop-shadow(0 0 6px ${i % 2 ? c2 : c1})` }}
            initial={{ scale: .04, opacity: 0 }} animate={{ scale: [.04, 3.4], opacity: [0, .9, .9, 0] }}
            transition={{ duration: 2.6, ease: [.55, 0, 1, .45], repeat: Infinity, delay: i * (2.6 / 9), times: [0, .25, .8, 1] }}>
            <polygon points={OCT} fill="none" stroke={i % 2 ? c2 : c1} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
            <polygon points={OCT} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth=".6" vectorEffect="non-scaling-stroke" />
          </motion.svg>
        ))}
      </div>
      {/* streaks */}
      <div className="absolute left-1/2 top-1/2">
        {streaks.map((s, i) => (
          <div key={i} className="absolute left-0 top-0" style={{ transform: `rotate(${s.a}deg)` }}>
            <motion.div className="rounded-full" style={{ width: s.w, height: s.h, background: `linear-gradient(90deg, transparent, ${s.c})`, boxShadow: `0 0 8px ${s.c}` }}
              initial={{ x: 30, opacity: 0, scaleX: .2 }} animate={{ x: [30, 1100], opacity: [0, 1, 0], scaleX: [.2, 1.6] }}
              transition={{ duration: s.d, delay: s.delay, repeat: Infinity, ease: "easeIn", repeatDelay: Math.random() * .6 }} />
          </div>
        ))}
      </div>
      {/* spotlights */}
      {[{ l: "8%", c: c1, r: [-28, 18], d: 3.6 }, { l: "92%", c: c2, r: [26, -16], d: 4.2 }, { l: "30%", c: "#ffffff", r: [-10, 22], d: 5 }, { l: "70%", c: c1, r: [12, -24], d: 4.6 }].map((b, i) => (
        <motion.div key={i} className="absolute top-[-8%] h-[130vh] w-[38vmin] origin-top mix-blend-screen"
          style={{ left: b.l, marginLeft: "-19vmin", background: `linear-gradient(to bottom, ${b.c}aa, ${b.c}22 55%, transparent 85%)`, clipPath: "polygon(46% 0, 54% 0, 100% 100%, 0 100%)", filter: "blur(6px)", opacity: i > 1 ? .35 : .6 }}
          animate={{ rotate: b.r }} transition={{ duration: b.d, repeat: Infinity, repeatType: "mirror", ease: "easeInOut" }} />
      ))}
      <div className="absolute inset-0" style={{ background: "radial-gradient(closest-side, transparent 55%, rgba(0,0,0,.75))" }} />
    </motion.div>
  );
}
