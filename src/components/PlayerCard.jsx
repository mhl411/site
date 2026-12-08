import { memo } from "react";
import { motion, useMotionTemplate, useMotionValue } from "framer-motion";
import { Crown } from "lucide-react";
import useTilt from "./useTilt.js";
import { Flag, Crest } from "./Emblems.jsx";
import PlayerSilhouette from "./PlayerSilhouette.jsx";
import { looksFor } from "./PlayerAvatar.jsx";
import { RARITY, clubOf, clubLabel } from "../players.js";

const W = 300, H = 440;
// Chamfered card with a notch at the top. Z1's own shape.
const SHAPE = "polygon(9% 0, 38% 0, 42% 2.2%, 58% 2.2%, 62% 0, 91% 0, 100% 6%, 100% 92%, 91% 100%, 9% 100%, 0 92%, 0 6%)";

// A player card. Designed at 300x440 and scaled to `w`. Layers sit at different depths for parallax.
// Wrapped in React.memo (props are all primitives except `p`, which callers already pass as a
// stable array-sourced object rather than a freshly-built literal) so large grids — Club, the
// Coin Shop's catalog view, Pack Builder's player table — don't re-render every card on an
// unrelated state change elsewhere in the tree.
function PlayerCard({ p, w = 300, interactive = false, glow = true, className = "" }) {
  const t = p.icon ? RARITY.icon : RARITY[p.tier], s = w / W;
  // Grids of these (Club, the squad picker, Pack Builder's table) can show dozens at this small
  // size at once; a `filter: blur()`/`drop-shadow()` per card is expensive to composite on iOS
  // Safari at that count. A card this small also reads the same without it, so below this size
  // the blurred glow halo and the two drop-shadow filters (portrait, edge neon) are skipped —
  // a single full-size reveal (pack opening, CardDetails) is unaffected, this only trims repeats.
  const dense = w <= 140;
  const tilt = useTilt({ baseY: 0, baseX: 0, max: 14 });
  const fx = useMotionValue(30), fy = useMotionValue(20), zero = useMotionValue(0);
  const gx = interactive ? tilt.gx : fx, gy = interactive ? tilt.gy : fy;
  const glare = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, rgba(255,255,255,.55), rgba(255,255,255,.08) 30%, transparent 55%)`;
  const holo = useMotionTemplate`linear-gradient(${gx}deg, transparent 20%, rgba(255,0,170,.35) 35%, rgba(0,255,230,.35) 48%, rgba(255,240,0,.3) 60%, transparent 75%)`;
  const [m0, m1, m2, m3] = t.metal, dark = t.dark || (t.neon && p.tier === "star");
  const ink = t.ink, sub = dark ? "rgba(238,249,255,.75)" : "rgba(0,0,0,.6)";
  const z = d => ({ transform: `translateZ(${d}px)` });
  return (
    <div className={className} style={{ width: w, height: H * s, perspective: 1100 }} {...(interactive ? tilt.handlers : {})}>
      <motion.div style={{ width: W, height: H, scale: s, originX: 0, originY: 0, rotateX: interactive ? tilt.rx : zero, rotateY: interactive ? tilt.ry : zero, transformStyle: "preserve-3d" }} className="relative">
        {glow && !dense && <div className="card-glow absolute -inset-6 rounded-[40px] opacity-70 blur-2xl" style={{ background: `radial-gradient(closest-side, ${t.glow}, transparent)` }} />}
        {/* frame + metal */}
        <div className="absolute inset-0" style={{ clipPath: SHAPE, background: `linear-gradient(160deg, ${m3}, ${m1} 40%, ${m2})` }} />
        <div className="absolute inset-[5px] overflow-hidden" style={{ clipPath: SHAPE, background: `linear-gradient(155deg, ${m0} 0%, ${m1} 34%, ${m2} 72%, ${m3} 100%)` }}>
          <div className="brushed absolute inset-0 opacity-50" />
          <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(115deg, rgba(255,255,255,.08) 0 2px, transparent 2px 14px)" }} />
          {t.neon && !t.bolts && <div className="decor-loop absolute inset-[-50%] animate-spin-slower" style={{ background: "repeating-conic-gradient(from 0deg at 62% 38%, rgba(255,255,255,.2) 0 5deg, transparent 5deg 15deg)" }} />}
          <div className="absolute inset-x-0 top-0 h-[64%]" style={{ background: `radial-gradient(70% 70% at 64% 40%, ${dark ? (t.topGlow || t.light + "88") : "rgba(255,255,255,.55)"}, transparent 70%)` }} />
          {t.neon && !t.bolts && <motion.div className="card-blend absolute inset-0 mix-blend-color-dodge" style={{ backgroundImage: holo }} />}
          {t.bolts && (
            <svg viewBox="0 0 290 430" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <g fill="none" stroke={t.light} strokeLinejoin="round" strokeLinecap="round">
                <path d="M222 -4 L182 92 L214 98 L160 214" strokeWidth="5" opacity=".75" />
                <path d="M66 40 L40 118 L62 122 L28 206" strokeWidth="3" opacity=".45" />
                <path d="M270 150 L246 214 L262 218 L238 280" strokeWidth="2.5" opacity=".4" />
              </g>
            </svg>
          )}
          <div className="absolute inset-x-0 bottom-0 h-[42%]" style={{ background: dark ? "linear-gradient(to top, rgba(5,8,30,.85), rgba(5,8,30,.35) 70%, transparent)" : "linear-gradient(to top, rgba(255,255,255,.35), transparent)" }} />
          <motion.div className="card-blend absolute inset-0" style={{ backgroundImage: glare, mixBlendMode: "overlay" }} />
        </div>
        {/* edge neon line (Icons get a quieter plain gold edge instead) */}
        {t.neon && <div className="card-edge-glow absolute inset-0" style={{ clipPath: SHAPE, boxShadow: `inset 0 0 0 2px ${t.light}`, ...(dense ? {} : { filter: `drop-shadow(0 0 6px ${t.light})` }) }} />}
        {t.pearl && <div className="absolute inset-0" style={{ clipPath: SHAPE, boxShadow: `inset 0 0 0 2px ${t.light}` }} />}

        {/* player — clipped strictly to the card's own shape so a portrait can never spill past an edge.
            The portrait box must carry no CSS `transform` of its own: this card sits in a
            transform-style:preserve-3d context (for the tilt effect), and inside a 3D context a
            transformed descendant can render outside an ancestor's overflow-hidden/clip-path entirely,
            in Chromium, however the clip is structured. So "zoom into the photo, crop the padding" is
            done with object-fit:cover (no transform) instead of object-contain + CSS scale(). */}
        <div className="absolute inset-0 overflow-hidden" style={{ clipPath: SHAPE, ...z(28) }}>
          {p.cutout ? (
            // real player: transparent cut-out portrait, fading out at the bottom into the card
            <>
              <div className="absolute right-0 top-0 h-[68%] w-[68%] -z-10" style={{ background: `radial-gradient(40% 40% at 58% 42%, ${dark ? t.light + "2a" : "rgba(255,255,255,.4)"}, transparent 70%)` }} />
              <img src={p.cutout} alt="" loading="lazy" decoding="async" draggable={false}
                className={`absolute right-0 top-0 h-[68%] w-[68%] object-cover object-bottom pt-2 ${dense ? "" : "drop-shadow-[0_12px_14px_rgba(0,0,0,.5)]"}`}
                style={{ maskImage: "radial-gradient(58% 78% at 50% 42%, black 55%, transparent 96%)", WebkitMaskImage: "radial-gradient(58% 78% at 50% 42%, black 55%, transparent 96%)", filter: "contrast(1.08) saturate(1.1)" }} />
            </>
          ) : (
            <PlayerSilhouette {...looksFor(p, clubOf(p.club))} rim={t.neon ? t.light : null}
              className={`absolute right-0 top-0 h-[68%] w-[68%] object-contain object-bottom pt-2 ${dense ? "" : "drop-shadow-[0_10px_12px_rgba(0,0,0,.4)]"}`}
              style={{ maskImage: "linear-gradient(to bottom, black 70%, transparent 100%)", WebkitMaskImage: "linear-gradient(to bottom, black 70%, transparent 100%)" }} />
          )}
        </div>
        {/* rating column */}
        <div className="absolute left-[24px] top-[30px] flex w-[66px] flex-col items-center" style={{ ...z(44), color: ink }}>
          <div className="font-display text-[68px] font-black leading-[.8]" style={{ textShadow: dark ? `0 0 16px ${t.light}` : "0 1px 0 rgba(255,255,255,.5)" }}>{p.rating}</div>
          <div className="mt-1 font-display text-[24px] font-bold uppercase leading-none tracking-wide">{p.pos}</div>
          <div className="my-2.5 h-[2px] w-11 rounded" style={{ background: sub }} />
          {p.icon && <Crown className="mb-1.5 h-4 w-4" style={{ color: t.light }} strokeWidth={2.5} />}
          <Flag id={p.nation} label={p.nationName} className={`w-[42px] ${dense ? "" : "drop-shadow"}`} />
          <Crest id={p.club} src={p.badge} className={`mt-2.5 h-[40px] w-[38px] ${dense ? "" : "drop-shadow"}`} />
        </div>
        {p.rare && !t.neon && <div className="absolute right-[22px] top-[22px] rounded-sm px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[.2em]" style={{ ...z(40), background: ink, color: m0 }}>Rare</div>}
        {/* name and stats */}
        <div className="absolute inset-x-[20px] top-[262px]" style={{ ...z(36), color: ink }}>
          <div className="text-center text-[11px] font-semibold uppercase tracking-[.3em]" style={{ color: sub }}>{p.first}</div>
          <div className="truncate text-center font-display text-[38px] font-extrabold uppercase leading-[.95] tracking-wide">{p.name}</div>
          <div className="mx-auto my-2 h-px w-[85%]" style={{ background: `linear-gradient(90deg, transparent, ${sub}, transparent)` }} />
          <div className="grid grid-cols-3 gap-x-4 gap-y-1.5 px-3">
            {p.stats.map(([k, v]) => (
              <div key={k}>
                <div className="flex items-baseline justify-center gap-1.5">
                  <span className="font-display text-[23px] font-bold leading-none">{v}</span>
                  <span className="text-[11px] font-semibold tracking-wider" style={{ color: sub }}>{k}</span>
                </div>
                <div className="mx-auto mt-1 h-[3px] w-[70%] overflow-hidden rounded-full" style={{ background: dark ? "rgba(255,255,255,.18)" : "rgba(0,0,0,.14)" }}>
                  <div className="h-full rounded-full" style={{ width: `${Math.max(4, v)}%`, background: ink }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-[12px] flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[.3em]" style={{ ...z(20), color: sub }}>
          <span>{p.icon ? "Icon" : RARITY[p.tier].label}</span><span className="opacity-50">·</span><span className="max-w-[60%] truncate">{clubLabel(p)}</span>
        </div>
      </motion.div>
    </div>
  );
}
export default memo(PlayerCard);
