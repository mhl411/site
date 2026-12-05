import { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { usePerfMode } from "../motion.js";

// Cinematic night-stadium backdrop for the pack opening.
//
// Layers, back to front: night sky with floodlight towers (hard white cores + soft bloom),
// the far stand with a dark crowd band and camera flashes popping in it, slow drifting haze,
// the pitch in perspective, film grain, vignette and letterbox bars.
// Everything that moves is a CSS keyframe on transform / opacity (see "stadium" in index.css).
// The rarity colour is only an accent in the light, the rest stays neutral and photographic.
function Stadium({ accent = "#ffffff", dim = false, letterbox = true }) {
  const low = usePerfMode() === "low";
  const flashes = useMemo(() => Array.from({ length: low ? 14 : 36 }, () => ({
    x: Math.random() * 100, y: 30 + Math.random() * 55, d: 2 + Math.random() * 5, delay: Math.random() * 6, s: 2 + Math.random() * 3,
  })), [low]);
  const towers = [{ x: 9, tilt: 12 }, { x: 31, tilt: 4 }, { x: 69, tilt: -4 }, { x: 91, tilt: -12 }];

  return (
    <motion.div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#020306]"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
      {/* sky: deep navy to black, a faint accent glow low over the pitch */}
      <div className="absolute inset-0" style={{ background: `radial-gradient(90% 55% at 50% 62%, ${accent}22, transparent 70%), linear-gradient(180deg, #05070d 0%, #0a0f1a 38%, #04060b 62%, #020306 100%)` }} />

      {/* floodlight towers: lamp banks with bloom, long cones of light down to the pitch */}
      {towers.map((t, i) => (
        <div key={i} className="absolute top-[6%]" style={{ left: `${t.x}%` }}>
          <div className="stadium-cone absolute left-1/2 top-2 h-[85vh] w-[46vmin] -translate-x-1/2 origin-top"
            style={{ transform: `translateX(-50%) rotate(${t.tilt}deg)`, background: "linear-gradient(180deg, rgba(235,242,255,.20), rgba(235,242,255,.05) 45%, transparent 80%)", clipPath: "polygon(47% 0, 53% 0, 100% 100%, 0 100%)", animationDelay: `${i * -1.7}s` }} />
          <div className="absolute left-1/2 top-0 h-[14vmin] w-[14vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: "radial-gradient(closest-side, rgba(255,255,255,.55), rgba(200,220,255,.12) 45%, transparent)" }} />
          <div className="relative grid -translate-x-1/2 grid-cols-4 gap-[2px] rounded-[2px] bg-[#1a1f2b] p-[3px]">
            {Array.from({ length: 8 }, (_, k) => <span key={k} className="h-[5px] w-[7px] rounded-[1px] bg-white shadow-[0_0_6px_2px_rgba(255,255,255,.8)]" />)}
          </div>
        </div>
      ))}

      {/* far stand: roof line, tiers of dark crowd, camera flashes */}
      <div className="absolute inset-x-0 top-[22%] h-[34%]">
        <div className="absolute inset-x-0 top-0 h-[6%] bg-gradient-to-b from-[#121826] to-transparent" />
        <div className="noise absolute inset-0 opacity-[.35]" style={{ maskImage: "linear-gradient(180deg, transparent, #000 25%, #000 80%, transparent)", WebkitMaskImage: "linear-gradient(180deg, transparent, #000 25%, #000 80%, transparent)" }} />
        <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(180deg, rgba(255,255,255,.035) 0 2px, transparent 2px 14px)" }} />
        {flashes.map((f, i) => (
          <span key={i} className="stadium-flash absolute rounded-full bg-white"
            style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.s, height: f.s, animationDuration: `${f.d}s`, animationDelay: `${f.delay}s`, boxShadow: "0 0 8px 3px rgba(255,255,255,.7)" }} />
        ))}
      </div>

      {/* pitch in perspective with mowing stripes, lit from above */}
      <div className="absolute inset-x-[-30%] bottom-0 h-[44%] [perspective:600px]">
        <div className="absolute inset-0 origin-bottom" style={{ transform: "rotateX(62deg)", background: "repeating-linear-gradient(90deg, #0c2a19 0 8%, #0f3320 8% 16%)", maskImage: "linear-gradient(0deg, #000 20%, transparent 95%)", WebkitMaskImage: "linear-gradient(0deg, #000 20%, transparent 95%)" }} />
        <div className="absolute inset-0" style={{ background: `radial-gradient(50% 60% at 50% 30%, ${accent}1f, transparent 70%)` }} />
      </div>

      {/* haze drifting through the light */}
      {!low && <>
        <div className="stadium-haze absolute inset-x-[-20%] top-[30%] h-[50%] opacity-60" style={{ background: "radial-gradient(40% 50% at 30% 50%, rgba(200,215,240,.10), transparent 70%), radial-gradient(35% 45% at 75% 60%, rgba(200,215,240,.08), transparent 70%)" }} />
        <div className="stadium-haze stadium-haze--slow absolute inset-x-[-20%] top-[45%] h-[45%] opacity-50" style={{ background: "radial-gradient(45% 50% at 60% 50%, rgba(220,230,255,.08), transparent 70%)" }} />
      </>}

      {/* summary screen: the stadium steps back behind a dark veil */}
      <motion.div className="absolute inset-0 bg-[#020306]" initial={false} animate={{ opacity: dim ? 0.6 : 0 }} transition={{ duration: 0.6 }} />

      {/* grain, vignette, letterbox */}
      <div className="noise stadium-grain pointer-events-none absolute inset-[-10%] opacity-[.10] mix-blend-overlay" />
      <div className="absolute inset-0" style={{ background: "radial-gradient(closest-side, transparent 50%, rgba(0,0,0,.85))" }} />
      {letterbox && <>
        <motion.div className="absolute inset-x-0 top-0 z-[5] h-[7vh] bg-black" initial={{ y: "-100%" }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
        <motion.div className="absolute inset-x-0 bottom-0 z-[5] h-[7vh] bg-black" initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }} />
      </>}
    </motion.div>
  );
}

export default memo(Stadium);
