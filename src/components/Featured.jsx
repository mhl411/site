import { motion } from "framer-motion";
import PackVisual from "./PackVisual.jsx";
import useTilt from "./useTilt.js";
import Countdown from "./Countdown.jsx";
import BuyButtons from "./BuyButtons.jsx";
import { Trophy, Ball } from "./FootballArt.jsx";
import { OddsButton } from "./PackCard.jsx";

export default function Featured({ pack, coins, points, onBuy, onOdds, onTopUp }) {
  const { rx, ry, gx, gy, handlers } = useTilt({ baseY: -22, max: 14 });
  const t = pack.theme;
  return (
    <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .8, ease: [.16, 1, .3, 1] }}
      className="neon-border relative grid overflow-hidden rounded-3xl border border-white/10 bg-ink-900/80 md:grid-cols-[1.15fr_.85fr]" style={{ "--n1": t.a, "--n2": t.b }}>
      <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(5,7,15,.95)_35%,rgba(5,7,15,.4))]" />
      <div className="absolute right-[-10%] top-1/2 h-[140%] w-[70%] -translate-y-1/2" style={{ background: `radial-gradient(closest-side, ${t.b}55, ${t.a}22 50%, transparent)` }} />
      <div className="absolute right-0 top-0 h-full w-1/2 animate-spin-slower opacity-40" style={{ background: `repeating-conic-gradient(from 0deg at 70% 50%, ${t.a}33 0 4deg, transparent 4deg 14deg)`, maskImage: "radial-gradient(circle at 70% 50%, #000, transparent 60%)" }} />
      <div className="hex-bg absolute inset-0 opacity-50 [mask-image:linear-gradient(90deg,transparent,#000)]" />

      <div className="relative z-10 flex flex-col justify-center gap-5 p-7 sm:p-12">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-2 rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-[.2em]" style={{ background: `${t.a}1f`, color: t.a, boxShadow: `inset 0 0 0 1px ${t.a}66` }}>
            <span className="h-1.5 w-1.5 animate-glow rounded-full" style={{ background: t.a, boxShadow: `0 0 8px ${t.a}` }} />Live promo
          </span>
          <Countdown hours={pack.endsInH} className="text-sm font-semibold text-rose-200" />
        </div>
        <h1 className="font-display text-[clamp(48px,6.6vw,92px)] font-black uppercase italic leading-[.88] tracking-tight">
          {pack.name.split(" ").map((w, i) => (
            <motion.span key={i} className="mr-3 inline-block" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: .15 + i * .08, duration: .7, ease: [.16, 1, .3, 1] }}
              style={i === 1 ? { backgroundImage: `linear-gradient(90deg, ${t.a}, ${t.b})`, WebkitBackgroundClip: "text", color: "transparent" } : {}}>{w}</motion.span>
          ))}
        </h1>
        <p className="max-w-[46ch] text-[15.5px] leading-relaxed text-slate-300">{pack.blurb}</p>
        <div className="flex flex-wrap gap-6">
          {[["Items", pack.items], ["Rare", pack.rare], ["Guaranteed", pack.guarantee]].map(([k, v]) => (
            <div key={k}><div className="text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500">{k}</div><div className="font-display text-2xl font-bold" style={{ color: k === "Guaranteed" ? t.a : undefined }}>{v}</div></div>
          ))}
        </div>
        <div className="max-w-md space-y-3"><BuyButtons pack={pack} coins={coins} points={points} onBuy={onBuy} onTopUp={onTopUp} big /><OddsButton onClick={() => onOdds(pack)} color={t.a} /></div>
      </div>

      <div className="relative z-10 flex min-h-[420px] items-center justify-center [perspective:1200px]" {...handlers}>
        <motion.div className="pointer-events-none absolute bottom-6 left-[4%] w-24 sm:w-28" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: .5, type: "spring", stiffness: 120, damping: 14 }}>
          <Trophy className="w-full drop-shadow-[0_10px_20px_rgba(0,0,0,.6)]" />
        </motion.div>
        <motion.div className="pointer-events-none absolute bottom-8 right-[6%] w-16 sm:w-20" initial={{ x: 120, rotate: 0, opacity: 0 }} animate={{ x: 0, rotate: -360, opacity: 1 }} transition={{ delay: .6, duration: 1.4, ease: [.2, .8, .3, 1] }}>
          <motion.div animate={{ y: [0, -18, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut", delay: 2 }}><Ball className="w-full" /></motion.div>
        </motion.div>
        <div className="absolute bottom-10 h-8 w-64 rounded-[50%] bg-black/70 blur-lg" />
        <div className="absolute bottom-8 h-3 w-72 rounded-[50%] blur-lg" style={{ background: t.a, opacity: .6 }} />
        <motion.div animate={{ y: [0, -14, 0] }} transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
          <PackVisual pack={pack} w={250} rx={rx} ry={ry} gx={gx} gy={gy} hovered />
        </motion.div>
      </div>
    </motion.section>
  );
}
