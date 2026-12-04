import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PackBox from "../components/PackBox.jsx";
import PlayerCard from "../components/PlayerCard.jsx";
import { Flag, Crest } from "../components/Emblems.jsx";
import Tunnel from "./Tunnel.jsx";
import Sparks from "./Sparks.jsx";
import { RARITY, nationOf, clubOf } from "../players.js";
import { cardKey } from "../odds.js";

// Timeline in ms from the moment the overlay opens.
export const T = { shake: 700, crack: 1100, burst: 2700, flag: 3500, rating: 4300, crest: 5100, reveal: 6400, cont: 7600 };
const SPRING = { type: "spring", stiffness: 260, damping: 20 };
const SLAM = { type: "spring", stiffness: 420, damping: 22, mass: .9 };

// Shake keyframes that grow stronger.
const shakeX = Array.from({ length: 30 }, (_, i) => (i % 2 ? 1 : -1) * (1 + i * .45));
const shakeR = Array.from({ length: 30 }, (_, i) => (i % 2 ? -1 : 1) * (.3 + i * .09));

export default function PackOpening({ pack, players, clubKeys, onFinish }) {
  const best = players[0], rt = RARITY[best.tier];
  const c1 = rt.light, c2 = rt.glow;
  const [step, setStep] = useState("charge"); // charge, flag, rating, crest, reveal, items
  const [beat, setBeat] = useState(0);
  const [canGo, setCanGo] = useState(false);
  const timers = useRef([]);
  const order = ["charge", "tunnel", "flag", "rating", "crest", "reveal", "items"];
  const at = s => order.indexOf(step) >= order.indexOf(s);
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const cardW = Math.min(300, vw * .68);

  const later = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  useEffect(() => {
    later(T.burst, () => { setStep("tunnel"); setBeat(b => b + 1); });
    later(T.flag, () => { setStep("flag"); setBeat(b => b + 1); });
    later(T.rating, () => { setStep("rating"); setBeat(b => b + 1); });
    later(T.crest, () => { setStep("crest"); setBeat(b => b + 1); });
    later(T.reveal, () => { setStep("reveal"); setBeat(b => b + 1); });
    later(T.cont, () => setCanGo(true));
    return () => timers.current.forEach(clearTimeout);
  }, []);
  const skip = () => { timers.current.forEach(clearTimeout); setStep("reveal"); setBeat(b => b + 1); later(700, () => setCanGo(true)); };

  const charging = step === "charge";
  const teaser = ["tunnel", "flag", "rating", "crest"].includes(step);
  const sparkColors = useMemo(() => [c1, c2, "#ffffff", c1, "#fff6c8"], [c1, c2]);

  return (
    <motion.div className="fixed inset-0 z-[100] select-none overflow-hidden" initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: .4 } }}>
      {/* darken */}
      <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: .94 }} transition={{ duration: .5 }} />

      {/* tunnel behind everything after the burst */}
      {!charging && <Tunnel c1={c1} c2={c2} dim={step === "items"} />}

      {/* stage 1: pack grows, shakes, light breaks through seams */}
      <AnimatePresence>
        {charging && (
          <motion.div key="pack" className="absolute inset-0 flex items-center justify-center"
            exit={{ scale: 1.9, opacity: 0, filter: "brightness(4)", transition: { duration: .32, ease: "easeIn" } }}>
            <motion.div className="absolute h-[70vmin] w-[70vmin] rounded-full" style={{ background: `radial-gradient(closest-side, ${c1}, ${c2}55 45%, transparent 70%)` }}
              initial={{ scale: .2, opacity: 0 }} animate={{ scale: [.2, .6, 1.6], opacity: [0, .35, 1] }} transition={{ duration: T.burst / 1000, times: [0, .45, 1], ease: "easeIn" }} />
            <motion.div className="absolute h-[120vmin] w-[120vmin]" style={{ background: `repeating-conic-gradient(from 0deg, ${c1}66 0 4deg, transparent 4deg 14deg)`, maskImage: "radial-gradient(closest-side, #000 20%, transparent)" }}
              initial={{ opacity: 0, rotate: 0, scale: .5 }} animate={{ opacity: [0, 0, .9], rotate: 60, scale: 1.1 }} transition={{ duration: T.burst / 1000, ease: "easeIn" }} />
            <motion.div initial={{ scale: .45, y: 160, opacity: 0, rotateY: -30 }} animate={{ scale: 1.25, y: 0, opacity: 1, rotateY: 0 }} transition={{ type: "spring", stiffness: 90, damping: 14 }} style={{ perspective: 1000 }}>
              <motion.div animate={{ x: [0, ...shakeX, 0], rotate: [0, ...shakeR, 0] }} transition={{ delay: T.shake / 1000, duration: (T.burst - T.shake) / 1000, ease: "linear" }} className="relative">
                <motion.div className="rounded-[14px]" initial={{ boxShadow: `0 0 0px 0px ${c1}` }} animate={{ boxShadow: [`0 0 0px 0px ${c1}`, `0 0 40px 6px ${c1}`, `0 0 140px 50px ${c1}`] }} transition={{ duration: T.burst / 1000, times: [0, .5, 1] }}>
                  <PackBox pack={pack} w={220} h={319} depth={30} rx={4} ry={-12} hovered />
                </motion.div>
                <Seams color={c1} />
              </motion.div>
            </motion.div>
            <motion.p className="absolute bottom-[10vh] font-display text-sm font-bold uppercase tracking-[.5em] text-white/60" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, .4, 1] }} transition={{ delay: .6, duration: 1.6 }}>{pack.name}</motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* beat flash on every step */}
      <AnimatePresence>
        {beat > 0 && (
          <motion.div key={beat} className="pointer-events-none absolute inset-0 z-30" style={{ background: beat === 1 || step === "reveal" ? `radial-gradient(circle, #fff 0%, ${c1} 45%, ${c2} 100%)` : `radial-gradient(circle, ${c1}66, transparent 70%)` }}
            initial={{ opacity: beat === 1 || step === "reveal" ? 1 : .8 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: beat === 1 ? .9 : step === "reveal" ? 1.1 : .5, ease: "easeOut" }} />
        )}
      </AnimatePresence>

      {/* stage 2: teaser in the tunnel */}
      <AnimatePresence>
        {teaser && (
          <motion.div key="teaser" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-6"
            exit={{ scale: 1.5, opacity: 0, filter: "blur(10px)", transition: { duration: .35, ease: "easeIn" } }}>
            <div className="flex items-center gap-[4vmin]">
              {at("flag") && (
                <motion.div layout transition={SPRING} className="relative">
                  <Shock color={c1} />
                  <motion.div initial={{ scale: 3, opacity: 0, filter: "blur(12px)" }} animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }} transition={{ ...SLAM, filter: { duration: .3 } }}>
                    <Flag id={best.nation} className="w-[30vmin] max-w-[220px]" style={{ filter: `drop-shadow(0 0 24px ${c1})` }} />
                  </motion.div>
                </motion.div>
              )}
              {at("rating") && (
                <motion.div layout transition={SPRING} className="relative flex flex-col items-center">
                  <Shock color={c2} />
                  <motion.div className="font-display font-black leading-[.8] text-white" style={{ fontSize: "min(26vmin, 190px)", textShadow: `0 0 30px ${c1}, 0 0 80px ${c2}` }}
                    initial={{ scale: 2.6, opacity: 0, y: -20 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={SLAM}>{best.rating}</motion.div>
                  <motion.div className="mt-2 font-display font-bold uppercase tracking-[.2em] text-white" style={{ fontSize: "min(8vmin, 56px)", color: c1 }}
                    initial={{ x: -40, opacity: 0, letterSpacing: ".8em" }} animate={{ x: 0, opacity: 1, letterSpacing: ".2em" }} transition={{ ...SPRING, delay: .15 }}>{best.pos}</motion.div>
                </motion.div>
              )}
              {at("crest") && (
                <motion.div layout transition={SPRING} className="relative">
                  <Shock color={c1} />
                  <motion.div initial={{ scale: 0, rotate: -200, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 200, damping: 15 }}>
                    <Crest id={best.club} className="w-[24vmin] max-w-[170px]" style={{ filter: `drop-shadow(0 0 22px ${c1})` }} />
                  </motion.div>
                </motion.div>
              )}
            </div>
            <div className="flex h-8 items-center gap-4 font-display text-lg font-semibold uppercase tracking-[.35em] text-white/80">
              {at("flag") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{nationOf(best.nation)?.name}</motion.span>}
              {at("crest") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ color: c1 }}>·</motion.span>}
              {at("crest") && <motion.span layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>{clubOf(best.club)?.name}</motion.span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* stage 3: the card flies out of the light */}
      {step === "reveal" && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">
          <motion.div className="absolute h-[110vmin] w-[110vmin]" style={{ background: `repeating-conic-gradient(from 0deg, ${c1}55 0 5deg, transparent 5deg 16deg)`, maskImage: "radial-gradient(closest-side, #000 15%, transparent 75%)" }}
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1, rotate: 360 }} transition={{ scale: { type: "spring", stiffness: 60, damping: 14 }, opacity: { duration: .4 }, rotate: { duration: 40, repeat: Infinity, ease: "linear" } }} />
          <motion.div className="absolute h-[60vmin] w-[60vmin] rounded-full" style={{ background: `radial-gradient(closest-side, ${c1}cc, ${c2}44 50%, transparent)` }}
            initial={{ scale: 3, opacity: 1 }} animate={{ scale: [3, 1, 1.12, 1], opacity: [1, .8, .9, .8] }} transition={{ duration: 3, times: [0, .3, .65, 1], repeat: Infinity, repeatType: "mirror" }} />
          <Sparks colors={sparkColors} />
          <motion.div style={{ perspective: 1400 }}
            initial={{ scale: .1, rotateY: -540, y: 80, opacity: 0, filter: "brightness(5)" }}
            animate={{ scale: 1, rotateY: 0, y: 0, opacity: 1, filter: "brightness(1)" }}
            transition={{ type: "spring", stiffness: 55, damping: 12, mass: 1.1, opacity: { duration: .25 }, filter: { duration: 1.2, ease: "easeOut" } }}>
            <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut", delay: 1.4 }}>
              <PlayerCard p={best} w={cardW} interactive />
            </motion.div>
          </motion.div>
          <motion.div className="relative mt-8 flex flex-col items-center gap-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: canGo ? 1 : 0, y: canGo ? 0 : 20 }} transition={SPRING}>
            <div className="font-display text-sm font-bold uppercase tracking-[.45em]" style={{ color: c1 }}>{rt.label}{best.rare && !rt.neon ? " · Rare" : ""}</div>
            <button disabled={!canGo} onClick={() => setStep("items")}
              className="group relative overflow-hidden rounded-xl px-10 py-3.5 font-display text-xl font-bold uppercase tracking-[.2em] text-black shadow-[0_10px_40px_-10px] transition-transform hover:scale-[1.04] active:scale-[.98]"
              style={{ background: `linear-gradient(135deg, #fff, ${c1})`, boxShadow: `0 10px 40px -8px ${c1}` }}>
              <span className="relative z-10">Continue</span>
              <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-white/60 blur-md" />
            </button>
          </motion.div>
        </div>
      )}

      {/* stage 4: everything in the pack */}
      {step === "items" && <Summary players={players} pack={pack} clubKeys={clubKeys} onFinish={onFinish} />}

      {/* skip */}
      {(charging || teaser) && (
        <motion.button onClick={skip} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .8 }}
          className="absolute bottom-6 right-6 z-40 rounded-lg border border-white/15 bg-black/40 px-4 py-2 text-xs font-semibold uppercase tracking-[.25em] text-white/70 hover:bg-white/10 hover:text-white">Skip ›</motion.button>
      )}
    </motion.div>
  );
}

