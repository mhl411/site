import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, X, ChevronDown, ShieldCheck, TrendingUp, Flame, Users, Dices, Zap, Gift } from "lucide-react";
import { ease } from "../motion.js";

// Per-tab teaser line — only the sentence changes, the banner around it stays the same.
// "guides" and "vip" are intentionally excluded by the caller: guides is the site's one real,
// paid product (kept free of the demo-VIP pitch, same reasoning as Disclaimer/SimulationBadge
// being hidden there — see pack-site-guides.md), and "vip" is the subscription page itself.
const OFFERS = {
  store: "Доступ к VIP-пакам с повышенным дропом и ранний вход в новые дропы",
  coins: "Покупай монеты по цене от поставщика + приоритет доставки без очереди",
  club: "Несгораемые монеты и расширенный Сейф на 11 игроков в новый сезон",
  arcade: "Отдельное VIP Wheel без пустых секторов — только монеты, паки и топ-карты",
  race: "Включи множитель 2X на весь оборот и забирай призовые места вдвое быстрее",
  sbc: "Получай еженедельные дивиденды на баланс и участвуй в ежедневном VIP-розыгрыше 2 000 000 монет",
  draft: "Получай еженедельные дивиденды на баланс и участвуй в ежедневном VIP-розыгрыше 2 000 000 монет",
};
const DEFAULT_OFFER = "Подпишись на FC-ZONE VIP и получи все 8 преимуществ сразу";

const BENEFITS = [
  { icon: ShieldCheck, tab: null, title: "Несгораемые монеты + Сейф на 11" },
  { icon: TrendingUp, tab: null, title: "Дивиденды каждую неделю" },
  { icon: Flame, tab: "coins", title: "Цена от поставщика" },
  { icon: Users, tab: null, title: "VIP-розыгрыш 2 000 000" },
  { icon: Dices, tab: "arcade", title: "VIP Wheel без мусора" },
  { icon: Gift, tab: "store", title: "VIP-паки + ранний доступ" },
  { icon: Zap, tab: "coins", title: "Приоритет на заказы" },
  { icon: Crown, tab: "race", title: "Множитель 2X в Гонке" },
];

const COLLAPSE_KEY = "z1_vip_promo_collapsed";
const DAY = 86400000;

// A full-width banner pinned to the top of every page it's shown on (right after <main>
// opens — see App.jsx) so it reads at a glance, not a corner pop-up that needs a click to
// see what's inside it. All 8 perks show as chips immediately; the one relevant to the
// current tab is highlighted gold. Collapses to a slim bar for the rest of the browser
// session (sessionStorage), one tap to bring the full banner back.
export default function VipPromoFloatingCard({ activeTab, vipSub, onOpenVip }) {
  const [collapsed, setCollapsed] = useState(() => { try { return sessionStorage.getItem(COLLAPSE_KEY) === "1"; } catch { return false; } });

  const active = !!vipSub?.active;
  const daysLeft = active && vipSub.expiresAt ? (vipSub.expiresAt - Date.now()) / DAY : Infinity;
  const expiring = active && daysLeft <= 3;
  const show = (!active || expiring) && activeTab !== "vip" && activeTab !== "guides";

  if (!show) return null;

  const offer = expiring ? "Продлить VIP, чтобы сохранить монеты и сейф" : (OFFERS[activeTab] || DEFAULT_OFFER);
  const collapse = () => { setCollapsed(true); try { sessionStorage.setItem(COLLAPSE_KEY, "1"); } catch {} };
  const expand = () => { setCollapsed(false); try { sessionStorage.removeItem(COLLAPSE_KEY); } catch {} };

  return (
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
            className="relative overflow-hidden rounded-panel border border-gold/35 bg-[#151A23] p-4 sm:p-5">
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70" style={{ background: "radial-gradient(55% 90% at 8% 0%, rgb(245_158_11/.12), transparent 65%)" }} />
            <button type="button" aria-label="Свернуть" onClick={collapse}
              className="pressable absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-full text-fg-3 hover:bg-white/[.06] hover:text-fg-1"><X className="h-4 w-4" /></button>
            <div className="relative flex items-start gap-3 pr-9">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gold/15 text-gold"><Crown className="h-5 w-5" /></span>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-gold">FC-ZONE VIP</div>
                <div className="mt-0.5 text-[14px] font-semibold leading-snug text-fg-1 sm:text-[15px]">{offer}</div>
              </div>
            </div>
            <div className="relative mt-4 flex flex-wrap gap-1.5">
              {BENEFITS.map(b => (
                <span key={b.title}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${b.tab === activeTab ? "border-gold/60 bg-gold/[.12] text-gold" : "border-line bg-bg-0/60 text-fg-2"}`}>
                  <b.icon className="h-3 w-3" />{b.title}
                </span>
              ))}
            </div>
            <button type="button" onClick={onOpenVip}
              className="pressable relative mt-4 inline-flex items-center gap-1.5 rounded-field bg-gold px-4 py-2 text-[13px] font-bold text-[#2b1a00] hover:brightness-105">
              <Crown className="h-4 w-4" />Оформить FC-ZONE VIP
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
