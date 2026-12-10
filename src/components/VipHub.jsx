import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Gift, Dices, Flame, CheckCircle2, Clock3, TrendingUp, ShieldCheck, Zap, Users, Trophy } from "lucide-react";
import { Card, CardHeader, Badge, Segmented, Button, Modal } from "../ui/index.js";
import { page, ease } from "../motion.js";
import { CoinIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { getDrawState } from "../vip.js";
import VipSavingsBanner from "./VipSavingsBanner.jsx";

const usd = cents => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
const fmtLeft = secs => { const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60); return `${h}h ${String(m).padStart(2, "0")}m`; };

const SECTIONS = [
  { value: "overview", label: "Overview", icon: <Crown /> },
  { value: "dividends", label: "Dividends", icon: <TrendingUp /> },
  { value: "draw", label: "Daily Draw", icon: <Users /> },
  { value: "wheel", label: "VIP Wheel", icon: <Dices /> },
];

const BENEFITS = [
  { icon: ShieldCheck, title: "Uncrashable coins", text: "Your balance and Season Vault are protected from the next season's reset." },
  { icon: TrendingUp, title: "Weekly dividends", text: "A % of your balance paid out every 7 days, on the house." },
  { icon: Flame, title: "Supplier price", text: "An extra Coin Shop discount, on top of every other discount you already have." },
  { icon: Users, title: "Daily VIP draw", text: "One prize pool, split only among active subscribers — a real, published chance." },
  { icon: Dices, title: "VIP Wheel", text: "A subscriber-only wheel with better odds than the free one." },
  { icon: Zap, title: "Priority orders", text: "Your Coin Shop orders jump the queue in the admin's order list." },
  { icon: Gift, title: "Early access & VIP packs", text: "Try new packs before anyone else, plus packs nobody else can open." },
  { icon: Crown, title: "2× Turnover Race", text: "Every coin of turnover you register counts double toward the weekly Race." },
  { icon: Trophy, title: "Bracket Predictions", text: "Predict a tournament start to final. 0 mistakes pays 1,000,000 coins, 1 mistake 500,000, 2-3 mistakes 100,000." },
];

