import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, X, ChevronDown, ShieldCheck, TrendingUp, Flame, Users, Dices, Zap, Gift, Trophy, Medal } from "lucide-react";
import { Button, Card, Modal } from "../ui/index.js";
import { PitchLines } from "./FootballArt.jsx";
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
  const [perksOpen, setPerksOpen] = useState(false);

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
      <div data-no-i18n className="mx-auto mb-3 max-w-content sm:mb-4">
        <AnimatePresence mode="wait" initial={false}>
          {collapsed ? (
            <motion.button key="bar" type="button" onClick={expand}
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}
              className="pressable flex w-full items-center gap-2 rounded-field border border-gold/40 bg-bg-1 px-3 py-1.5 text-left">
              <Crown className="h-4 w-4 shrink-0 text-gold" />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-gold">FC-ZONE VIP — {offer}</span>
              <ChevronDown className="h-4 w-4 shrink-0 rotate-180 text-gold" />
            </motion.button>
          ) : (
            <motion.div key="banner" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.22, ease: ease.out }}
              className="relative overflow-hidden rounded-panel border border-gold/40 bg-bg-1 px-3 py-3 sm:px-4">
              {/* faint pitch lines: texture behind the text, not a mascot */}
              <PitchLines aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-[.05]" />
              <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3 pe-9 sm:pe-0">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[4px] border border-gold/40 text-gold"><Crown className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[.06em] text-gold">FC-ZONE VIP</div>
                    <div className="mt-0.5 text-[14px] font-semibold leading-snug text-fg-1 sm:text-[15px]">{offer}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" aria-expanded={perksOpen} onClick={() => setPerksOpen(o => !o)}
                    className="pressable inline-flex h-9 items-center gap-1 rounded-field px-2.5 text-[12.5px] font-medium text-fg-2 hover:bg-bg-3 hover:text-fg-1">
                    All perks · {BENEFITS.length}<ChevronDown className={`h-4 w-4 transition-transform duration-hover ease-out ${perksOpen ? "rotate-180" : ""}`} />
                  </button>
                  <button type="button" onClick={onOpenVip}
                    className="pressable inline-flex h-9 items-center gap-1.5 rounded-field bg-gold px-3.5 text-[13px] font-bold text-[#1F1500] hover:bg-gold-light">
                    <Crown className="h-4 w-4" />Subscribe
                  </button>
                </div>
                <button type="button" aria-label="Collapse" onClick={collapse}
                  className="pressable absolute end-0 top-0 grid h-9 w-9 place-items-center rounded-[4px] text-fg-3 hover:bg-bg-3 hover:text-fg-1 sm:static">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <AnimatePresence initial={false}>
                {perksOpen && (
                  <motion.div key="perks" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2, ease: ease.out }} className="relative overflow-hidden">
                    <div className="flex flex-wrap gap-1.5 pt-3">
                      {BENEFITS.map(b => (
                        <button key={b.title} type="button" onClick={() => setDetail(b)}
                          className={`pressable inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${b.tab === activeTab ? "border-gold/60 bg-gold/[.12] text-gold hover:bg-gold/[.2]" : "border-line bg-bg-2 text-fg-2 hover:border-gold/40 hover:text-fg-1"}`}>
                          <b.icon className="h-3.5 w-3.5" />{b.title}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Modal open={!!detail} onClose={() => setDetail(null)} label={detail?.title || "FC-ZONE VIP"} accent="#D2A441" width={420}>
        {detail && (
          <Card tone={2} pad="lg" accent spot="210 164 65" className="text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-card border border-gold/40 text-gold">
              <detail.icon className="h-8 w-8" />
            </span>
            <div className="mt-4 text-[11px] font-black uppercase tracking-[.06em] text-gold">FC-ZONE VIP PERK</div>
            <h3 className="mt-1 font-display text-[20px] font-bold uppercase leading-tight text-fg-1">{detail.title}</h3>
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