// Glowing cracks drawn over the pack face.
function Seams({ color }) {
  const paths = ["M110 8 L98 70 L122 120 L96 182 L118 250 L104 312", "M8 120 L60 132 L98 118", "M212 196 L160 184 L120 200 L118 250", "M30 300 L80 262 L98 238"];
  return (
    <svg viewBox="0 0 220 319" className="pointer-events-none absolute left-1/2 top-1/2 h-[319px] w-[220px] -translate-x-1/2 -translate-y-1/2" style={{ transform: "translate(-50%,-50%) translateZ(20px)", filter: `drop-shadow(0 0 6px ${color}) drop-shadow(0 0 16px ${color})` }}>
      {paths.map((d, i) => (
        <g key={i}>
          <motion.path d={d} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }} transition={{ delay: T.crack / 1000 + i * .28, duration: .9, ease: "easeOut" }} />
          <motion.path d={d} fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round"
            initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: T.crack / 1000 + i * .28 + .1, duration: .9, ease: "easeOut" }} />
        </g>
      ))}
    </svg>
  );
}

// Expanding ring behind a teaser element as it lands.
const Shock = ({ color }) => (
  <motion.div className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
    style={{ borderColor: color, boxShadow: `0 0 30px ${color}, inset 0 0 30px ${color}` }}
    initial={{ scale: .3, opacity: 1 }} animate={{ scale: 3.2, opacity: 0 }} transition={{ duration: .8, ease: "easeOut" }} />
);

