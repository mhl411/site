import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, X, ChevronRight, ShieldCheck, TrendingUp, Flame, Users, Dices, Zap, Gift } from "lucide-react";
import { Card, CardHeader, Badge, Button, Modal } from "../ui/index.js";

// Per-tab teaser line — only the sentence changes, the card/drawer around it stays the same.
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
  { icon: ShieldCheck, tab: null, title: "Несгораемые монеты + Сейф на 11 игроков", text: "Баланс и состав переносятся в новый сезон." },
  { icon: TrendingUp, tab: null, title: "Еженедельные дивиденды", text: "Пассивный % на остаток монет каждую неделю." },
  { icon: Flame, tab: "coins", title: "Цена от поставщика", text: "Закрытый прайс на монеты ниже обычного." },
  { icon: Users, tab: null, title: "Ежедневный VIP-розыгрыш", text: "2 000 000 монет, прозрачный шанс каждый день." },
  { icon: Dices, tab: "arcade", title: "VIP Wheel без мусора", text: "Закрытое колесо с крупными призами." },
  { icon: Gift, tab: "store", title: "VIP-паки и ранний доступ", text: "Эксклюзивные паки с высоким дропом." },
  { icon: Zap, tab: "coins", title: "Приоритет на заказы и выводы", text: "Обработка заявок в топе админки." },
  { icon: Crown, tab: "race", title: "Множитель 2X в Гонке по обороту", text: "Двойной прогресс в лидерборде." },
];

const COLLAPSE_KEY = "z1_vip_promo_collapsed";
const DAY = 86400000;

export default function VipPromoFloatingCard({ activeTab, vipSub, onOpenVip }) {
  const [collapsed, setCollapsed] = useState(() => { try { return sessionStorage.getItem(COLLAPSE_KEY) === "1"; } catch { return false; } });
  const [drawer, setDrawer] = useState(false);

  const active = !!vipSub?.active;
  const daysLeft = active && vipSub.expiresAt ? (vipSub.expiresAt - Date.now()) / DAY : Infinity;
  const expiring = active && daysLeft <= 3;
  const show = (!active || expiring) && activeTab !== "vip" && activeTab !== "guides";

  useEffect(() => { if (!show) setDrawer(false); }, [show]);

  if (!show) return null;

  const offer = expiring ? "Продлить VIP, чтобы сохранить монеты и сейф" : (OFFERS[activeTab] || DEFAULT_OFFER);
  const collapse = () => { setCollapsed(true); try { sessionStorage.setItem(COLLAPSE_KEY, "1"); } catch {} };
  const expand = () => { setCollapsed(false); try { sessionStorage.removeItem(COLLAPSE_KEY); } catch {} };

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 z-[58]" style={{ bottom: "calc(var(--bottom-nav) + 12px)" }}>
        <div className="mx-auto flex max-w-content justify-start px-3 sm:px-6">
          <AnimatePresence mode="wait" initial={false}>
            {collapsed ? (
              <motion.button key="chip" type="button" onClick={expand} aria-label="FC-ZONE VIP"
                initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.18 }}
                className="pressable pointer-events-auto grid h-11 w-11 place-items-center rounded-full border border-gold/40 bg-[#151A23] text-gold shadow-[0_8px_24px_-8px_rgb(0_0_0/.6)]">
                <Crown className="h-5 w-5" />
              </motion.button>
            ) : (
              <motion.button key="card" type="button" onClick={() => setDrawer(true)}
                initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} transition={{ duration: 0.22 }}
                className="pressable pointer-events-auto flex max-w-[min(360px,calc(100vw-1.5rem))] items-center gap-2.5 rounded-[14px] border border-gold/35 bg-[#151A23] py-2.5 pl-3 pr-2 text-left shadow-[0_12px_32px_-12px_rgb(0_0_0/.7)]">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold/15 text-gold"><Crown className="h-4.5 w-4.5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-gold">FC-ZONE VIP</span>
                  <span className="block truncate text-[12.5px] leading-tight text-fg-2 sm:whitespace-normal sm:text-[13px]">{offer}</span>
                </span>
                <span className="flex shrink-0 items-center gap-0.5">
                  <span className="grid h-8 w-8 place-items-center rounded-full text-gold"><ChevronRight className="h-4 w-4" /></span>
                  <span role="button" tabIndex={0} aria-label="Свернуть" onClick={e => { e.stopPropagation(); collapse(); }}
                    onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.stopPropagation(); collapse(); } }}
                    className="pressable grid h-8 w-8 place-items-center rounded-full text-fg-3 hover:bg-white/[.06] hover:text-fg-1"><X className="h-3.5 w-3.5" /></span>
                </span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <Modal open={drawer} onClose={() => setDrawer(false)} label="FC-ZONE VIP" title="FC-ZONE VIP" accent="#F59E0B" width={420}>
        <div className="space-y-4">
          <p className="rounded-field border border-gold/25 bg-gold/[.06] px-3 py-2.5 text-small font-semibold text-gold">{offer}</p>
          <div className="space-y-2">
            {BENEFITS.map(b => (
              <Card key={b.title} tone={1} pad="sm" className={b.tab === activeTab ? "!border-gold/50 !bg-gold/[.06]" : ""}>
                <CardHeader icon={<b.icon className="h-4 w-4" />} title={b.title} />
                <p className="mt-1 text-[12.5px] text-fg-3">{b.text}</p>
              </Card>
            ))}
          </div>
          <Button variant="gold" size="lg" block icon={<Crown className="h-4 w-4" />} onClick={() => { setDrawer(false); onOpenVip(); }}>
            Оформить FC-ZONE VIP
          </Button>
        </div>
      </Modal>
    </>
  );
}
