import { motion } from "framer-motion";
import Modal from "./Modal.jsx";
import { CoinIcon, PointsIcon } from "./Icons.jsx";
import { fmt } from "../data.js";

const OPTIONS = [
  { kind: "coins", amount: 50000, tag: "" }, { kind: "coins", amount: 250000, tag: "Popular" }, { kind: "coins", amount: 1000000, tag: "Max" },
  { kind: "points", amount: 1000, tag: "" }, { kind: "points", amount: 5000, tag: "" }, { kind: "points", amount: 12000, tag: "Max" },
];

// Free top-up of demo currency.
export default function TopUpModal({ open, onClose, onTopUp, coins, points }) {
  return (
    <Modal open={open} onClose={onClose} accent="#fcd34d" width={620} label="Top up balance">
      <div className="p-6 sm:p-7">
        <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-slate-400">Simulator wallet</div>
        <h3 className="mt-1 font-display text-4xl font-black uppercase leading-none">Top up balance</h3>
        <p className="mt-2 text-sm text-slate-400">It's free. Coins and points here are demo currency and have no real value.</p>
        <div className="mt-4 flex gap-4 text-sm text-slate-300">
          <span className="flex items-center gap-1.5"><CoinIcon className="h-5 w-5" /><b className="font-display text-lg text-amber-200">{fmt(coins)}</b></span>
          <span className="flex items-center gap-1.5"><PointsIcon className="h-5 w-5" /><b className="font-display text-lg text-sky-200">{fmt(points)}</b></span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {OPTIONS.map((o, i) => {
            const c = o.kind === "coins";
            return (
              <motion.button key={i} onClick={() => onTopUp(o.kind, o.amount)} whileHover={{ y: -4 }} whileTap={{ scale: .96 }}
                initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .04, type: "spring", stiffness: 300, damping: 24 }}
                className={`relative flex flex-col items-center gap-2 overflow-hidden rounded-xl border px-3 pb-3 pt-5 ${c ? "border-amber-300/25 bg-amber-300/[.06] hover:border-amber-300/60" : "border-sky-300/25 bg-sky-300/[.06] hover:border-sky-300/60"}`}>
                {o.tag && <span className={`absolute right-2 top-2 rounded px-1.5 text-[9px] font-bold uppercase tracking-wider ${c ? "bg-amber-300 text-black" : "bg-sky-300 text-black"}`}>{o.tag}</span>}
                {c ? <CoinIcon className="h-10 w-10 drop-shadow-[0_0_12px_rgba(252,211,77,.6)]" /> : <PointsIcon className="h-10 w-10 drop-shadow-[0_0_12px_rgba(56,189,248,.6)]" />}
                <div className={`font-display text-2xl font-bold tabular-nums ${c ? "text-amber-100" : "text-sky-100"}`}>+{fmt(o.amount)}</div>
                <div className="w-full rounded-lg bg-white/10 py-1.5 text-xs font-bold uppercase tracking-[.2em] text-white">Free</div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