function Summary({ players, pack, clubKeys, onFinish }) {
  const seen = new Set(clubKeys);
  const dup = players.map(p => { const k = cardKey(p), d = seen.has(k); seen.add(k); return d; });
  const avg = Math.round(players.reduce((a, p) => a + p.rating, 0) / players.length);
  const rare = players.filter(p => p.rare).length;
  const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
  const w = vw < 640 ? 132 : vw < 1100 ? 150 : 168;
  return (
    <motion.div className="absolute inset-0 z-20 overflow-y-auto" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <div className="mx-auto flex min-h-full max-w-[1200px] flex-col items-center px-4 py-10">
        <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={SPRING} className="text-center">
          <div className="text-xs font-semibold uppercase tracking-[.4em] text-slate-400">{pack.name}</div>
          <h2 className="mt-1 font-display text-5xl font-black uppercase tracking-wide">Pack summary</h2>
          <div className="mt-3 flex justify-center gap-6 text-sm text-slate-300">
            <span><b className="font-display text-xl text-white">{players.length}</b> items</span>
            <span><b className="font-display text-xl text-white">{rare}</b> rare</span>
            {dup.some(Boolean) && <span><b className="font-display text-xl text-orange-400">{dup.filter(Boolean).length}</b> duplicates</span>}
            <span>avg <b className="font-display text-xl text-white">{avg}</b></span>
          </div>
        </motion.div>
        <div className="mt-8 flex flex-wrap justify-center gap-4 [perspective:1200px]">
          {players.map((p, i) => (
            <motion.div key={p.uid} initial={{ rotateY: 100, opacity: 0, y: 40 }} animate={{ rotateY: 0, opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 140, damping: 16, delay: .2 + i * .07 }} whileHover={{ y: -8, scale: 1.04 }}
              className="relative">
              {dup[i] && <div className="absolute bottom-[-8px] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-orange-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.2em] text-black">Duplicate</div>}
              {i === 0 && <div className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.2em] text-black">Best pull</div>}
              <PlayerCard p={p} w={w} glow={i === 0} interactive />
            </motion.div>
          ))}
        </div>
        <motion.button onClick={() => onFinish(players)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: .4 + players.length * .07 }}
          className="sticky bottom-6 mt-10 overflow-hidden rounded-xl bg-gradient-to-b from-amber-200 to-amber-500 px-10 py-4 font-display text-xl font-bold uppercase tracking-[.18em] text-black shadow-[0_14px_50px_-10px_rgba(252,211,77,.8)] transition-transform hover:scale-[1.04] active:scale-[.98]">
          Send all to club
          <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-white/60 blur-md" />
        </motion.button>
      </div>
    </motion.div>
  );
}
