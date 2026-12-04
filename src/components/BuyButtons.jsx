import { motion } from "framer-motion";
import { CoinIcon, PointsIcon } from "./Icons.jsx";
import { fmt } from "../data.js";

export default function BuyButtons({ pack, coins, points, onBuy, onTopUp, big = false }) {
  const canC = coins >= pack.coins, canP = points >= pack.points;
  const base = `relative flex flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl font-display font-bold tracking-wide transition ${big ? "h-14 px-7 text-2xl" : "h-12 text-xl"}`;
  return (
    <div className="flex w-full gap-2">
      <motion.button whileTap={{ scale: .96 }} onClick={() => (canC ? onBuy(pack, "coins") : onTopUp?.())} title={canC ? "" : "Not enough coins. Top up for free."}
        className={`${base} ${canC ? "bg-gradient-to-b from-amber-200 via-amber-300 to-amber-500 text-amber-950 shadow-[0_8px_24px_-10px_rgba(252,211,77,.9),inset_0_1px_0_rgba(255,255,255,.7)] hover:brightness-110" : "border border-dashed border-amber-300/40 bg-amber-300/[.05] text-amber-200/80 hover:bg-amber-300/10"}`}>
        {canC && <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/60 to-transparent" />}
        <CoinIcon className="relative h-6 w-6" />
        {canC ? <span className="relative">{fmt(pack.coins)}</span> : <span className="relative flex flex-col items-start leading-none"><span className="text-[10px] font-semibold uppercase tracking-[.16em] text-amber-200/60">{fmt(pack.coins)}</span><span className="text-base uppercase tracking-wider">Top up</span></span>}
      </motion.button>
      <motion.button whileTap={canP ? { scale: .96 } : {}} disabled={!canP} onClick={() => onBuy(pack, "points")}
        className={`${base} max-w-[46%] border ${canP ? "border-sky-300/40 bg-sky-400/10 text-sky-100 hover:bg-sky-400/20" : "cursor-not-allowed border-white/5 bg-white/5 text-slate-500"}`}>
        <PointsIcon className="h-6 w-6" /><span>{fmt(pack.points)}</span>
      </motion.button>
    </div>
  );
}
