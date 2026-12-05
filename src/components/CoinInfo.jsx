import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Gift, ShieldCheck, HardDrive, Package, Sparkles, MousePointerClick, SlidersHorizontal, Wallet, Timer, Activity } from "lucide-react";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import { Card, Stat, Segmented, Badge, RevealGroup } from "../ui/index.js";
import { ease, spring } from "../motion.js";

// Info blocks under the Coin Shop calculator. Everything shown comes from the player's own
// saved activity: no invented users, orders or reviews.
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
const ago = t => {
  const s = Math.max(1, Math.round((Date.now() - t) / 1000));
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} d ago`;
};

export default function CoinInfo({ history, players }) {
  const [tab, setTab] = useState("instant"), [, tick] = useState(0);
  // Refresh the "x min ago" labels.
  useEffect(() => { const i = setInterval(() => tick(x => x + 1), 15000); return () => clearInterval(i); }, []);
  const ex = history.filter(h => h.type === "exchange"), packs = history.filter(h => h.type === "pack");
  const best = players.reduce((m, p) => Math.max(m, p.rating), 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {/* your stats */}
          <Card as="section" tone={1} pad="md" aria-labelledby="stats-title">
            <h2 id="stats-title" className="font-display text-display-m uppercase text-fg-1">Your stats</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Coins exchanged" value={ex.reduce((a, h) => a + h.coins, 0)} tone="gold" />
              <Stat label="Exchanges" value={ex.length} />
              <Stat label="Packs opened" value={packs.length} />
              <Stat label="Best pull" value={best || "—"} tone="gold" />
            </div>
          </Card>

          {/* features */}
          <RevealGroup className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <Card key={title} tone={1} pad="md" interactive spot="var(--emerald)" className="group h-full">
                <span className="grid h-11 w-11 place-items-center rounded-card bg-emerald/10 text-emerald ring-1 ring-inset ring-emerald/25 transition-colors duration-hover group-hover:bg-emerald group-hover:text-[#022c22]"><Icon className="h-5 w-5" /></span>
                <div className="mt-3 font-semibold text-fg-1">{title}</div>
                <p className="mt-1 text-small leading-relaxed text-fg-2">{text}</p>
              </Card>
            ))}
          </RevealGroup>
        </div>

        {/* activity feed: the player's own exchanges and opened packs */}
        <Card as="section" tone={1} pad="md" className="flex min-w-0 flex-col" aria-labelledby="activity-title">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald" />
            <h2 id="activity-title" className="font-display text-display-m uppercase text-fg-1">Your activity</h2>
            <Badge tone="emerald" dot pulse className="ml-auto">Live</Badge>
          </div>
          <ul className="mt-4 max-h-[340px] space-y-2 overflow-y-auto overscroll-contain pr-1" aria-live="polite">
            <AnimatePresence initial={false}>
              {history.slice(0, 12).map(h => (
                <motion.li key={h.id} layout initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={spring.soft}
                  className="flex items-center gap-3 rounded-card border border-line bg-bg-2/40 px-3 py-2.5">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-field ${h.type === "exchange" ? "bg-gold/15 text-gold" : "bg-[rgb(139_92_246/.15)] text-[rgb(196_181_253)]"}`}>
                    {h.type === "exchange" ? <GoldCoinIcon className="h-5 w-5" glow={false} /> : <Package className="h-[18px] w-[18px]" />}
                  </span>
                  <div className="min-w-0 flex-1 text-small">
                    {h.type === "exchange" ? (
                      <>
                        <div className="font-semibold text-fg-1"><span className="num text-gold">+{h.coins.toLocaleString("en-US")}</span> coins</div>
                        <div className="truncate text-[12px] text-fg-3">{h.platform} · {h.mode} · −{h.price.toLocaleString("en-US")} pts</div>
                      </>
                    ) : (
                      <>
                        <div className="truncate font-semibold text-fg-1">{h.pack}</div>
                        <div className="truncate text-[12px] text-fg-3">Best pull: {h.best}</div>
                      </>
                    )}
                  </div>
                  <span className="shrink-0 text-[11px] text-fg-3">{ago(h.t)}</span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {!history.length && (
            <p className="mt-2 rounded-card border border-dashed border-line-strong px-4 py-8 text-center text-small text-fg-3">Nothing yet. Your exchanges and opened packs will show up here as they happen.</p>
          )}
        </Card>
      </div>

      {/* how it works */}
      <Card as="section" tone={1} pad="lg" aria-labelledby="how-title">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="how-title" className="font-display text-display-l uppercase text-fg-1">How it works</h2>
          <Segmented size="md" tone="gold" label="Delivery mode" value={tab} onChange={setTab}
            options={[{ value: "instant", label: "Instant credit", icon: <Zap /> }, { value: "boost", label: "Boosted delivery", icon: <Sparkles /> }]} />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.ol key={tab} className="relative mt-6 grid gap-4 md:grid-cols-3" initial="hide" animate="show" exit="hide"
            variants={{ show: { transition: { staggerChildren: 0.06 } }, hide: { transition: { duration: 0.15 } } }}>
            {STEPS[tab].map(({ icon: Icon, title, text }, i) => (
              <motion.li key={title} variants={{ hide: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }} transition={{ duration: 0.4, ease: ease.out }}
                className="relative rounded-card border border-line bg-bg-2/40 p-5">
                <span aria-hidden="true" className="absolute right-4 top-3 font-display text-[3rem] font-black leading-none text-white/[.05]">0{i + 1}</span>
                <span className="grid h-11 w-11 place-items-center rounded-card bg-gold/15 text-gold ring-1 ring-inset ring-gold/30"><Icon className="h-5 w-5" /></span>
                <div className="mt-3 font-semibold text-fg-1">{title}</div>
                <p className="mt-1 text-small leading-relaxed text-fg-2">{text}</p>
                {i < 2 && <span aria-hidden="true" className="absolute -right-3 top-1/2 z-10 hidden h-px w-6 bg-gradient-to-r from-gold to-transparent md:block" />}
              </motion.li>
            ))}
          </motion.ol>
        </AnimatePresence>
      </Card>
    </div>
  );
}
