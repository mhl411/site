import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PackBox from "./PackBox.jsx";
import useTilt from "./useTilt.js";
import Countdown from "./Countdown.jsx";
import BuyButtons from "./BuyButtons.jsx";

export default function PackCard({ pack, coins, points, onBuy, index }) {
  const { rx, ry, gx, gy, handlers } = useTilt();
  const [hover, setHover] = useState(false), [showOdds, setShowOdds] = useState(false);
  const t = pack.theme;
  return (
    <motion.article layout initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
      transition={{ duration: .6, delay: index * .07, ease: [.16, 1, .3, 1] }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[linear-gradient(180deg,rgba(26,33,51,.85),rgba(10,14,26,.92))] shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)]">
      <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${t.a}, ${t.b}, transparent)` }} />
      <div className="absolute left-1/2 top-0 h-56 w-[120%] -translate-x-1/2 opacity-70 transition-opacity duration-500 group-hover:opacity-100" style={{ background: `radial-gradient(50% 70% at 50% 0%, ${t.a}33, transparent)` }} />

      {/* stage */}
      <div className="relative flex h-[360px] cursor-pointer items-center justify-center [perspective:1100px]" {...handlers}
        onPointerEnter={() => setHover(true)} onPointerLeave={e => { handlers.onPointerLeave(e); setHover(false); }}>
        <div className="absolute bottom-6 left-1/2 h-6 w-48 -translate-x-1/2 rounded-[50%] bg-black/70 blur-md" />
        <div className="absolute bottom-4 left-1/2 h-2 w-56 -translate-x-1/2 rounded-[50%] blur-md" style={{ background: t.a, opacity: hover ? .7 : .35, transition: "opacity .4s" }} />
        <motion.div animate={{ y: hover ? -12 : 0, scale: hover ? 1.04 : 1 }} transition={{ type: "spring", stiffness: 220, damping: 18 }}>
          <PackBox pack={pack} rx={rx} ry={ry} gx={gx} gy={gy} hovered={hover} />
        </motion.div>
        <div className="absolute left-4 top-4 flex flex-col gap-1.5">
          <span className="w-fit rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-[.18em]" style={{ background: `${t.a}22`, color: t.a, boxShadow: `inset 0 0 0 1px ${t.a}55` }}>{pack.tier}</span>
          {pack.limit && <span className="w-fit rounded-md bg-white/5 px-2 py-1 text-[10px] font-semibold uppercase tracking-[.14em] text-slate-300">{pack.limit}</span>}
        </div>
        {pack.endsInH && <Countdown hours={pack.endsInH} className="absolute right-4 top-4 rounded-md bg-black/50 px-2 py-1 text-xs font-semibold text-rose-200 ring-1 ring-rose-300/30" />}
      </div>

      {/* info */}
      <div className="relative flex flex-1 flex-col gap-4 border-t border-white/[.06] p-5">
        <div>
          <h3 className="font-display text-[30px] font-bold uppercase leading-none tracking-wide">{pack.name}</h3>
          <p className="mt-2 text-[13.5px] leading-relaxed text-slate-400">{pack.blurb}</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[["Items", pack.items], ["Rare", pack.rare], ["Guaranteed", pack.guarantee]].map(([k, v]) => (
            <div key={k} className={`rounded-lg border border-white/[.07] bg-white/[.03] px-2.5 py-2 ${k === "Guaranteed" ? "col-span-3" : ""}`}>
              <div className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">{k}</div>
              <div className="font-display text-lg font-bold leading-tight" style={{ color: k === "Guaranteed" ? t.a : undefined }}>{v}</div>
            </div>
          ))}
        </div>
        <button onClick={() => setShowOdds(o => !o)} className="flex items-center justify-between text-xs font-semibold uppercase tracking-[.16em] text-slate-400 hover:text-slate-200">
          Pack odds <span className={`transition-transform ${showOdds ? "rotate-180" : ""}`}>▾</span>
        </button>
        <AnimatePresence initial={false}>
          {showOdds && (
            <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="-mt-2 space-y-1.5 overflow-hidden">
              {pack.odds.map(([k, v]) => (
                <li key={k} className="grid grid-cols-[1fr_90px_44px] items-center gap-2 text-xs text-slate-300">
                  <span>{k}</span>
                  <span className="h-1 overflow-hidden rounded bg-white/10"><motion.span initial={{ width: 0 }} animate={{ width: `${Math.max(3, v)}%` }} transition={{ duration: .8 }} className="block h-full rounded" style={{ background: t.a }} /></span>
                  <b className="text-right font-semibold">{v}%</b>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
        <div className="mt-auto"><BuyButtons pack={pack} coins={coins} points={points} onBuy={onBuy} /></div>
      </div>
    </motion.article>
  );
}
