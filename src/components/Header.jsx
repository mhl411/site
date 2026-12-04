import { motion, AnimatePresence } from "framer-motion";
import { CoinIcon, PointsIcon, ClubIcon, StoreIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { Coins, Gamepad2 } from "lucide-react";

function Currency({ icon, value, label, onAdd, tint }) {
  return (
    <div className={`group flex items-center gap-2.5 rounded-xl border border-white/10 bg-ink-900/80 py-1.5 pl-2.5 pr-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,.06)]`}>
      {icon}
      <div className="leading-none">
        <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400">{label}</div>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div key={value} initial={{ y: -10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }}
            className={`font-display text-[22px] font-bold tabular-nums ${tint}`}>{fmt(value)}</motion.div>
        </AnimatePresence>
      </div>
      <button onClick={onAdd} aria-label="Top up balance" title="Top up balance (free)"
        className="ml-1 grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-lg font-bold text-slate-300 transition hover:bg-neon-mint hover:text-ink-950">+</button>
    </div>
  );
}

export default function Header({ view, setView, coins, points, clubCount, packCount, onTopUp, account }) {
  const nav = [
    { id: "store", label: "Store", icon: <StoreIcon /> },
    { id: "coins", label: "Coin Shop", icon: <Coins className="h-[18px] w-[18px]" /> },
    { id: "arcade", label: "Arcade", icon: <Gamepad2 className="h-[18px] w-[18px]" /> },
    { id: "club", label: "Club", icon: <ClubIcon />, badge: clubCount + packCount },
  ];
  return (
    <header className="relative top-0 z-30 sm:sticky border-b border-white/[.07] bg-ink-950/95">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-8">
        <div className="flex w-full items-center gap-3 sm:w-auto">
          <div className="relative grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-neon-mint via-cyan-400 to-violet-500 shadow-[0_0_24px_-4px_rgba(34,211,238,.7)]">
            <span className="font-display text-2xl font-black italic text-ink-950">P</span>
          </div>
          <div className="leading-none">
            <div className="font-display text-[26px] font-bold tracking-[.12em]">PITCH<span className="text-neon-mint">PULL</span></div>
            <div className="text-[10px] font-semibold uppercase tracking-[.25em] text-slate-500">Ultimate Store</div>
          </div>
          <div className="ml-auto sm:hidden">{account}</div>
        </div>

        <nav className="order-3 flex w-full gap-1 rounded-xl border border-white/10 bg-white/[.03] p-1 sm:order-none sm:ml-6 sm:w-auto">
          {nav.map(n => (
            <button key={n.id} onClick={() => setView(n.id)}
              className={`relative flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-1.5 py-2.5 text-[13px] font-semibold sm:px-5 sm:text-sm transition-colors sm:flex-none ${view === n.id ? "text-white" : "text-slate-400 hover:text-slate-200"}`}>
              {view === n.id && (
                <motion.span layoutId="navPill" className="absolute inset-0 rounded-lg border border-white/15 bg-gradient-to-b from-white/[.14] to-white/[.04] shadow-[0_0_20px_-6px_rgba(25,245,166,.6)]"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }} />
              )}
              <span className="relative flex items-center gap-1.5 sm:gap-2"><span className="hidden min-[420px]:inline-flex">{n.icon}</span>{n.label}
                {n.badge > 0 && <span className="rounded-md bg-neon-mint/15 px-1.5 text-xs text-neon-mint">{n.badge}</span>}</span>
            </button>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Currency label="Coins" value={coins} onAdd={onTopUp} tint="text-amber-200" icon={<CoinIcon className="h-7 w-7 drop-shadow-[0_0_8px_rgba(252,211,77,.55)]" />} />
          <Currency label="Points" value={points} onAdd={onTopUp} tint="text-sky-200" icon={<PointsIcon className="h-7 w-7 drop-shadow-[0_0_8px_rgba(56,189,248,.55)]" />} />
          <motion.button onClick={onTopUp} whileTap={{ scale: .95 }}
            className={`hidden h-[50px] items-center gap-2 rounded-xl px-4 font-display text-base font-bold uppercase tracking-[.14em] transition 2xl:flex ${coins < 15000 ? "bg-gradient-to-b from-amber-200 to-amber-500 text-black shadow-[0_0_24px_-4px_rgba(252,211,77,.8)]" : "border border-white/10 bg-white/[.04] text-slate-200 hover:bg-white/10"}`}>
            <span className="text-xl leading-none">+</span> Top up
          </motion.button>
          <div className="hidden sm:block">{account}</div>
        </div>
      </div>
    </header>
  );
}
