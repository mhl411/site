import { Crown } from "lucide-react";
import { Flag, Crest } from "./Emblems.jsx";
import PlayerSilhouette from "./PlayerSilhouette.jsx";
import { looksFor } from "./PlayerAvatar.jsx";
import { RARITY, clubOf } from "../players.js";

// Plain CSS card: no clip-path, no transform, no negative margins. Every internal size is an
// em-based Tailwind arbitrary value, and the wrapper sets font-size from `w` — so the whole
// card scales cleanly from a 42px thumbnail to a 300px+ hero, with nothing that can escape its
// own box (overflow-hidden + a real border-radius clip every browser clips reliably).
const BASE_W = 140, BASE_FONT = 16;

export default function PlayerCard({ p, w = 300, fill = false, interactive = false, glow = true, className = "" }) {
  const t = p.icon ? RARITY.icon : RARITY[p.tier];
  const [m0, m1, m2, m3] = t.metal, dark = t.dark || (t.neon && p.tier === "star");
  const ink = t.ink, sub = dark ? "rgba(238,249,255,.75)" : "rgba(0,0,0,.6)";
  const edge = t.neon || t.pearl ? t.light : "rgba(0,0,0,.35)";
  // `fill`: stretch to 100% of the parent grid cell instead of a fixed pixel box (used by the
  // Club / target-card grids, whose cell width already comes from CSS grid-cols); `w` still sets
  // the em-scale baseline either way, so text/portrait proportions stay right at any cell size.
  return (
    <div className={`${className} relative z-10`} style={{ width: fill ? "100%" : w, fontSize: (w / BASE_W) * BASE_FONT, color: ink }}>
      <div
        className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-t-[1em] rounded-b-[1.75em] border-[0.125em] p-[0.5em] shadow-inner ${interactive ? "transition-transform duration-200 hover:-translate-y-[2px]" : ""}`}
        style={{
          background: `linear-gradient(155deg, ${m0} 0%, ${m1} 34%, ${m2} 72%, ${m3} 100%)`,
          borderColor: edge,
          boxShadow: glow ? `0 0 1.5em -0.25em ${t.glow}, inset 0 1px 0 rgba(255,255,255,.08)` : "inset 0 1px 0 rgba(255,255,255,.08)",
        }}
      >
        {p.rare && !t.neon && (
          <div className="absolute right-[0.4em] top-[0.4em] z-20 rounded-[0.2em] px-[0.4em] py-[0.1em] text-[0.55em] font-bold uppercase tracking-[.15em]" style={{ background: ink, color: m0 }}>
            Rare
          </div>
        )}

        {/* header zone: rating/pos/flag/club on the left, portrait on the right — never overlapping */}
        <div className="flex items-start justify-between gap-[0.4em]">
          <div className="flex min-w-0 flex-col items-center">
            <div className="text-[1.4em] font-black leading-none" style={{ textShadow: dark ? `0 0 0.6em ${t.light}` : "none" }}>{p.rating}</div>
            <div className="mt-[0.15em] text-[0.65em] font-bold uppercase leading-none" style={{ color: sub }}>{p.pos}</div>
            {p.icon && <Crown className="my-[0.25em] h-[0.9em] w-[0.9em]" style={{ color: t.light }} strokeWidth={2.5} />}
            <Flag id={p.nation} label={p.nationName} className="mt-[0.3em] w-[1.3em] shrink-0" />
            <Crest id={p.club} src={p.badge} className="mt-[0.3em] h-[1.1em] w-[1.1em] shrink-0" />
          </div>
          <div className="h-[3.4em] w-[3.4em] shrink-0 overflow-hidden rounded-[0.6em] bg-black/15">
            {p.cutout ? (
              <img src={p.cutout} alt="" loading="lazy" decoding="async" draggable={false} className="h-full w-full object-cover object-top" />
            ) : (
              <PlayerSilhouette {...looksFor(p, clubOf(p.club))} rim={t.neon ? t.light : null} className="h-full w-full object-contain" />
            )}
          </div>
        </div>

        {/* name zone: one line, never breaks the card */}
        <div className="w-full truncate border-y border-current/20 py-[0.15em] text-center text-[0.8em] font-black uppercase">
          {p.name}
        </div>

        {/* stats zone: 6 stats, always inside the bottom rounding */}
        <div className="grid grid-cols-2 gap-x-[0.5em] gap-y-[0.2em] text-[0.58em] font-bold">
          {p.stats.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-[0.3em]">
              <span>{v}</span>
              <span className="truncate" style={{ color: sub }}>{k}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
