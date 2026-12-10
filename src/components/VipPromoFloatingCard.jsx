import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, X, ChevronDown, ShieldCheck, TrendingUp, Flame, Users, Dices, Zap, Gift } from "lucide-react";
import { Button, Modal } from "../ui/index.js";
import { Trophy } from "./FootballArt.jsx";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import { ease } from "../motion.js";

// Per-tab teaser line — only the sentence changes, the banner around it stays the same.
// "guides" and "vip" are intentionally excluded by the caller: guides is the site's one real,
// paid product (kept free of the demo-VIP pitch, same reasoning as Disclaimer/SimulationBadge
// being hidden there — see pack-site-guides.md), and "vip" is the subscription page itself.
const OFFERS = {
  store: "Unlock VIP packs with boosted odds and early access to new drops",
  coins: "Buy coins at the supplier price + skip the queue on delivery",
  club: "Uncrashable coins and an extended 11-player Vault for next season",
  arcade: "A private VIP Wheel with no junk sectors — only coins, packs and top cards",
  race: "Turn on the 2X multiplier and climb the leaderboard twice as fast",
  sbc: "Earn weekly dividends and enter the daily 2,000,000-coin VIP draw",
  draft: "Earn weekly dividends and enter the daily 2,000,000-coin VIP draw",
};
const DEFAULT_OFFER = "Subscribe to FC-ZONE VIP and unlock all 8 perks at once";

const BENEFITS = [
  { icon: ShieldCheck, tab: null, title: "Uncrashable coins", text: "Your balance and Season Vault are protected from the next season's reset, and the Vault's deposit cap jumps to 20,000,000." },
  { icon: TrendingUp, tab: null, title: "Weekly dividends", text: "A % of your balance paid out every 7 days, on the house — straight into your main balance." },
  { icon: Flame, tab: "coins", title: "Supplier price", text: "An extra Coin Shop discount, on top of every other discount you already have (loyalty tier, Legacy Hall, promo codes)." },
  { icon: Users, tab: null, title: "Daily VIP draw", text: "One prize pool, split only among today's active subscribers — a real, published chance (100 / subscriber count), not a hidden number." },
  { icon: Dices, tab: "arcade", title: "VIP Wheel", text: "A subscriber-only wheel with better odds than the free one, and no empty/zero-value sectors." },
  { icon: Gift, tab: "store", title: "Early access & VIP packs", text: "Try new packs before anyone else, plus packs nobody without a subscription can open at all." },
  { icon: Zap, tab: "coins", title: "Priority orders", text: "Your Coin Shop orders jump to the top of the queue in the admin's order list, ahead of regular orders." },
  { icon: Crown, tab: "race", title: "2× Turnover Race", text: "Every coin of turnover you register counts double toward the weekly Race — climb the leaderboard twice as fast." },
];

const COLLAPSE_KEY = "z1_vip_promo_collapsed";
const DAY = 86400000;

// A full-width banner pinned to the top of every page it's shown on (right after <main>
// opens — see App.jsx) so it reads at a glance, not a corner pop-up that needs a click to
// see what's inside it. All 8 perks show as chips immediately; the one relevant to the
// current tab is highlighted gold, and each chip opens a small detail modal of its own on
// click. Collapses to a slim bar for the rest of the browser session (sessionStorage).
export default function VipPromoFloatingCard({ activeTab, vipSub, onOpenVip }) {
  const [collapsed, setCollapsed] = useState(() => { try { return sessionStorage.getItem(COLLAPSE_KEY) === "1"; } catch { return false; } });
  const [detail, setDetail] = useState(null);

  const active = !!vipSub?.active;
  const daysLeft = active && vipSub.expiresAt ? (vipSub.expiresAt - Date.now()) / DAY : Infinity;
  const expiring = active && daysLeft <= 3;
  const show = (!active || expiring) && activeTab !== "vip" && activeTab !== "guides";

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
              className="relative flex overflow-hidden rounded-panel border border-gold/35 bg-gradient-to-br from-[#171109] via-[#151A23] to-[#0c0e14]">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-80" style={{ background: "radial-gradient(60% 100% at 0% 0%, rgb(245_158_11/.16), transparent 65%)" }} />
              <div className="relative flex-1 p-4 sm:p-6">
                <button type="button" aria-label="Collapse" onClick={collapse}
                  className="pressable absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-fg-3 hover:bg-white/[.06] hover:text-fg-1 sm:right-4 sm:top-4"><X className="h-4 w-4" /></button>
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
                      className={`pressable inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${b.tab === activeTab ? "border-gold/60 bg-gold/[.14] text-gold hover:bg-gold/[.2]" : "border-line bg-bg-0/60 text-fg-2 hover:border-gold/40 hover:text-fg-1"}`}>
                      <b.icon className="h-3 w-3" />{b.title}
                    </button>
                  ))}
                </div>
                <button type="button" onClick={onOpenVip}
                  className="pressable mt-4 inline-flex items-center gap-1.5 rounded-field bg-gradient-to-r from-[#fde68a] via-gold to-[#f59e0b] px-4 py-2 text-[13px] font-black uppercase tracking-wide text-[#2b1a00] shadow-[0_6px_20px_-6px_rgb(245_158_11/.6)] hover:brightness-105">
                  <Crown className="h-4 w-4" />Subscribe to FC-ZONE VIP
                </button>
              </div>
              {/* decorative panel — crown/trophy + coins, hidden on phones to keep the banner compact there */}
              <div aria-hidden="true" className="relative hidden w-[180px] shrink-0 items-center justify-center overflow-hidden border-l border-gold/20 bg-gradient-to-b from-gold/[.08] to-transparent sm:flex">
                <span className="pointer-events-none absolute h-40 w-40 rounded-full bg-gold/20 blur-3xl" />
                <Trophy className="relative h-20 w-20 drop-shadow-[0_8px_24px_rgba(245,158,11,.45)]" />
                <GoldCoinIcon className="absolute bottom-5 left-6 h-8 w-8 rotate-[-12deg] drop-shadow-lg" />
                <GoldCoinIcon className="absolute right-6 top-6 h-6 w-6 rotate-[14deg] opacity-90 drop-shadow-lg" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} label={detail?.title || "FC-ZONE VIP"} accent="#F59E0B" width={420}>
        {detail && (
          <div className="space-y-4 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-gold/15 text-gold ring-1 ring-gold/30"><detail.icon className="h-7 w-7" /></span>
            <h3 className="font-display text-[18px] font-black uppercase italic text-fg-1">{detail.title}</h3>
            <p className="text-small text-fg-3">{detail.text}</p>
            <Button variant="gold" size="lg" block icon={<Crown className="h-4 w-4" />} onClick={() => { setDetail(null); onOpenVip(); }}>
              Subscribe to FC-ZONE VIP
            </Button>
          </div>
        )}
      </Modal>
    </>
  );
}
