import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeftRight, ClipboardList, Gift, RotateCcw, Check, X, Loader2, Eye } from "lucide-react";
import { CoinIcon, PointsIcon } from "./Icons.jsx";
import { fmt, fmtShort } from "../data.js";
import { stageIndex, STAGES, isCancelled, statusOf } from "../orders.js";
import { useNow } from "./Orders.jsx";
import { ease, spring } from "../motion.js";
import { getLang } from "../i18n.js";

// Coin Center: one widget for everything done with the portal's demo currency.
//   Tab 1 "Exchange & top up": free demo top-up (onDemoTopUp) + the points → coins calculator.
//   Tab 2 "My orders": every order with its status, one-click repeat and open tracker.
//     An order cancelled in the Admin panel refunds its points (and bonus coins) automatically.
const TABS = [
  { id: "exchange", label: "Exchange & top up", sub: "Points → coins, free demo top-up", icon: ArrowLeftRight },
  { id: "orders", label: "My orders", sub: "Statuses, repeat in one click", icon: ClipboardList },
];
const TOPUPS = [
  { kind: "points", amount: 1000 }, { kind: "points", amount: 5000 }, { kind: "points", amount: 12000 },
  { kind: "coins", amount: 100000 }, { kind: "coins", amount: 500000 }, { kind: "coins", amount: 1000000 },
];

