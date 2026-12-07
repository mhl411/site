import { forwardRef, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Lock } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { FORMATIONS, fits, linkStrength, neighbours } from "../sbc.js";
import { spring } from "../motion.js";

// Football pitch with formation slots, used by Squad Challenges (and the squad builder).
//
//   <Pitch formation="4-3-3" squad={{ LB: player, ... }} per={{ LB: 3 }} onSlot={id => ...}
//          active="LB" cardRefs={ref} />
//
// - Dark striped turf with neon line markings (static SVG; nothing here animates in a loop).
// - Link lines between neighbouring slots: bright when the two players share a club or a
//   nation, dim when they don't, faint when a slot is empty.
// - Empty slots are shields with the slot's position; filled slots show the card with its
//   chemistry (0–3 diamonds) and a warning colour when the player is out of position.
// - The card width follows the pitch width (measured), so it fits from 320 px up.
// Link colour by how many of club / nation / league two neighbours share: none → red,
// one → orange, two or three → green. Empty → faint dashes.
const LINK = { "-1": "rgb(255 255 255 / .07)", 0: "rgb(var(--danger) / .5)", 1: "rgb(249 115 22 / .8)", 2: "rgb(var(--brand) / .9)", 3: "rgb(var(--brand))" };
const DOT = n => (n >= 3 ? "bg-brand" : n >= 1 ? "bg-[#f97316]" : "bg-danger");

