import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Gift, ShieldCheck, HardDrive, Package, Sparkles, MousePointerClick, SlidersHorizontal, Wallet, Timer, Activity } from "lucide-react";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import { fmt } from "../data.js";

// Info blocks under the Coin Shop calculator. Everything shown comes from the player's own saved activity.
const card = "rounded-2xl border border-white/[.06] bg-[#151A23]";
const FEATURES = [
  { icon: Zap, title: "Tracked delivery", text: "Every order gets an ID and live status from creation to credit." },
  { icon: Gift, title: "Free demo currency", text: "Points top up for free whenever you run low." },
  { icon: ShieldCheck, title: "No real money", text: "Nothing to pay, no accounts or passwords asked." },
  { icon: HardDrive, title: "Saved on your device", text: "Wallet, club and history stay in this browser." },
];
const STEPS = {
  instant: [
    { icon: SlidersHorizontal, title: "Set your order", text: "Pick a platform and drag the slider or tap a preset." },
    { icon: MousePointerClick, title: "Create and confirm", text: "Press Create order, check the summary with its order ID and confirm." },
    { icon: Wallet, title: "Coins in about 2 seconds", text: "The order moves through processing and delivery, then coins are credited." },
  ],
  boost: [
    { icon: SlidersHorizontal, title: "Set your order", text: "Choose the amount. Boosted mode adds 3% to your volume bonus." },
    { icon: Timer, title: "Track it live", text: "Follow each stage in the tracking window or in My orders, about 5 seconds." },
    { icon: Sparkles, title: "Collect the extra", text: "Coins plus the extra 3% are credited when the order completes." },
  ],
};
const ago = t => { const s = Math.max(1, Math.round((Date.now() - t) / 1000)); return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`; };

export default function CoinInfo({ history, players }) {
  const [tab, setTab] = useState("instant"), [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick(x => x + 1), 4000); return () => clearInterval(i); }, []);
  const ex = history.filter(h => h.type === "exchange"), packs = history.filter(h => h.type === "pack");
  const best = players.reduce((m, p) => Math.max(m, p.rating), 0);
  const stats = [
    ["Coins exchanged", fmt(ex.reduce((a, h) => a + h.coins, 0))], ["Exchanges", ex.length], ["Packs opened", packs.length], ["Best pull", best || "—"],
  ];
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {/* your stats */}
          <section className={`${card} p-5 sm:p-6`}>
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide">Your stats</h3>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map(([k, v], i) => (
                <motion.div key={k} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .06 }} className="rounded-xl border border-white/[.06] bg-[#0B0E14]/70 px-4 py-3">
                  <div className="text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">{k}</div>
                  <div className="font-display text-2xl font-bold tabular-nums text-[#F59E0B]">{v}</div>
                </motion.div>
              ))}
            </div>
          </section>
          {/* features */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <motion.div key={title} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * .07, type: "spring", stiffness: 200, damping: 22 }}
                whileHover={{ y: -4 }} className={`${card} group p-5`}>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#10B981]/12 text-[#10B981] ring-1 ring-[#10B981]/25 transition group-hover:bg-[#10B981] group-hover:text-black"><Icon className="h-5 w-5" /></span>
                <div className="mt-3 font-semibold">{title}</div>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* activity feed */}
        <section className={`${card} flex flex-col p-5 sm:p-6`}>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-[#10B981]" />
            <h3 className="font-display text-2xl font-bold uppercase tracking-wide">Your activity</h3>
            <span className="ml-auto flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#10B981]"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#10B981]" />Live</span>
          </div>
          <ul className="mt-4 max-h-[340px] space-y-2 overflow-y-auto pr-1">
            <AnimatePresence initial={false}>
              {history.slice(0, 12).map(h => (
                <motion.li key={h.id} layout initial={{ opacity: 0, x: 30, height: 0 }} animate={{ opacity: 1, x: 0, height: "auto" }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 260, damping: 26 }}
                  className="flex items-center gap-3 rounded-xl border border-white/[.05] bg-[#0B0E14]/70 px-3 py-2.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${h.type === "exchange" ? "bg-[#F59E0B]/15 text-[#F59E0B]" : "bg-violet-500/15 text-violet-300"}`}>{h.type === "exchange" ? <GoldCoinIcon className="h-5 w-5" glow={false} /> : <Package className="h-[18px] w-[18px]" />}</span>
                  <div className="min-w-0 flex-1 text-sm">
                    {h.type === "exchange"
                      ? <><div className="font-semibold"><span className="text-[#F59E0B]">+{fmt(h.coins)}</span> coins</div><div className="truncate text-xs text-slate-500">{h.platform} · {h.mode} · −{fmt(h.price)} pts</div></>
                      : <><div className="truncate font-semibold">{h.pack}</div><div className="truncate text-xs text-slate-500">Best pull: {h.best}</div></>}
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-500">{ago(h.t)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {!history.length && <p className="mt-2 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-500">Nothing yet. Your exchanges and opened packs will show up here as they happen.</p>}
        </section>
      </div>

      {/* how it works */}
      <section className={`${card} p-5 sm:p-7`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="font-display text-3xl font-bold uppercase tracking-wide">How it works</h3>
          <div className="flex rounded-xl border border-white/10 bg-[#0B0E14] p-1">
            {[["instant", "Instant credit", Zap], ["boost", "Boosted delivery", Sparkles]].map(([id, label, Icon]) => (
              <button key={id} onClick={() => setTab(id)} className={`relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${tab === id ? "text-black" : "text-slate-400 hover:text-white"}`}>
                {tab === id && <motion.span layoutId="howTab" className="absolute inset-0 rounded-lg bg-[#10B981]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <Icon className="relative h-4 w-4" /><span className="relative">{label}</span>
              </button>
            ))}
          </div>
        </div>
        <AnimatePresence mode="wait">
          <motion.ol key={tab} className="relative mt-6 grid gap-4 md:grid-cols-3" initial="hide" animate="show" exit="hide" variants={{ show: { transition: { staggerChildren: .08 } } }}>
            {STEPS[tab].map(({ icon: Icon, title, text }, i) => (
              <motion.li key={title} variants={{ hide: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }} transition={{ type: "spring", stiffness: 260, damping: 24 }}
                className="relative rounded-xl border border-white/[.06] bg-[#0B0E14]/70 p-5">
                <span className="absolute right-4 top-3 font-display text-5xl font-black text-white/[.05]">0{i + 1}</span>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] ring-1 ring-[#F59E0B]/30"><Icon className="h-5 w-5" /></span>
                <div className="mt-3 font-semibold">{title}</div>
                <p className="mt-1 text-sm leading-relaxed text-slate-400">{text}</p>
                {i < 2 && <span className="absolute -right-3 top-1/2 z-10 hidden h-px w-6 bg-gradient-to-r from-[#F59E0B] to-transparent md:block" />}
              </motion.li>
            ))}
          </motion.ol>
        </AnimatePresence>
      </section>
    </div>
  );
}