export default function CoinCenter({ tab, setTab, orders, coins, points, onDemoTopUp, onOpen, onRepeat, onClear, children, below }) {
  const [dir, setDir] = useState(1);
  const go = id => { setDir(id === "orders" ? 1 : -1); setTab(id); };
  const active = orders.filter(o => !o.credited && statusOf(o) !== "cancelled" && statusOf(o) !== "completed").length;
  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Coin Center" className="relative grid grid-cols-2 gap-1.5 rounded-[18px] border border-line bg-bg-1/80 p-1.5 shadow-e2">
        {TABS.map(x => {
          const on = tab === x.id;
          return (
            <button key={x.id} type="button" role="tab" aria-selected={on} onClick={() => go(x.id)}
              className={`relative flex items-center gap-3 rounded-[14px] px-3 py-3 text-left transition-colors sm:px-5 sm:py-4 ${on ? "text-bg-0" : "text-fg-2 hover:text-fg-1"}`}>
              {on && <motion.span layoutId="coin-center-tab" transition={spring.snappy} className="absolute inset-0 rounded-[14px] bg-brand-fill shadow-[0_0_30px_-8px_rgb(var(--brand)/.9)]" />}
              <span className={`relative grid h-10 w-10 shrink-0 place-items-center rounded-[12px] ${on ? "bg-bg-0/15" : "bg-white/[.05]"}`}><x.icon className="h-5 w-5" /></span>
              <span className="relative min-w-0">
                <span className="block font-display text-[15px] font-black uppercase italic leading-tight sm:text-[18px]">{x.label}</span>
                <span className={`hidden text-[12px] sm:block ${on ? "text-bg-0/70" : "text-fg-3"}`}>{x.sub}</span>
              </span>
              {x.id === "orders" && active > 0 && <span className="relative ml-auto grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1.5 text-[11px] font-black text-bg-0">{active}</span>}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div key={tab} custom={dir} initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.25, ease: ease.out }}>
          {tab === "exchange" ? (
            <div className="space-y-5">
              <TopUpStrip coins={coins} points={points} onDemoTopUp={onDemoTopUp} />
              {children}
              {below}
            </div>
          ) : <OrdersTable orders={orders} onOpen={onOpen} onRepeat={onRepeat} onClear={onClear} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// Free demo top-up, inline (no payment methods: the currency has no real value).
function TopUpStrip({ coins, points, onDemoTopUp }) {
  const [kind, setKind] = useState("points");
  return (
    <section className="rounded-panel border border-line bg-bg-1/80 p-4 shadow-e2 sm:p-5" aria-labelledby="topup-title">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="topup-title" className="flex items-center gap-2 font-display text-[1.15rem] font-black uppercase italic text-fg-1"><Gift className="h-5 w-5 text-gold" />Free demo top-up</h2>
        <div role="radiogroup" aria-label="Currency" className="flex gap-1 rounded-[10px] border border-line bg-bg-0/50 p-1">
          {[["points", "Points", PointsIcon], ["coins", "Coins", CoinIcon]].map(([id, l, I]) => (
            <button key={id} type="button" role="radio" aria-checked={kind === id} onClick={() => setKind(id)}
              className={`flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[13px] font-semibold ${kind === id ? "bg-white/10 text-fg-1" : "text-fg-3 hover:text-fg-1"}`}><I className="h-4 w-4" />{l}</button>
          ))}
        </div>
        <span className="ml-auto flex items-center gap-3 text-[13px] text-fg-3">
          <span className="flex items-center gap-1"><PointsIcon className="h-4 w-4" /><span className="num text-fg-1">{fmt(points)}</span></span>
          <span className="flex items-center gap-1"><CoinIcon className="h-4 w-4" /><span className="num text-fg-1">{fmt(coins)}</span></span>
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {TOPUPS.filter(o => o.kind === kind).map(o => (
          <motion.button key={o.kind + o.amount} type="button" onClick={() => onDemoTopUp(o.kind, o.amount)} whileTap={{ scale: 0.96 }}
            className={`flex items-center justify-center gap-2 rounded-[12px] border py-3 font-display text-[1.15rem] font-black transition-colors ${o.kind === "coins" ? "border-gold/30 bg-gold/[.06] text-gold hover:border-gold/60" : "border-info/30 bg-info/[.06] text-info hover:border-info/60"}`}>
            {o.kind === "coins" ? <CoinIcon className="h-5 w-5" /> : <PointsIcon className="h-5 w-5" />}+{fmtShort(o.amount)}
          </motion.button>
        ))}
      </div>
      <p className="mt-2 text-[11.5px] text-fg-3">Free and unlimited. Points and coins are demo currency with no real value: they can't be bought, sold or withdrawn.</p>
    </section>
  );
}

const LABEL = { pending: "Pending", processing: "Processing", completed: "Completed", cancelled: "Cancelled" };
function OrdersTable({ orders, onOpen, onRepeat, onClear }) {
  const live = orders.some(o => !o.credited && !isCancelled(o));
  const now = useNow(live, 500);
  const date = d => new Date(d).toLocaleString(getLang(), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const st = o => (isCancelled(o) ? "cancelled" : o.credited || stageIndex(o, now) === STAGES.length - 1 ? "completed" : o.status === "pending" ? "pending" : "processing");
  return (
    <section className="rounded-panel border border-line bg-bg-1/80 p-4 shadow-e2 sm:p-6" aria-labelledby="ord-all">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="ord-all" className="font-display text-[1.4rem] font-black uppercase italic text-fg-1">My orders</h2>
        <span className="text-[12.5px] text-fg-3">{`${orders.length} total`}</span>
        {orders.some(o => o.credited || isCancelled(o)) && <button type="button" onClick={onClear} className="ml-auto flex items-center gap-1.5 rounded-[10px] border border-line px-3 py-1.5 text-[12.5px] font-semibold text-fg-3 hover:text-fg-1"><X className="h-3.5 w-3.5" />Clear finished</button>}
      </div>
      {!orders.length ? <p className="mt-6 rounded-[12px] border border-dashed border-line-strong p-8 text-center text-small text-fg-3">No orders yet. Create one in "Exchange & top up".</p> : (
        <div className="-mx-2 mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-[13.5px]">
            <thead><tr className="text-left text-[11px] uppercase tracking-[.16em] text-fg-3">{["Order", "Date", "Platform", "Coins", "Price", "Status", ""].map(h => <th key={h} className="px-2 pb-2 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              <AnimatePresence initial={false}>
                {orders.map(o => { const s = st(o); return (
                  <motion.tr key={o.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="border-t border-line/70">
                    <td className="px-2 py-2.5 font-mono text-[12px] text-fg-1">{o.id}</td>
                    <td className="px-2 py-2.5 text-fg-3">{date(o.created)}</td>
                    <td className="px-2 py-2.5 text-fg-2">{o.platform}</td>
                    <td className="num px-2 py-2.5 font-semibold text-gold">{fmt(o.total)}</td>
                    <td className="num px-2 py-2.5 text-fg-2">{`${fmt(o.price)} pts`}</td>
                    <td className="px-2 py-2.5">
                      <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11.5px] font-bold ${s === "cancelled" ? "bg-danger/15 text-danger" : s === "completed" ? "bg-emerald/15 text-emerald" : s === "pending" ? "bg-gold/15 text-gold" : "bg-info/15 text-info"}`}>
                        {s === "cancelled" ? <X className="h-3 w-3" /> : s === "completed" ? <Check className="h-3 w-3" /> : <Loader2 className="h-3 w-3 animate-spin" />}{LABEL[s]}
                      </span>
                      {s === "cancelled" && o.refunded && <div className="mt-0.5 text-[11px] text-fg-3">{`Refunded: ${fmt(o.price)} pts`}</div>}
                    </td>
                    <td className="whitespace-nowrap px-2 py-2.5 text-right">
                      <button type="button" onClick={() => onOpen(o.id)} aria-label={`Track ${o.id}`} className="mr-1 inline-grid h-8 w-8 place-items-center rounded-lg border border-line text-fg-3 hover:text-fg-1"><Eye className="h-4 w-4" /></button>
                      {onRepeat && <button type="button" onClick={() => onRepeat(o)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-2.5 text-[12px] font-semibold text-fg-2 hover:bg-white/5"><RotateCcw className="h-3.5 w-3.5" />Repeat</button>}
                    </td>
                  </motion.tr>
                ); })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-[11.5px] text-fg-3">An order the Z1-FUT team cancels gives back its points (and any bonus coins used) to your balance automatically.</p>
    </section>
  );
}