function ChemDots({ n, off, lit }) {
  return (
    <div className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 shadow-e1 transition-transform duration-hover ${lit ? "scale-125" : ""} ${off ? "bg-danger" : "bg-bg-0/90"}`} aria-label={`Chemistry ${n} of 3${off ? ", out of position" : ""}`}>
      {[0, 1, 2].map(i => <span key={i} className={`h-1.5 w-1.5 rotate-45 ${i < n ? DOT(n) : off ? "bg-white/40" : "bg-white/20"}`} />)}
    </div>
  );
}

const Pitch = forwardRef(function Pitch({ formation, squad, bricks = {}, per = {}, onSlot, active, cardRefs, hideCards = false }, outer) {
  const F = FORMATIONS[formation];
  // Hover (or keyboard focus) on a player lights up his links and his neighbours' chemistry.
  const [hover, setHover] = useState(null);
  const lit = hover ? new Set([hover, ...neighbours(formation, hover)]) : null;
  const full = { ...squad, ...bricks };
  const wrap = useRef(null), [w, setW] = useState(340);
  useEffect(() => {
    const el = wrap.current; if (!el) return undefined;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const big = F.slots.length <= 5;
  const cw = Math.round(Math.min(big ? 120 : 104, w * (big ? (F.slots.length <= 2 ? 0.3 : 0.24) : 0.17)));
  const at = id => F.slots.find(s => s.id === id);

  return (
    <div ref={el => { wrap.current = el; if (typeof outer === "function") outer(el); else if (outer) outer.current = el; }}
      className="relative mx-auto aspect-[3/4] w-full max-w-[640px]">
      {/* turf + lines live in their own clipped, rounded layer, below the slots — so a card or
          badge near the top/bottom edge (e.g. the GK slot at y:90%) can bleed past the pitch's
          own rounded frame without ever being cut off itself. */}
      <div className="absolute inset-0 overflow-hidden rounded-panel border border-brand/20 shadow-e2">
        {/* turf */}
        <div aria-hidden="true" className="absolute inset-0" style={{
          background: "repeating-linear-gradient(180deg, #06231a 0 7.14%, #072a1f 7.14% 14.28%), radial-gradient(120% 80% at 50% 50%, transparent, rgba(0,0,0,.5))",
        }} />
        <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_45%,rgb(var(--brand)/.12),transparent_70%)]" />
        {/* lines and links */}
        <svg viewBox="0 0 100 133.3" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <g fill="none" stroke="rgb(var(--brand) / .55)" strokeWidth=".35" style={{ filter: "drop-shadow(0 0 1.2px rgb(25 245 166 / .8))" }}>
            <rect x="4" y="4" width="92" height="125.3" rx="1" />
            <line x1="4" y1="66.65" x2="96" y2="66.65" />
            <circle cx="50" cy="66.65" r="10" /><circle cx="50" cy="66.65" r=".7" fill="rgb(var(--brand) / .7)" />
            <rect x="24" y="4" width="52" height="18" /><rect x="38" y="4" width="24" height="6.5" />
            <rect x="24" y="111.3" width="52" height="18" /><rect x="38" y="122.8" width="24" height="6.5" />
            <path d="M41 22 A10 10 0 0 0 59 22" /><path d="M41 111.3 A10 10 0 0 1 59 111.3" />
          </g>
          {F.links.map(([a, b]) => {
            const A = at(a), B = at(b), k = linkStrength(full[a], full[b]), on = hover && (a === hover || b === hover);
            return <line key={a + b} x1={A.x} y1={A.y * 1.333} x2={B.x} y2={B.y * 1.333} stroke={LINK[k]} strokeWidth={on ? 1.3 : k >= 0 ? 0.7 : 0.45}
              strokeDasharray={k >= 0 ? undefined : "1.2 1.2"} strokeLinecap="round" opacity={hover && !on ? 0.2 : 1} style={{ transition: "opacity .2s, stroke-width .2s" }} />;
          })}
        </svg>
      </div>

      {/* slots */}
      {F.slots.map((s, i) => {
        const p = squad[s.id], off = p && !fits(s.pos, p), on = active === s.id, brick = bricks[s.id];
        const dim = lit && !lit.has(s.id);
        if (brick) {
          return (
            <div key={s.id} className={`absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${dim ? "opacity-40" : ""}`} style={{ left: `${s.x}%`, top: `${s.y}%`, width: cw }}
              onMouseEnter={() => setHover(s.id)} onMouseLeave={() => setHover(null)} aria-label={`${s.id}: locked player from ${brick.club.toUpperCase()}, ${brick.nation}`} role="img">
              <div className="opacity-60 grayscale-[.6]"><PlayerCard p={brick} w={cw} glow={false} /></div>
              <div className="absolute inset-0 grid place-items-center"><span className="flex items-center gap-1 rounded-md bg-bg-0/85 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-fg-1 ring-1 ring-white/20"><Lock className="h-3 w-3" />Locked</span></div>
            </div>
          );
        }
        return (
          <div key={s.id} className={`absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${dim ? "opacity-40" : ""}`} style={{ left: `${s.x}%`, top: `${s.y}%`, width: cw }}
            onMouseEnter={() => p && setHover(s.id)} onMouseLeave={() => setHover(null)} onFocus={() => p && setHover(s.id)} onBlur={() => setHover(null)}>
            <button type="button" onClick={() => onSlot?.(s.id)} aria-label={p ? `${s.id}: ${p.first} ${p.name}, ${p.rating}. Change player` : `${s.id}: empty. Add a player`}
              className={`pressable group relative block w-full rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-brand ${on ? "ring-2 ring-brand ring-offset-2 ring-offset-[#06231a]" : ""}`}>
              <AnimatePresence mode="popLayout" initial={false}>
                {p ? (
                  <motion.div key={p.uid}
                    initial={{ opacity: 0, scale: 0.6, y: 10 }} animate={{ opacity: hideCards ? 0 : 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ ...spring.pop, delay: i * 0.01 }} className="relative">
                    {/* AnimatePresence (popLayout) takes the motion.div's ref, so measure this one */}
                    <div ref={el => { if (cardRefs) cardRefs.current[s.id] = el; }}><PlayerCard p={p} w={cw} glow={false} /></div>
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2"><ChemDots n={per[s.id] || 0} off={off} lit={lit?.has(s.id)} /></div>
                    {off && <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-danger px-1 text-[9px] font-bold uppercase text-white">{p.pos}→{s.pos}</div>}
                  </motion.div>
                ) : (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative">
                    <svg viewBox="0 0 100 140" className="w-full transition-transform duration-hover ease-out group-hover:scale-105" aria-hidden="true">
                      <path d="M50 4 L94 18 V70 C94 104 72 124 50 136 C28 124 6 104 6 70 V18 Z" fill="rgb(2 18 13 / .7)" stroke={on ? "rgb(var(--brand))" : "rgb(var(--brand) / .5)"} strokeWidth="2.5" strokeDasharray={on ? undefined : "6 5"} />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 pb-2">
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-brand/15 text-brand ring-1 ring-brand/40 transition-colors group-hover:bg-brand group-hover:text-bg-0 sm:h-8 sm:w-8"><Plus className="h-4 w-4" /></span>
                      <span className="font-display text-[12px] font-bold uppercase tracking-wider text-fg-2 sm:text-[14px]">{s.pos}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          </div>
        );
      })}
    </div>
  );
});
export default Pitch;
