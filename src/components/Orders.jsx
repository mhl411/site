import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, ClipboardList, Copy, BellRing, X } from "lucide-react";
import Modal from "./Modal.jsx";
import { PointsIcon } from "./Icons.jsx";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import { fmt } from "../data.js";
import { STAGES, stageIndex, stageTime, progress } from "../orders.js";

export function useNow(active, ms = 200) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { if (!active) return; const i = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(i); }, [active, ms]);
  return now;
}
const time = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

// Vertical status stepper for one order.
export function Tracker({ order, now }) {
  const cur = stageIndex(order, now);
  return (
    <ol className="relative space-y-4">
      <div className="absolute bottom-3 left-[15px] top-3 w-[2px] bg-white/[.07]" />
      <motion.div className="absolute left-[15px] top-3 w-[2px] origin-top bg-[#10B981] shadow-[0_0_10px_#10B981]" style={{ height: "calc(100% - 24px)" }}
        animate={{ scaleY: cur / (STAGES.length - 1) }} transition={{ type: "spring", stiffness: 120, damping: 20 }} />
      {STAGES.map((st, i) => {
        const done = i < cur || (i === cur && i === STAGES.length - 1), active = i === cur && !done;
        return (
          <li key={st.id} className="relative flex items-start gap-3">
            <motion.span animate={{ scale: active ? [1, 1.12, 1] : 1 }} transition={{ repeat: active ? Infinity : 0, duration: 1.2 }}
              className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 ${done ? "border-[#10B981] bg-[#10B981] text-black" : active ? "border-[#F59E0B] bg-[#0B0E14] text-[#F59E0B]" : "border-white/15 bg-[#0B0E14] text-slate-600"}`}>
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : active ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="text-xs font-bold">{i + 1}</span>}
            </motion.span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className={`font-semibold ${i > cur ? "text-slate-500" : ""}`}>{st.label}</span>
                {i <= cur && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-[11px] tabular-nums text-slate-500">{time(stageTime(order, i))}</motion.span>}
              </div>
              <div className="text-xs text-slate-500">{st.note}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Review step, then live tracking of the same order.
export function OrderModal({ draft, order, onConfirm, onClose, points }) {
  const now = useNow(!!order);
  const open = !!(draft || order);
  const o = order || draft;
  const cur = order ? stageIndex(order, now) : -1, finished = order && cur === STAGES.length - 1;
  const [copied, setCopied] = useState(false);
  const rows = o ? [
    ["Platform", o.platform], ["Delivery", o.modeLabel], ["Coins", fmt(o.coins)], ["Bonus", o.bonus ? `+${fmt(o.bonus)} (+${o.bonusPct}%)` : "—"], ...(o.wheelBonus ? [["Wheel bonus", `+${fmt(o.wheelBonus)}`]] : []),
    ...(o.vipDiscount ? [[o.discountLabel || "VIP discount", `−${fmt(o.vipDiscount)} pts`]] : []),
    ...(o.promo ? [["Promo " + o.promo, `−${fmt(o.discount)} pts`]] : []),
  ] : [];
  return (
    <Modal open={open} onClose={onClose} accent={finished ? "#10B981" : "#F59E0B"} width={520} label="Order summary">
      {o && (
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.3em] text-slate-400"><ClipboardList className="h-4 w-4" />{order ? "Order tracking" : "Review your order"}</div>
          <div className="mt-1 flex items-center gap-3">
            <h3 className="font-display text-4xl font-black tracking-wide">{o.id}</h3>
            <button onClick={() => { navigator.clipboard?.writeText(o.id); setCopied(true); setTimeout(() => setCopied(false), 1200); }} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Copy order ID">
              {copied ? <Check className="h-4 w-4 text-[#10B981]" /> : <Copy className="h-4 w-4" />}
            </button>
            {order && <span className={`ml-auto rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-wider ${finished ? "bg-[#10B981] text-black" : "bg-[#F59E0B]/15 text-[#F59E0B]"}`}>{STAGES[cur].label}</span>}
          </div>

          <AnimatePresence mode="wait">
            {!order ? (
              <motion.div key="review" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                <dl className="mt-5 space-y-2 rounded-xl border border-white/[.06] bg-[#0B0E14]/70 p-4 text-sm">
                  {rows.map(([a, b]) => <div key={a} className="flex justify-between gap-3"><dt className="text-slate-400">{a}</dt><dd className={`text-right font-semibold ${a.startsWith("Promo") ? "text-[#10B981]" : ""}`}>{b}</dd></div>)}
                  <div className="my-2 h-px bg-white/[.07]" />
                  <div className="flex items-center justify-between"><dt className="text-slate-400">You get</dt><dd className="flex items-center gap-1.5 font-display text-2xl font-black text-[#F59E0B]"><GoldCoinIcon className="h-6 w-6" />{fmt(o.total)}</dd></div>
                  <div className="flex items-center justify-between"><dt className="text-slate-400">You pay</dt><dd className="flex items-center gap-1.5 font-display text-2xl font-black"><PointsIcon className="h-5 w-5" />{fmt(o.price)}</dd></div>
                  <div className="flex justify-between text-xs text-slate-500"><span>Estimated delivery {o.eta}</span><span>Balance after {fmt(points - o.price)} pts</span></div>
                </dl>
                <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#10B981]/[.07] p-3 text-xs leading-relaxed text-slate-300 ring-1 ring-[#10B981]/20">
                  <BellRing className="mt-px h-4 w-4 shrink-0 text-[#10B981]" />Status updates appear right here and as notifications on the page. No contact details needed.
                </div>
                <div className="mt-5 flex gap-3">
                  <button onClick={onClose} className="flex-1 rounded-xl border border-white/10 py-3 font-semibold text-slate-300 hover:bg-white/5">Cancel</button>
                  <motion.button whileTap={{ scale: .97 }} onClick={onConfirm} className="relative flex-[2] overflow-hidden rounded-xl bg-[#10B981] py-3 font-display text-lg font-bold uppercase tracking-[.14em] text-black shadow-[0_12px_36px_-12px_#10B981] hover:brightness-110">
                    <span className="absolute inset-y-0 left-0 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/50 to-transparent" /><span className="relative">Confirm order</span>
                  </motion.button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="track" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-5">
                <div className="mb-5 h-2 overflow-hidden rounded-full bg-white/[.07]">
                  <motion.div className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#10B981]" animate={{ width: `${progress(order, now) * 100}%` }} transition={{ ease: "linear", duration: .2 }} />
                </div>
                <Tracker order={order} now={now} />
                <AnimatePresence>
                  {finished && (
                    <motion.div initial={{ opacity: 0, scale: .9 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}
                      className="relative mt-5 flex items-center gap-3 overflow-hidden rounded-xl bg-[#10B981]/10 p-4 ring-1 ring-[#10B981]/40">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-[#10B981] shadow-[0_0_24px_#10B981]"><Check className="h-5 w-5 text-black" strokeWidth={3} /></span>
                      <div><div className="font-display text-2xl font-black text-[#F59E0B]">+{fmt(order.total)}</div><div className="text-xs text-slate-300">coins added to your wallet</div></div>
                      {Array.from({ length: 10 }, (_, i) => (
                        <motion.span key={i} className="absolute left-8 top-1/2 h-2 w-2 rounded-full bg-[#F59E0B]" initial={{ x: 0, y: 0, opacity: 1 }}
                          animate={{ x: 60 + i * 28, y: (i % 2 ? -1 : 1) * (10 + i * 3), opacity: 0 }} transition={{ duration: .9, ease: "easeOut" }} />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
                <button onClick={onClose} className="mt-5 w-full rounded-xl border border-white/10 py-3 font-semibold text-slate-300 hover:bg-white/5">{finished ? "Close" : "Hide · keeps running in My orders"}</button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </Modal>
  );
}

// Compact list of recent orders with live status.
export function OrdersPanel({ orders, onOpen, onClear }) {
  const active = orders.some(o => stageIndex(o) < STAGES.length - 1);
  const now = useNow(active, 300);
  return (
    <section className="rounded-2xl border border-white/[.06] bg-[#151A23] p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <ClipboardList className="h-5 w-5 text-[#F59E0B]" />
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">My orders</h3>
        {orders.length > 0 && <button onClick={onClear} className="ml-auto flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300"><X className="h-3.5 w-3.5" />Clear finished</button>}
      </div>
      {orders.length ? (
        <ul className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {orders.slice(0, 6).map(o => {
              const i = stageIndex(o, now), fin = i === STAGES.length - 1;
              return (
                <motion.li key={o.id} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }}>
                  <button onClick={() => onOpen(o.id)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 rounded-xl border border-white/[.05] bg-[#0B0E14]/70 px-3 py-2.5 text-left transition hover:border-white/15">
                    <span className={`grid h-9 w-9 place-items-center rounded-lg ${fin ? "bg-[#10B981]/15 text-[#10B981]" : "bg-[#F59E0B]/15 text-[#F59E0B]"}`}>{fin ? <Check className="h-4 w-4" strokeWidth={3} /> : <Loader2 className="h-4 w-4 animate-spin" />}</span>
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-2"><b className="font-display text-lg tracking-wide">{o.id}</b><span className="truncate text-xs text-slate-500">{o.platform}</span></span>
                      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/[.07]"><span className="block h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#10B981] transition-[width] duration-300" style={{ width: `${progress(o, now) * 100}%` }} /></span>
                    </span>
                    <span className="text-right">
                      <span className="block font-semibold text-[#F59E0B]">+{fmt(o.total)}</span>
                      <span className={`block text-[11px] font-semibold uppercase tracking-wider ${fin ? "text-[#10B981]" : "text-slate-400"}`}>{STAGES[i].label}</span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">No orders yet. Create one with the calculator above and track it here.</p>}
    </section>
  );
}
