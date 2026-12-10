import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, X, ChevronDown, ShieldCheck, TrendingUp, Flame, Users, Dices, Zap, Gift, Trophy, Medal } from "lucide-react";
import { Button, Card, Modal } from "../ui/index.js";
import { Ball, PitchLines } from "./FootballArt.jsx";
import { ease } from "../motion.js";

// Per-tab teaser line — only the sentence changes, the banner around it stays the same.
// "guides" is intentionally excluded (see the show condition below): it's the site's one
// real, paid product, kept free of the demo-VIP pitch for the same reason Disclaimer/
// SimulationBadge are hidden there too — see pack-site-guides.md. Shown on every other tab,
// "vip" included, per the user's explicit 2026-12-10 request to have it on literally every tab.
const OFFERS = {
  store: "Unlock VIP packs with boosted odds and early access to new drops",
  coins: "Buy coins at the supplier price + skip the queue on delivery",
  club: "Uncrashable coins and an extended 11-player Vault for next season",
  arcade: "A private VIP Wheel with no junk sectors — only coins, packs and top cards",
  race: "Turn on the 2X multiplier and climb the leaderboard twice as fast",
  sbc: "Earn weekly dividends and enter the daily 2,000,000-coin VIP draw",
  draft: "Earn weekly dividends and enter the daily 2,000,000-coin VIP draw",
  bracket: "Predict a tournament start to final and win up to 1,000,000 coins",
};
const DEFAULT_OFFER = "Subscribe to FC-ZONE VIP and unlock all 10 perks at once";

const BENEFITS = [
  { icon: ShieldCheck, tab: null, title: "Uncrashable coins", text: "Your balance and Season Vault are protected from the next season's reset, and the Vault's deposit cap jumps to 20,000,000." },
  { icon: TrendingUp, tab: null, title: "Weekly dividends", text: "A % of your balance paid out every 7 days, on the house — straight into your main balance." },
  { icon: Flame, tab: "coins", title: "Supplier price", text: "An extra Coin Shop discount, on top of every other discount you already have (loyalty tier, Legacy Hall, promo codes)." },
  { icon: Users, tab: null, title: "Daily VIP draw", text: "One prize pool, split only among today's active subscribers — a real, published chance (100 / subscriber count), not a hidden number." },
  { icon: Dices, tab: "arcade", title: "VIP Wheel", text: "A subscriber-only wheel with better odds than the free one, and no empty/zero-value sectors." },
  { icon: Gift, tab: "store", title: "Early access & VIP packs", text: "Try new packs before anyone else, plus packs nobody without a subscription can open at all." },
  { icon: Zap, tab: "coins", title: "Priority orders", text: "Your Coin Shop orders jump to the top of the queue in the admin's order list, ahead of regular orders." },
  { icon: Crown, tab: "race", title: "2× Turnover Race", text: "Every coin of turnover you register counts double toward the weekly Race — climb the leaderboard twice as fast." },
  { icon: Trophy, tab: "bracket", title: "Bracket Predictions", text: "Predict every stage of a tournament, start to final. 0 mistakes pays 1,000,000 coins, 1 mistake 500,000, 2-3 mistakes 100,000." },
  { icon: Medal, tab: "club", title: "2× Status ladder", text: "Your turnover counts double toward every Bronze → Diamond rank, reaching the next one-time reward (10K → 50K → 150K → 500K → 1.5M → 5M) in half the time." },
];

const COLLAPSE_KEY = "z1_vip_promo_collapsed";
const DAY = 86400000;