function SubscribeSheet({ cfg, onClose, onSubscribe }) {
  const [months, setMonths] = useState(1);
  const [done, setDone] = useState(false);
  const price = cfg.price_usd_cents ?? 999;
  if (done) {
    return (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <span className="grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold"><CheckCircle2 className="h-7 w-7" /></span>
        <h3 className="font-display text-display-m uppercase text-fg-1">You're FC-ZONE VIP</h3>
        <p className="max-w-xs text-small text-fg-3">All 8 perks are active now. No real card was charged on this page — this activates the demo subscription straight away, same as every other demo credit on this site.</p>
        <Button variant="outline" size="md" onClick={onClose}>Close</Button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="rounded-field border border-gold/25 bg-gold/[.06] px-3 py-2.5 text-small text-fg-2">
        FC-ZONE VIP — <b className="num text-gold">{usd(price)}</b> / month. This sheet only activates the demo subscription; no real payment is collected here (same as the rest of this site's checkout flows) — a real deployment would wire a payment provider's checkout into this button instead.
      </div>
      <Segmented size="sm" label="Plan length" value={months} onChange={setMonths} block
        options={[{ value: 1, label: "1 month" }, { value: 3, label: "3 months" }, { value: 12, label: "12 months" }]} />
      <Button variant="gold" size="lg" block icon={<Crown className="h-4 w-4" />} onClick={() => onSubscribe(months).then(() => setDone(true))}>
        Activate FC-ZONE VIP
      </Button>
    </div>
  );
}

function StatCard({ icon, label, value, accent = "#F59E0B" }) {
  return (
    <div className="rounded-field border border-line bg-bg-0/60 p-3">
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-fg-3">{icon}{label}</div>
      <div className="mt-0.5 font-display text-[18px] font-black" style={{ color: accent }}>{value}</div>
    </div>
  );
}

// FC-ZONE VIP hub: subscribe, weekly dividends, the daily VIP draw and the VIP Wheel — see
// supabase/vip.sql for the server side of all four, and this file's own header-level honesty
// notes repeated below at each demo-only spot.
export default function VipHub({ user, vipSub, cfg, mainBalance, onSignIn, onSubscribe, onClaimDividend, onSpinWheel, openSheetSignal }) {
  const [sub, setSub] = useState("overview");
  const [sheet, setSheet] = useState(false);
  const [draw, setDraw] = useState(null);
  const [busy, setBusy] = useState(false);

  // a floating promo card elsewhere on the site can ask this tab to jump straight to
  // the subscribe sheet (e.g. "Оформить FC-ZONE VIP") by bumping openSheetSignal
  useEffect(() => { if (openSheetSignal && user && !vipSub?.active) setSheet(true); }, [openSheetSignal]);

  useEffect(() => {
    let on = true;
    const tick = () => getDrawState().then(d => { if (on) setDraw(d); });
    tick(); const t = setInterval(tick, 20000);
    return () => { on = false; clearInterval(t); };
  }, []);

  const active = vipSub?.active;
  const run = fn => { if (busy) return; setBusy(true); fn().finally(() => setBusy(false)); };

  return (
    <motion.div variants={page} initial="hidden" animate="show" exit="exit" className="space-y-6 sm:space-y-8">
      <div className="flex flex-col items-center gap-4 pt-1 text-center sm:pt-3">
        <div className="flex items-center gap-2">
          <Crown className="h-7 w-7 text-gold" />
          <h1 className="font-display text-[1.75rem] font-black uppercase italic leading-tight text-fg-1 sm:text-[2.25rem]">FC-ZONE VIP</h1>
        </div>
        <p className="max-w-lg text-small text-fg-3 sm:text-body">A monthly subscription inside Z1's demo economy — uncrashable coins, weekly dividends, a daily draw, a subscriber-only wheel, a Coin Shop discount, order priority, early-access packs and a 2× Turnover Race multiplier.</p>
        {active ? (
          <Badge tone="gold" size="md" className="!px-3 !py-1.5 text-[13px]">
            <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />Active until {new Date(vipSub.expiresAt).toLocaleDateString()}
          </Badge>
        ) : user ? (
          <Button variant="gold" size="lg" onClick={() => setSheet(true)}>Subscribe · {usd(cfg.price_usd_cents ?? 999)}/mo</Button>
        ) : (
          <Button variant="gold" size="lg" onClick={onSignIn}>Sign in to subscribe</Button>
        )}
      </div>

      <div className="flex flex-col items-center gap-3 text-center">
        <div className="relative mx-auto w-fit max-w-full rounded-[18px] p-px [background:linear-gradient(90deg,transparent,rgb(245_158_11/.55),rgb(16_185_129/.45),transparent)]">
          <div className="max-w-full rounded-[17px] bg-bg-0/90 p-1.5">
            <Segmented size="lg" label="Section" value={sub} onChange={setSub} options={SECTIONS} />
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {sub === "overview" ? (
          <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }}
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {BENEFITS.map(b => (
              <Card key={b.title} tone={1} pad="md">
                <CardHeader icon={<b.icon />} title={b.title} />
                <p className="mt-1.5 text-small text-fg-3">{b.text}</p>
              </Card>
            ))}
          </motion.div>
        ) : sub === "dividends" ? (
          <motion.div key="dividends" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }}>
            <Card tone={1} pad="md" className="mx-auto max-w-md">
              <CardHeader icon={<TrendingUp />} title="Weekly dividends" />
              <p className="mt-1.5 text-small text-fg-3">{(cfg.dividend_rate_pct ?? 2)}% of your main balance, paid every 7 days, capped at {fmt(cfg.dividend_max_payout ?? 500000)} coins per payout. Never counts toward the Turnover Race.</p>
              {!active ? (
                <VipSavingsBanner className="mt-4" vipSub={vipSub} onOpenVip={() => setSheet(true)}
                  headline="You're not earning dividends yet"
                  compare={[{ without: "0 coins/week", withVip: `+${fmt(Math.min(cfg.dividend_max_payout ?? 500000, Math.floor((mainBalance || 0) * (cfg.dividend_rate_pct ?? 2) / 100)))} coins/week on your current balance` }]}
                  note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins." />
              ) : (
                <div className="mt-4 space-y-3">
                  <div className="rounded-field border border-line bg-bg-0/60 p-3">
                    <div className="text-[11px] uppercase tracking-wider text-fg-3">Estimated next payout</div>
                    <div className="mt-0.5 flex items-center gap-1 font-display text-[18px] font-black text-gold"><CoinIcon className="h-4 w-4" />{fmt(Math.min(cfg.dividend_max_payout ?? 500000, Math.floor((mainBalance || 0) * (cfg.dividend_rate_pct ?? 2) / 100)))}</div>
                  </div>
                  <Button variant="gold" size="lg" block disabled={!vipSub.dividendReady || busy}
                    onClick={() => run(onClaimDividend)}>
                    {vipSub.dividendReady ? "Claim dividend" : `Ready ${new Date(vipSub.nextDividendAt).toLocaleDateString()}`}
                  </Button>
                </div>
              )}
            </Card>
          </motion.div>
        ) : sub === "draw" ? (
          <motion.div key="draw" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }}>
            <Card tone={1} pad="md" className="mx-auto max-w-md">
              <CardHeader icon={<Users />} title="Daily VIP draw" />
              <p className="mt-1.5 text-small text-fg-3">One prize pool, split only among today's active subscribers — your chance below is the real, published formula (100 / subscriber count), not a hidden number.</p>
              {draw && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <StatCard icon={<CoinIcon className="h-3.5 w-3.5" />} label="Today's pool" value={fmt(draw.poolCoins)} />
                  <StatCard icon={<Users className="h-3.5 w-3.5" />} label="Subscribers today" value={draw.participants} accent="#10B981" />
                  <StatCard icon={<Clock3 className="h-3.5 w-3.5" />} label="Draw in" value={fmtLeft(draw.secondsLeftToday)} accent="#94A3B8" />
                  <StatCard icon={<Crown className="h-3.5 w-3.5" />} label="Your chance" value={`${draw.yourChancePct}%`} />
                </div>
              )}
              {draw?.local && <p className="mt-2 text-[11px] text-fg-3">Demo preview (no shared backend reachable right now) — the chance formula is real, but "subscribers today" only reflects this browser until Supabase is reachable.</p>}
              {!!draw?.history?.length && (
                <div className="mt-4">
                  <div className="text-[11px] uppercase tracking-wider text-fg-3">Recent winners</div>
                  <ul className="mt-1.5 space-y-1 text-small text-fg-2">
                    {draw.history.map(h => <li key={h.date} className="flex justify-between"><span>{h.date}</span><span className="num text-gold">{h.winner} · +{fmt(h.pool)}</span></li>)}
                  </ul>
                </div>
              )}
              {!active && (
                <VipSavingsBanner className="mt-4" vipSub={vipSub} onOpenVip={() => setSheet(true)}
                  headline="You're not entered in today's draw"
                  compare={[{ without: "0% chance — not a subscriber", withVip: draw ? `${draw.yourChancePctIfSub ?? Math.round(100 / Math.max(1, (draw.participants || 0) + 1))}% chance, split only among subscribers` : "A real chance, split only among subscribers" }]}
                  note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins." />
              )}
            </Card>
          </motion.div>
        ) : (
          <motion.div key="wheel" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }}>
            <Card tone={1} pad="md" className="mx-auto max-w-md">
              <CardHeader icon={<Dices />} title="VIP Wheel" />
              <p className="mt-1.5 text-small text-fg-3">One spin every {cfg.wheel_cooldown_hours ?? 24}h, weighted toward coins, high-rarity cards and the occasional pack — real odds, no hidden zero-chance sectors.</p>
              {!active ? (
                <VipSavingsBanner className="mt-4" vipSub={vipSub} onOpenVip={() => setSheet(true)}
                  headline="Only a VIP subscriber can spin this wheel"
                  compare={[
                    { without: "Coin Shop's Bonus Wheel (order-unlocked only)", withVip: "A private VIP Wheel, one spin every 24h" },
                    { without: "Mixed-value sectors", withVip: "No empty/junk sectors — coins, packs and top cards only" },
                  ]}
                  note="Plus Bracket Predictions: a perfect start-to-final bracket pays up to 1,000,000 coins." />
              ) : (
                <Button variant="gold" size="lg" block disabled={!vipSub.wheelReady || busy} className="mt-4"
                  onClick={() => run(onSpinWheel)}>
                  {vipSub.wheelReady ? "Spin the VIP Wheel" : "Spin used — come back later"}
                </Button>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={sheet} onClose={() => setSheet(false)} label="Subscribe to FC-ZONE VIP" title="FC-ZONE VIP" accent="#f59e0b" width={520}>
        <SubscribeSheet cfg={cfg} onClose={() => setSheet(false)} onSubscribe={onSubscribe} />
      </Modal>
    </motion.div>
  );
}
