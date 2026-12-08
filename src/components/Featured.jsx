import { useRef } from "react";
import { motion } from "framer-motion";
import PackVisual from "./PackVisual.jsx";
import useTilt from "./useTilt.js";
import PackActions, { PackTimer } from "./PackActions.jsx";
import { ShieldCheck } from "lucide-react";
import { Badge } from "../ui/index.js";
import { PackStageScene, Plinth } from "./Scenes.jsx";
import { OddsButton, PackFact, PackHook } from "./PackCard.jsx";
import { useMedia } from "../ui/index.js";
import { ease, spring, usePauseOffscreen } from "../motion.js";

// Featured promo hero: one slide of the promo carousel at the top of the store.
//
// Motion budget, in order of appearance:
// 1. the section fades up (0.6 s), the title words rise one after another (80 ms apart);
// 2. the stage behind the pack is a static picture (Scenes.jsx: floodlit pitch, trophy, ball);
// 3. after that only CSS loops run: the pack floats, the ball bobs (both .decor-loop,
//    off in low-performance mode, paused while the hero is off screen).
// The pack tilts toward the mouse; on touch it stays in its resting pose.
// Phones show the pack first, then the copy and the buy buttons.
export default function Featured({ pack, coins, points, buys, previews, now, onBuy, onOdds, onTopUp, onPreview }) {
  const { rx, ry, gx, gy, handlers } = useTilt({ baseY: -22, max: 14 });
  const ref = useRef(null);
  usePauseOffscreen(ref);
  const sm = useMedia("(min-width: 640px)");
  const t = pack.theme;
  const words = pack.name.split(" ");

  return (
    <motion.section
      ref={ref}
      aria-labelledby="featured-title"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: ease.out }}
      className="hero-frame relative isolate grid min-w-0 overflow-hidden rounded-panel bg-bg-1/80 shadow-e3 md:grid-cols-[1.1fr_.9fr]"
      style={{ "--n1": t.a, "--n2": t.b }}
    >
      {/* light: dark wash on the copy side, the pack's colour behind the pack, a faint hex pattern */}
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgb(5_7_15/.2),rgb(5_7_15/.9)_55%)] md:bg-[linear-gradient(100deg,rgb(5_7_15/.95)_35%,rgb(5_7_15/.35))]" />
      <div aria-hidden="true" className="absolute left-1/2 top-[22%] h-[120%] w-[140%] -translate-x-1/2 -translate-y-1/2 md:left-auto md:right-[-10%] md:top-1/2 md:h-[140%] md:w-[70%] md:translate-x-0"
        style={{ background: `radial-gradient(closest-side, ${t.b}50, ${t.a}1f 50%, transparent)` }} />
      <div aria-hidden="true" className="hex-bg absolute inset-0 opacity-40 [mask-image:linear-gradient(180deg,#000,transparent_60%)] md:[mask-image:linear-gradient(90deg,transparent,#000)]" />

      {/* copy */}
      <div className="relative z-10 order-2 flex min-w-0 flex-col justify-center gap-4 p-5 pt-0 sm:p-8 md:order-1 md:p-9">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-6 items-center gap-1.5 rounded-md px-2 text-label font-semibold uppercase tracking-label ring-1 ring-inset"
            style={{ background: `${t.a}1a`, color: t.a, "--tw-ring-color": `${t.a}55` }}>
            <span className="relative inline-flex h-1.5 w-1.5">
              <span className="decor-loop absolute inset-0 animate-glow rounded-full opacity-60" style={{ background: t.a }} />
              <span className="relative h-1.5 w-1.5 rounded-full" style={{ background: t.a }} />
            </span>
            Live promo
          </span>
          <PackTimer pack={pack} buys={buys} now={now} />
          {pack.clubOnly && <Badge tone="neutral" icon={<ShieldCheck />}>Club only</Badge>}
        </div>

        <h1 id="featured-title" className="font-display text-[clamp(2.4rem,5vw,4.25rem)] font-black uppercase italic leading-[.88] tracking-[-.01em] text-fg-1">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[.06em] pr-[.08em] align-top">
              <motion.span className="inline-block" initial={{ y: "105%" }} animate={{ y: 0 }}
                transition={{ delay: 0.15 + i * 0.08, duration: 0.7, ease: ease.out }}
                style={i === 1 ? { backgroundImage: `linear-gradient(90deg, ${t.a}, ${t.b})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : undefined}>
                {w}
              </motion.span>
              {i < words.length - 1 && " "}
            </span>
          ))}
        </h1>

        <PackHook pack={pack} className="w-fit" />

        <p className="max-w-prose text-body text-fg-2">{pack.blurb}</p>

        <div className="grid max-w-md grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_2fr]">
          <PackFact label="Players" value={pack.items} />
          <PackFact label="Rare" value={pack.rare} />
          <PackFact label="Guaranteed" value={pack.guarantee} accent={t.a} className="col-span-2 sm:col-span-1" />
        </div>

        <div className="max-w-sm space-y-2.5">
          <OddsButton onClick={() => onOdds(pack)} color={t.a} />
          <PackActions pack={pack} coins={coins} points={points} buys={buys} previews={previews} now={now} onBuy={onBuy} onTopUp={onTopUp} onPreview={onPreview} />
        </div>
      </div>

      {/* stage */}
      <div className="relative z-10 order-1 flex min-h-[280px] min-w-0 items-center justify-center pt-4 [perspective:1200px] sm:min-h-[320px] sm:pt-0 md:order-2" {...handlers}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(180deg,#000_70%,transparent)] md:[mask-image:linear-gradient(90deg,transparent,#000_22%)]">
          <PackStageScene className="h-full w-full" tint={t.a} />
        </div>

        <div className="relative flex flex-col items-center">
        <div className="decor-loop animate-float">
          <PackVisual pack={pack} w={sm ? 180 : 150} rx={rx} ry={ry} gx={gx} gy={gy} hovered />
        </div>
        <Plinth tint={t.a} className="-mt-3 w-[230px] sm:w-[260px]" />
        </div>
      </div>
    </motion.section>
  );
}
