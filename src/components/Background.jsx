import { memo } from "react";
import { PitchLines } from "./FootballArt.jsx";

// Each screen gets its own pair of light blobs; switching screens crossfades between them.
// Colours are rgb channels so they can sit inside radial-gradient() with any alpha.
const TONES = {
  store: { a: "34 211 238", b: "168 85 247" }, // cyan + violet
  coins: { a: "251 191 36", b: "245 158 11" }, // warm gold
  arcade: { a: "25 245 166", b: "16 185 129" }, // stadium green
  sbc: { a: "25 245 166", b: "244 114 182" }, // brand + pink
  race: { a: "251 191 36", b: "244 63 94" }, // gold + crimson
  club: { a: "99 102 241", b: "34 211 238" }, // indigo + cyan
  account: { a: "25 245 166", b: "56 189 248" }, // brand + sky
};

// Fixed backdrop behind every screen.
// Everything that moves is a transform on its own layer, so the compositor animates it
// without repainting: two slow-drifting light blobs (48 s and 60 s cycles) and a pitch grid
// that shifts slightly with page scroll (CSS scroll-driven animation, static where the
// browser has no support). Grain is a static PNG tile, the vignette a static gradient.
// Memoised: balance and state updates in App never re-render this tree.
function Background({ view = "store" }) {
  const active = TONES[view] ? view : "store";
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-bg-0">
      {/* base: deep navy, a touch lighter at the top where the header sits */}
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_50%_-10%,rgb(var(--bg-2))_0%,rgb(var(--bg-0))_60%)]" />

      {/* light blobs, one pair per screen tone; only the visible pair runs its loop */}
      {Object.entries(TONES).map(([key, c]) => {
        const on = key === active;
        return (
          <div key={key} className={`absolute inset-0 ${on ? "" : "loop-paused"}`} style={{ opacity: on ? 1 : 0, transition: "opacity var(--dur-page) var(--ease-in-out)" }}>
            <div className="bg-blob bg-blob-a decor-loop left-[-18vw] top-[-28vh] h-[85vh] w-[85vh]"
              style={{ background: `radial-gradient(closest-side, rgb(${c.a} / .20), rgb(${c.a} / .07) 55%, transparent)` }} />
            <div className="bg-blob bg-blob-b decor-loop right-[-16vw] top-[18vh] h-[95vh] w-[95vh]"
              style={{ background: `radial-gradient(closest-side, rgb(${c.b} / .18), rgb(${c.b} / .06) 55%, transparent)` }} />
          </div>
        );
      })}

      {/* pitch grid: a fine 64 px grid plus faint pitch markings, masked to the centre */}
      <div className="bg-parallax absolute inset-x-0 top-0 h-[125vh] will-change-transform">
        <div className="absolute inset-0 opacity-[.5] [mask-image:radial-gradient(ellipse_75%_60%_at_50%_35%,#000_10%,transparent_75%)]"
          style={{
            backgroundImage: "linear-gradient(rgb(255 255 255 / .035) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / .035) 1px, transparent 1px)",
            backgroundSize: "64px 64px",
            backgroundPosition: "center top",
          }} />
        <PitchLines className="absolute inset-x-0 top-[6vh] h-[100vh] w-full opacity-[.05] [mask-image:radial-gradient(ellipse_70%_65%_at_50%_50%,#000_30%,transparent_80%)]" />
      </div>

      {/* top hairline under the header, grain and vignette: all static */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
      <div className="noise absolute inset-0 opacity-[.04]" />
      <div className="absolute inset-0 bg-[radial-gradient(130%_100%_at_50%_30%,transparent_55%,rgb(0_0_0/.65))]" />
    </div>
  );
}

export default memo(Background);