// A full-width banner pinned to the top of every page it's shown on (right after <main>
// opens — see App.jsx) so it reads at a glance, not a corner pop-up that needs a click to
// see what's inside it. The background is the site's own pitch-lines + ball art (no stock
// photo, no trophy icon — kept flat and textural so it reads as a backdrop, not a mascot).
// All 8 perks show as chips immediately; the one relevant to the current tab is highlighted
// gold, and each chip opens a small detail card of its own on click. Collapses to a slim bar
// for the rest of the browser session (sessionStorage).
export default function VipPromoFloatingCard({ activeTab, vipSub, onOpenVip }) {
  const [collapsed, setCollapsed] = useState(() => { try { return sessionStorage.getItem(COLLAPSE_KEY) === "1"; } catch { return false; } });
  const [detail, setDetail] = useState(null);

  const active = !!vipSub?.active;
  const daysLeft = active && vipSub.expiresAt ? (vipSub.expiresAt - Date.now()) / DAY : Infinity;
  const expiring = active && daysLeft <= 3;
  const show = (!active || expiring) && activeTab !== "guides";

  if (!show) return null;

  const offer = expiring ? "Renew VIP to keep your coins and Vault protected" : (OFFERS[activeTab] || DEFAULT_OFFER);
  const collapse = () => { setCollapsed(true); try { sessionStorage.setItem(COLLAPSE_KEY, "1"); } catch {} };
  const expand = () => { setCollapsed(false); try { sessionStorage.removeItem(COLLAPSE_KEY); } catch {} };

  return (
    <>
      <div className="mx-auto mb-5 max-w-content sm:mb-7">
        <AnimatePresence mode="wait" initial={false}>
          {collapsed ? (
            <motion.button key="bar" type="button" onClick={expand}
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
              className="pressable flex w-full items-center gap-2 rounded-field border border-gold/30 bg-[#151A23] px-3.5 py-2 text-left">
              <Crown className="h-4 w-4 shrink-0 text-gold" />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-gold">FC-ZONE VIP — {offer}</span>
              <ChevronDown className="h-4 w-4 shrink-0 rotate-180 text-gold" />
            </motion.button>
          ) : (
            <motion.div key="banner" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: ease.out }}
              className="relative overflow-hidden rounded-panel border border-gold/35 bg-[#0e0b06] p-4 sm:p-6">
              {/* football-pitch backdrop: faint lines + a large, low-opacity ball silhouette — texture, not a mascot */}
              <PitchLines aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[.07]" />
              <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(70% 120% at 0% 0%, rgb(245_158_11/.16), transparent 60%), linear-gradient(100deg, rgb(14_11_6/.2), rgb(14_11_6/.85) 55%)" }} />
              <Ball aria-hidden="true" className="pointer-events-none absolute -right-6 -top-10 h-44 w-44 opacity-[.1] sm:-right-4 sm:-top-14 sm:h-56 sm:w-56" />

              <div className="relative">
                <button type="button" aria-label="Collapse" onClick={collapse}
                  className="pressable absolute right-0 top-0 grid h-8 w-8 place-items-center rounded-full text-fg-3 hover:bg-white/[.06] hover:text-fg-1">
                  <X className="h-4 w-4" />
                </button>
                <div className="flex items-start gap-3 pr-9">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold/15 text-gold ring-1 ring-gold/30"><Crown className="h-5.5 w-5.5" /></span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-black uppercase tracking-[0.12em] text-gold">FC-ZONE VIP</div>
                    <div className="mt-0.5 font-display text-[16px] font-bold uppercase italic leading-snug text-fg-1 sm:text-[19px]">{offer}</div>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {BENEFITS.map(b => (
                    <button key={b.title} type="button" onClick={() => setDetail(b)}
                      className={`pressable inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${b.tab === activeTab ? "border-gold/60 bg-gold/[.14] text-gold hover:bg-gold/[.2]" : "border-line bg-bg-0/70 text-fg-2 hover:border-gold/40 hover:text-fg-1"}`}>
                      <b.icon className="h-3 w-3" />{b.title}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={onOpenVip}
                  className="pressable mt-4 inline-flex items-center gap-1.5 rounded-field bg-gradient-to-r from-[#fde68a] via-gold to-[#f59e0b] px-4 py-2 text-[13px] font-black uppercase tracking-wide text-[#2b1a00] shadow-[0_6px_20px_-6px_rgb(245_158_11/.6)] hover:brightness-105">
                  <Crown className="h-4 w-4" />Subscribe to FC-ZONE VIP
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} label={detail?.title || "FC-ZONE VIP"} accent="#F59E0B" width={420}>
        {detail && (
          <Card tone={2} pad="lg" accent spot="245 158 11" className="text-center">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-gold/25 to-gold/5 text-gold ring-2 ring-gold/40">
              <detail.icon className="h-8 w-8" />
            </span>
            <div className="mt-4 text-[11px] font-black uppercase tracking-[0.14em] text-gold">FC-ZONE VIP PERK</div>
            <h3 className="mt-1 font-display text-[20px] font-black uppercase italic leading-tight text-fg-1">{detail.title}</h3>
            <p className="mx-auto mt-3 max-w-xs text-small leading-relaxed text-fg-3">{detail.text}</p>
            <Button variant="gold" size="lg" block icon={<Crown className="h-4 w-4" />} className="mt-6" onClick={() => { setDetail(null); onOpenVip(); }}>
              Subscribe to FC-ZONE VIP
            </Button>
          </Card>
        )}
      </Modal>
    </>
  );
}
