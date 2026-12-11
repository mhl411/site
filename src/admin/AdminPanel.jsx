// Z1 LiveOps / Admin Control Panel. Its own page, admin.html (src/admin/main.jsx); the site
// links to it only from the account menu of an admin account. Every change is saved in localStorage (live.js) and applied
// to the site at once, in this tab and in every other open tab.
// Demo only: the admin role is checked in the browser. A real deployment needs server-side checks.
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard, ClipboardList, SlidersHorizontal, Package, Users, ArrowLeft, Sparkles, Wrench, BellRing,
  Coins, TrendingUp, MonitorSmartphone, Receipt, RotateCcw, Gamepad2, Monitor, Gamepad, Disc3, ShieldAlert, Zap, Radio, Menu, X, PiggyBank, AlertTriangle, Plus, Headset, Wallet,
  Swords, Trophy, ShieldCheck, Check, MessageSquareWarning, Send, Loader2, LogOut, Vault, Crown, Puzzle, GitBranch, GraduationCap, Shield,
} from "lucide-react";
import { adminExecuteDailyDraw, adminProcessSeasonRollover } from "../vip.js";
import SupportDesk, { waitingCount } from "./SupportDesk.jsx";
import { useTickets, useOperatorHeartbeat } from "../support.js";
import { useLive, setLive, DEFAULTS, DEFAULT_RATES } from "../live.js";
import { lastDays, openTabs, resetMetrics, readLedger, resetLedger } from "../metrics.js";
import { ADMIN_STATUS, statusOf, ISSUE_TEMPLATES, sendOrderIssueEmail, syncAdminSetOrder } from "../orders.js";
import { ARCADE_ECONOMY_CONFIG as AC, rtpOf, PLINKO_RTP, simulateRtp, plinkoChance, RTP_MIN, RTP_MAX } from "../arcadeEconomy.js";
import { PRIZES } from "../components/BonusWheel.jsx";
import { backend } from "../auth.js";
import { fmt } from "../data.js";
import LogoMark from "../components/LogoMark.jsx";
import { Panel, Switch, Field, Num, Select, Slider, Btn, Pill, Table, Text, Area, fmtK } from "./kit.jsx";
import { useBank, setBank, BANK_DEFAULTS, health, lowReserve, maxStake, evoCap, free } from "../bank.js";
import { PacksSection, ContentSection, PromosSection, UsersSection, Dialog } from "./AdminCatalog.jsx";
import PlayerDropMatrix from "./PlayerDropMatrix.jsx";
import DraftControl from "./DraftControl.jsx";
import RacePrizes from "./RacePrizes.jsx";
import ReportsSecurity from "./ReportsSecurity.jsx";
import { logAdminAction } from "../auditLog.js";

// The admin shell's top-level sections now mirror the site's own main nav tabs 1:1 (same ids,
// same order, same Russian label where the site itself has one — see src/components/Header.jsx's
// NAV export and src/translations.js's nav.* keys) so an operator instantly knows which admin
// section matches which part of the site. "vip" has no site nav entry any more (it moved to a
// floating edge tab, VipEdgeTab.jsx) but keeps its admin section since it's still a whole feature
// to run. "Overview", "Users & Balances", "Support" and "Reports & Security" are cross-cutting
// LiveOps tools that don't belong to any one site tab, so they sit in their own group below.
const NAV = [
  { id: "store", label: "Магазин (Store/Packs)", short: "Магазин", icon: Package, group: "site" },
  { id: "coins", label: "Монеты (Coin Shop + Orders)", short: "Монеты", icon: Coins, group: "site" },
  { id: "arcade", label: "Аркада (Arcade)", short: "Аркада", icon: Gamepad2, group: "site" },
  { id: "sbc", label: "Испытания (SBC)", short: "Испытания", icon: Puzzle, group: "site" },
  { id: "draft", label: "Драфт (Draft)", short: "Драфт", icon: Swords, group: "site" },
  { id: "race", label: "Гонка (Race + Ranks)", short: "Гонка", icon: Trophy, group: "site" },
  { id: "bracket", label: "Bracket (Predictions)", short: "Bracket", icon: GitBranch, group: "site" },
  { id: "club", label: "Клуб (Club: Vault)", short: "Клуб", icon: Shield, group: "site" },
  { id: "guides", label: "Guides", short: "Guides", icon: GraduationCap, group: "site" },
  { id: "vip", label: "FC-ZONE VIP", short: "VIP", icon: Crown, group: "site" },
  { id: "overview", label: "Overview & Live Metrics", short: "Overview", icon: LayoutDashboard, group: "system" },
  { id: "users", label: "Users & Balances", short: "Users", icon: Users, group: "system" },
  { id: "support", label: "Support (Live Chat)", short: "Support", icon: Headset, group: "system" },
  { id: "security", label: "Reports & Security", short: "Security", icon: ShieldCheck, group: "system" },
];
const NAV_GROUPS = [["site", "Разделы сайта · Site tabs"], ["system", "Система · Users & Security"]];

export default function AdminPanel({ s, setS, user, onExit, onSignOut, onToast, escToExit = false }) {
  const L = useLive();
  const bank = useBank(), low = lowReserve(bank);
  const { list: tickets } = useTickets("op"), waiting = waitingCount(tickets);
  useOperatorHeartbeat(); // visitors see "Operator online" while this panel is open
  const [sec, setSec] = useState(() => sessionStorage.getItem("z1_admin_tab") || "overview");
  const [nav, setNav] = useState(false);
  const [saved, setSaved] = useState(0);
  useEffect(() => { sessionStorage.setItem("z1_admin_tab", sec); }, [sec]);
  useEffect(() => { document.documentElement.style.overflow = "hidden"; return () => { document.documentElement.style.overflow = ""; }; }, []);
  useEffect(() => { if (!escToExit) return undefined; const k = e => e.key === "Escape" && !document.querySelector("[data-admin-modal]") && onExit(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onExit]);
  // every save flashes the "Saved · live" chip; a label also writes one line to the Audit Log
  // (Reports & Security tab) — not every single keystroke, only the actions worth a record of.
  const save = (patch, label) => { setLive(patch); setSaved(t => t + 1); if (label) logAdminAction(label); };
  const props = { L, save, s, setS, user, onToast };
  const cur = NAV.find(n => n.id === sec) || NAV[0];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
      className="fixed inset-0 z-[120] flex bg-bg-0 text-fg-1" role="dialog" aria-modal="true" aria-label="Admin panel">
      {/* sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-20 flex w-[264px] flex-col border-r border-line bg-bg-1 transition-transform duration-300 lg:static lg:translate-x-0 ${nav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-4">
          <LogoMark className="h-9 w-9" />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="font-display text-[19px] font-bold tracking-[.08em]">Z<span className="text-brand">1</span></div>
            <div className="text-[10px] font-bold uppercase tracking-[.22em] text-gold">LiveOps Console</div>
          </div>
          <button type="button" className="grid h-8 w-8 place-items-center rounded-lg text-fg-3 hover:bg-white/5 lg:hidden" onClick={() => setNav(false)} aria-label="Close menu"><X className="h-4 w-4" /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_GROUPS.map(([g, gLabel]) => (
            <div key={g} className="mb-1">
              <div className="mb-1 mt-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-fg-3 first:mt-0">{gLabel}</div>
              {NAV.filter(n => n.group === g).map(n => {
                const i = NAV.indexOf(n);
                const on = n.id === sec;
                return (
                  <button key={n.id} type="button" onClick={() => { setSec(n.id); setNav(false); window.scrollTo({ top: 0, behavior: "instant" }); }} aria-current={on ? "page" : undefined}
                    className={`relative flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-[13.5px] font-medium transition-colors ${on ? "text-fg-1" : "text-fg-3 hover:bg-white/[.04] hover:text-fg-2"}`}>
                    {on && <motion.span layoutId="admin-nav" className="absolute inset-0 rounded-[10px] bg-brand/10 ring-1 ring-inset ring-brand/25" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
                    <span className="relative font-mono text-[10px] text-fg-3">{i + 1}</span>
                    <n.icon className={`relative h-[18px] w-[18px] shrink-0 ${on ? "text-brand" : ""}`} />
                    <span className="relative truncate whitespace-nowrap">{n.label}</span>
                    {n.id === "support" && waiting > 0 && <span className="relative ml-auto grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-danger px-1.5 text-[11px] font-bold text-white">{waiting}</span>}
                    {n.id === "arcade" && low && <span className="relative ml-auto h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-gold" title="Low payout reserve" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        {low && (
          <button type="button" onClick={() => { setSec("arcade"); setNav(false); window.scrollTo({ top: 0, behavior: "instant" }); }} className="mx-3 mb-2 flex items-start gap-2 rounded-[10px] border border-gold/40 bg-gold/10 px-3 py-2 text-left text-[12px] text-gold">
            <AlertTriangle className="mt-px h-4 w-4 shrink-0" />
            <span><b className="block">Low payout reserve</b>Prize pool {fmtK(bank.pool)} is within 10% of the {fmtK(bank.floor)} floor.</span>
          </button>
        )}
        <div className="space-y-2 border-t border-line p-3">
          <div className="flex items-center gap-2 rounded-[10px] bg-white/[.03] px-3 py-2 text-[12px]">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gold/15 font-bold text-gold">{(user?.nickname || "A")[0].toUpperCase()}</span>
            <span className="min-w-0 flex-1"><b className="block truncate text-fg-1">{user?.nickname}</b><span className="text-fg-3">Role: ADMIN</span></span>
          </div>
          <Btn tone="brand" icon={ArrowLeft} className="w-full" onClick={onExit}>Back to site</Btn>
          {onSignOut && <Btn tone="ghost" icon={LogOut} className="w-full" onClick={onSignOut}>Sign out</Btn>}
        </div>
      </aside>
      {nav && <div className="fixed inset-0 z-10 bg-black/60 lg:hidden" onClick={() => setNav(false)} />}

      {/* main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-line bg-bg-1/70 px-4 py-3 backdrop-blur sm:px-6">
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-line lg:hidden" onClick={() => setNav(true)} aria-label="Open menu"><Menu className="h-4 w-4" /></button>
          <div className="min-w-0 flex-1">
            <div className="text-[10.5px] font-bold uppercase tracking-[.2em] text-fg-3">Admin panel · section {NAV.indexOf(cur) + 1} of {NAV.length}</div>
            <h2 className="truncate font-display text-[1.6rem] font-bold uppercase leading-none tracking-wide">{cur.label}</h2>
          </div>
          <AnimatePresence mode="popLayout">
            <motion.span key={saved} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="hidden items-center gap-1.5 rounded-full bg-emerald/10 px-3 py-1 text-[12px] font-semibold text-emerald ring-1 ring-inset ring-emerald/25 sm:flex">
              <Radio className="h-3.5 w-3.5" />{saved ? "Saved · live on site" : "Live sync on"}
            </motion.span>
          </AnimatePresence>
          <Btn tone="ghost" icon={ArrowLeft} onClick={onExit} className="hidden sm:inline-flex">Back to site</Btn>
        </header>
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
          <AnimatePresence mode="wait">
            <motion.div key={sec} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }} className="mx-auto max-w-[1280px]">
              {sec === "overview" ? <Overview {...props} />
                : sec === "store" ? <StoreSection {...props} />
                : sec === "coins" ? <CoinsSection {...props} />
                : sec === "arcade" ? <ArcadeSection {...props} />
                : sec === "sbc" ? <ContentSection {...props} />
                : sec === "draft" ? <DraftControl {...props} />
                : sec === "race" ? <RacePrizes {...props} />
                : sec === "bracket" ? <BracketSection {...props} />
                : sec === "club" ? <SeasonCarryoverPanel {...props} />
                : sec === "guides" ? <GuidesSection {...props} />
                : sec === "vip" ? <VipPanel {...props} />
                : sec === "support" ? <SupportDesk {...props} />
                : sec === "security" ? <ReportsSecurity {...props} />
                : <UsersSection {...props} />}
            </motion.div>
          </AnimatePresence>
          <p className="mx-auto mt-8 max-w-[1280px] text-[11.5px] leading-relaxed text-fg-3">
            Demo LiveOps console: all numbers are Z1 demo coins and points in this browser. Settings are stored in localStorage and the admin role is checked on the client,
            so a production build must move both to a server (Supabase / Firebase) with real role checks.
          </p>
        </main>
      </div>
    </motion.div>
  );
}

// ---------------------------------------------------------------- 1. overview
function useTick(ms = 2000) { const [t, setT] = useState(Date.now()); useEffect(() => { const i = setInterval(() => setT(Date.now()), ms); const f = () => setT(Date.now()); window.addEventListener("z1:metrics", f); return () => { clearInterval(i); window.removeEventListener("z1:metrics", f); }; }, [ms]); return t; }

function Kpi({ icon: Icon, label, value, sub, tone = "brand", delay = 0 }) {
  const c = { brand: "text-brand bg-brand/10", gold: "text-gold bg-gold/10", emerald: "text-emerald bg-emerald/10", info: "text-info bg-info/10" }[tone];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.35 }}
      className="relative overflow-hidden rounded-[16px] border border-line bg-bg-1/80 p-4 shadow-hairline">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3"><span className={`grid h-7 w-7 place-items-center rounded-[8px] ${c}`}><Icon className="h-4 w-4" /></span>{label}</div>
      <div className="num mt-3 font-display text-[2.1rem] font-black leading-none text-fg-1">{value}</div>
      <div className="mt-1.5 text-[12px] text-fg-3">{sub}</div>
    </motion.div>
  );
}

function Overview({ L, save, s }) {
  const t = useTick();
  const days = useMemo(() => lastDays(7), [t]);
  const users = useMemo(() => backend.listUsers(), [t]);
  const sum = k => days.reduce((a, d) => a + d[k], 0);
  const orders = s.orders || [];
  const max = Math.max(1, ...days.map(d => d.turnover));
  const modes = [["Packs", sum("packs"), "#fcd34d"], ["Arcade", sum("arcade"), "#19f5a6"], ["Draft", sum("draft"), "#a855f7"]];
  const modesTotal = Math.max(1, modes.reduce((a, m) => a + m[1], 0));
  const pending = orders.filter(o => !o.credited && statusOf(o) !== "cancelled" && statusOf(o) !== "completed").length;
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Coins} label="Coin turnover · 7 days" value={fmtK(sum("turnover"))} sub={`Today ${fmtK(days[6].turnover)} demo coins`} tone="gold" />
        <Kpi icon={TrendingUp} label="Platform margin · 7 days" value={fmtK(sum("margin"))} sub="Packs + Draft entries + arcade stakes − payouts" tone="emerald" delay={0.05} />
        <Kpi icon={MonitorSmartphone} label="Online now" value={openTabs()} sub={`Open site tabs in this browser — ${users.filter(u => u.verified).length} registered accounts`} tone="info" delay={0.1} />
        <Kpi icon={Receipt} label="Orders created" value={orders.length} sub={`${pending} waiting — ${sum("orders")} in the last 7 days`} delay={0.15} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <Panel title="Coin turnover, last 7 days" icon={TrendingUp} desc="Demo coins spent on packs, arcade stakes, Draft entries and credited Coin Shop orders."
          right={<Btn size="sm" icon={RotateCcw} onClick={() => resetMetrics()}>Reset stats</Btn>}>
          <div className="flex h-56 items-end gap-2 sm:gap-3">
            {days.map((d, i) => (
              <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="num text-[11px] font-semibold text-fg-2">{d.turnover ? fmtK(d.turnover) : ""}</span>
                <div className="relative w-full flex-1">
                  <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: Math.max(0.015, d.turnover / max) }} transition={{ delay: i * 0.05, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                    className={`absolute inset-x-0 bottom-0 h-full origin-bottom rounded-t-[8px] ${i === 6 ? "bg-[linear-gradient(180deg,rgb(var(--brand)),rgb(var(--brand)/.35))]" : "bg-[linear-gradient(180deg,rgb(var(--gold)/.85),rgb(var(--gold)/.2))]"}`} />
                  {d.margin > 0 && <motion.div initial={{ scaleY: 0 }} animate={{ scaleY: Math.min(1, d.margin / max) }} transition={{ delay: i * 0.05 + 0.2, duration: 0.6 }}
                    className="absolute inset-x-[30%] bottom-0 h-full origin-bottom rounded-t-[4px] bg-emerald/80" title={`Margin ${fmt(d.margin)}`} />}
                </div>
                <span className={`text-[11px] font-semibold ${i === 6 ? "text-brand" : "text-fg-3"}`}>{i === 6 ? "Today" : d.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-[11.5px] text-fg-3"><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-gold" />Turnover</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-emerald" />Margin</span></div>
        </Panel>

        <Panel title="Mode popularity" icon={Gamepad2} desc="Packs opened, arcade rounds and Draft runs in the last 7 days.">
          <div className="flex h-4 overflow-hidden rounded-full bg-white/[.06]">
            {modes.map(([k, v, c]) => <motion.div key={k} initial={{ width: 0 }} animate={{ width: `${(v / modesTotal) * 100}%` }} transition={{ duration: 0.7 }} style={{ background: c }} />)}
          </div>
          <ul className="mt-4 space-y-3">
            {modes.map(([k, v, c]) => (
              <li key={k} className="flex items-center gap-3">
                <i className="h-3 w-3 rounded-sm" style={{ background: c }} />
                <span className="flex-1 text-[14px] text-fg-2">{k}</span>
                <b className="num text-[14px]">{v}</b>
                <span className="num w-12 text-right text-[12px] text-fg-3">{Math.round((v / modesTotal) * 100)}%</span>
              </li>
            ))}
          </ul>
          {modesTotal === 1 && !modes.some(m => m[1]) && <p className="mt-4 text-[12px] text-fg-3">No activity recorded yet. Open a pack or play an arcade round and it shows here.</p>}
        </Panel>
      </div>

      <Panel title="Global switches" icon={Zap} desc="One click, live on every open tab of the site.">
        <div className="grid gap-3 md:grid-cols-3">
          <Switch icon={Sparkles} tone="gold" on={L.happyHour} onChange={v => save({ happyHour: v })} label="Happy hour · +20% bonus" desc="+20% coins on every Coin Shop order and a banner in the header." />
          <Switch icon={Wrench} tone="danger" on={L.maintenance} onChange={v => save({ maintenance: v })} label="Maintenance mode" desc="Visitors see the maintenance screen. Admins keep access." />
          <Switch icon={BellRing} on={L.liveToasts} onChange={v => save({ liveToasts: v })} label="Live pop-up notifications" desc="The visitor's own pulls, wins and credited orders, bottom left." />
        </div>
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------- 2. orders & rates
const PLAT = [{ id: "ps", label: "PlayStation 4/5", icon: Gamepad2 }, { id: "xbox", label: "Xbox", icon: Gamepad }, { id: "pc", label: "PC", icon: Monitor }];
const STATUS_TONE = { pending: "gold", processing: "info", completed: "emerald", error: "danger", cancelled: "danger" };
// The 5 operator queues. "pending"/"processing"/"completed"/"cancelled" are the same ids the
// rest of the app already uses for an order (statusOf/ADMIN_STATUS in orders.js); "error" is new.
const ORDER_TABS = [
  { id: "pending", label: "Новые" },
  { id: "processing", label: "Подтвержденные / В работе" },
  { id: "completed", label: "Завершенные" },
  { id: "error", label: "С ошибкой" },
  { id: "cancelled", label: "Отклоненные" },
];

function OrdersSection({ L, save, s, setS, onToast }) {
  useTick(1000);
  const orders = s.orders || [];
  const [q, setQ] = useState("");
  const [tab, setTab] = useState("pending");
  const [issueFor, setIssueFor] = useState(null);
  // Elite / Legend VIP orders (priority queue) come first while they are still open.
  const open = o => !o.credited && statusOf(o) !== "cancelled" && statusOf(o) !== "completed";
  const byTab = o => statusOf(o) === tab;
  const counts = Object.fromEntries(ORDER_TABS.map(t => [t.id, orders.filter(o => statusOf(o) === t.id).length]));
  const list = orders.filter(byTab).filter(o => !q || `${o.id} ${o.user || ""} ${o.platform}`.toLowerCase().includes(q.toLowerCase()))
    .map((o, i) => ({ o, i })).sort((a, b) => (open(b.o) && b.o.priority) - (open(a.o) && a.o.priority) || a.i - b.i).map(x => x.o);
  // One place for every status change: applies the refund that "Rejected" always carries, and
  // (when `issue` is given) attaches the operator's message for the player's order history.
  // Orders are global/account-independent (src/orders.js), so a refund can't just land on "the"
  // wallet the way a single shared store used to allow — it's queued on the order's own account
  // via backend.refundOrder and applied the next time that account is signed in on the site
  // (same "queued grant" pattern already used for admin coin adjustments and race prizes).
  const setStatus = (id, status, issue = null) => setS(v => {
    const o = (v.orders || []).find(x => x.id === id); if (!o || o.credited) return v;
    const refund = status === "cancelled" && !o.refunded ? o.price || 0 : 0;
    const back = refund && o.bonusUsed ? o.bonusUsed : 0;
    if (refund && o.userId) backend.refundOrder(o.userId, { points: refund, bonusBack: back, note: `Order ${id} cancelled` });
    syncAdminSetOrder(id, { status, ...(refund ? { refunded: true } : {}), ...(issue ? { issue } : {}) });
    // Stamped locally too (not just by the server once its write lands) so the next poll — which
    // may well land before that write does — compares against a fresh timestamp instead of the
    // order's old one, and so keeps this change instead of reverting it (see src/orders.js's
    // mergeRemote and supabase/orders.sql's _syncedAt).
    return { ...v, orders: v.orders.map(x => (x.id === id ? { ...x, status, ...(refund ? { refunded: true } : {}), ...(issue ? { issue } : {}), _syncedAt: Date.now() } : x)) };
  });
  const quickSet = (o, status, label) => { setStatus(o.id, status); onToast?.(`${o.id}: ${label}`); logAdminAction(`Заказ ${o.id} → ${label}`); };
  return (
    <div className="space-y-5">
      <Panel title="Все заказы" icon={ClipboardList} desc="Изменения статуса сразу отражаются в трекере заказов игрока и в Клубе → История заявок. «Завершён» зачисляет монеты; «Отклонён» возвращает баллы."
        right={<div className="flex w-full flex-wrap items-center gap-2 sm:w-auto"><Text placeholder="Поиск по ID, нику, платформе" value={q} onChange={e => setQ(e.target.value)} className="sm:w-64" /></div>}>
        <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {ORDER_TABS.map(t => (
            <button key={t.id} type="button" onClick={() => setTab(t.id)}
              className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12.5px] font-bold transition-colors ${tab === t.id ? "border-brand/50 bg-brand/15 text-brand" : "border-line text-fg-2 hover:bg-white/5"}`}>
              {t.id === "pending" && counts.pending > 0 && <span className="relative mr-0.5 flex h-1.5 w-1.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" /><span className="relative h-1.5 w-1.5 rounded-full bg-gold" /></span>}
              {t.id === "completed" && <Check className="h-3.5 w-3.5 text-emerald" />}
              {t.label}
              <span className={`ml-1 rounded-full px-1.5 py-0.5 text-[10.5px] ${tab === t.id ? "bg-brand/25" : "bg-white/10"}`}>{counts[t.id] || 0}</span>
            </button>
          ))}
        </div>
        <Table head={["Заказ", "Пользователь", "Платформа", "Монеты", "Цена", "Создан", "Статус", "Действия"]} empty={list.length ? null : "В этой очереди нет заказов."} min={960}>
          {list.map(o => {
            const st = statusOf(o);
            return (
              <tr key={o.id}>
                <td className="num font-mono text-[12.5px] font-semibold">{o.id}</td>
                <td>{o.user ? <b className="text-fg-1">{o.user}</b> : <span className="text-fg-3">гость</span>}
                  {/* Badge shows whenever o.priority is true (a loyalty tier OR an active FC-ZONE
                      VIP subscription — see supabase/vip.sql's create_order), not only for a
                      named tier above Starter, so a VIP subscriber on a low-volume account still
                      gets a visible badge here. */}
                  {(o.priority || (o.rank && o.rank !== "Starter")) && <div className="mt-0.5 flex items-center gap-1"><Pill tone={o.priority ? "gold" : "info"}>{o.priority ? `${o.rank && o.rank !== "Starter" ? o.rank + " · " : ""}приоритет VIP` : o.rank}</Pill></div>}</td>
                <td className="text-fg-2">{o.platform}</td>
                <td className="num font-semibold text-gold">{fmt(o.total)}</td>
                <td className="num text-fg-2">{fmt(o.price)} баллов</td>
                <td className="whitespace-nowrap text-fg-3">{new Date(o.created).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</td>
                <td>
                  <Pill tone={STATUS_TONE[st]}>{o.credited ? "Зачислено" : st === "cancelled" ? "Возвращено" : st === "error" ? "Ждём игрока" : o.status ? "Вручную" : "Авто"}</Pill>
                  {st === "pending" && o.issue?.resolved && <div className="mt-1"><Pill tone="emerald">Исправлено пользователем</Pill></div>}
                  {st === "error" && o.issue && <div className="mt-1 max-w-[220px] truncate text-[11.5px] text-fg-3" title={o.issue.message}>{o.issue.message}</div>}
                </td>
                <td>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(st === "pending") && <Btn size="sm" tone="info" icon={Check} onClick={() => quickSet(o, "processing", "Подтверждён · в работе")}>Подтвердить</Btn>}
                    {(st === "pending" || st === "processing") && <Btn size="sm" tone="brand" icon={Check} onClick={() => quickSet(o, "completed", "Завершён ✓")}>Завершить ✓</Btn>}
                    {(st === "pending" || st === "processing" || st === "error") && <Btn size="sm" tone="danger" icon={MessageSquareWarning} onClick={() => setIssueFor(o)}>Проблема / Отклонить</Btn>}
                    {st === "completed" && <span className="text-[12px] text-fg-3">Монеты зачислены</span>}
                    {st === "cancelled" && <span className="text-[12px] text-fg-3">Баллы возвращены</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      </Panel>
      <IssueModal order={issueFor} onClose={() => setIssueFor(null)}
        onSubmit={async (status, message) => {
          const email = backend.listUsers().find(u => u.id === issueFor.userId || u.nickname === issueFor.user)?.email;
          const r = await sendOrderIssueEmail({ userEmail: email, orderId: issueFor.id, errorMessage: message });
          setStatus(issueFor.id, status, { message, at: Date.now(), seen: false, resolved: false, emailSent: !!r.sent });
          logAdminAction(`Заказ ${issueFor.id} → ${status === "cancelled" ? "Отклонён" : "Требует правок"}: ${message.slice(0, 80)}`);
          onToast?.(r.sent ? `Уведомление доставлено в аккаунт игрока и отправлено на ${email}` : `Уведомление доставлено в аккаунт игрока${email ? ` (письмо на ${email} не отправлено — проверьте Edge Function)` : " (у этого аккаунта нет email)"}`);
        }} />

      <div className="grid gap-5 xl:grid-cols-2">
        <Panel title="Base rates" icon={Coins} desc="Points per 100K coins in the Coin Shop calculator, by platform.">
          <div className="grid gap-3 sm:grid-cols-3">
            {PLAT.map(p => (
              <Field key={p.id} label={<span className="flex items-center gap-1.5"><p.icon className="h-3.5 w-3.5" />{p.label}</span>} hint={`Default ${DEFAULT_RATES[p.id]} pts`}>
                <Num min={1} max={10000} value={L.rates[p.id]} onChange={v => save(c => ({ ...c, rates: { ...c.rates, [p.id]: v === "" ? DEFAULT_RATES[p.id] : Math.max(1, v) } }))} />
              </Field>
            ))}
          </div>
          <Btn size="sm" icon={RotateCcw} className="mt-3" onClick={() => save({ rates: DEFAULT_RATES })}>Reset rates</Btn>
        </Panel>
        <Panel title="Bonus wheel & order flow" icon={Disc3} desc="When an order unlocks a free wheel spin, and how orders move.">
          <Field label="Free spin from (K coins)" hint={`Now: orders from ${fmt(L.wheelMin * 1000)} coins. Default 1,000K.`}>
            <Num min={100} max={10000} step={50} value={L.wheelMin} onChange={v => save({ wheelMin: v === "" ? 1000 : Math.max(100, Math.min(10000, v)) })} />
          </Field>
          <div className="mt-3">
            <Switch on={L.autoOrders} onChange={v => save({ autoOrders: v })} label="Auto-complete new orders"
              desc={L.autoOrders ? "New orders go through the stages by themselves in seconds." : "New orders wait as Pending until you move them here."} />
          </div>
        </Panel>
      </div>
    </div>
  );
}

// Welcome bonus + wagering: the demo-economy sign-up credit and how fast bonus money unlocks to
// a withdrawable main balance. Moved here (from the old Game Economy & RTP tab) since it's a
// wallet/coin-shop concern, not an arcade-RTP one. No real payments or withdrawals exist — this
// only governs the site's own simulated coins.
function WalletWageringPanel({ L, save }) {
  return (
    <Panel title="Wallet & wagering" icon={Wallet} desc="Controls the demo-economy welcome bonus and how fast bonus money unlocks to a withdrawable main balance. No real payments or real withdrawals exist — this only governs the site's own simulated coins.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Welcome bonus (coins)" hint="Credited once at sign-up"><Num min={0} step={5000} value={L.welcomeBonus.amount} onChange={v => save(c => ({ ...c, welcomeBonus: { ...c.welcomeBonus, amount: v === "" ? 0 : Math.max(0, v) } }))} /></Field>
        <div>
          <div className="mb-1.5 text-[12px] font-semibold text-fg-2">Welcome bonus goes to</div>
          <Select value={L.welcomeBonus.wallet} onChange={e => save(c => ({ ...c, welcomeBonus: { ...c.welcomeBonus, wallet: e.target.value } }))}>
            <option value="bonus">Bonus wallet (site-only, locks until wagered)</option>
            <option value="main">Main wallet (withdrawable immediately)</option>
          </Select>
        </div>
      </div>
      <Slider label="Wager multiplier" min={1} max={10} step={1} value={L.wagerMultiplier} onChange={v => save(c => ({ ...c, wagerMultiplier: v }))}
        color="rgb(var(--gold))" />
      <p className="mt-2 text-[11.5px] text-fg-3">A bonus-wallet win stays locked in the bonus wallet until the player has wagered {L.wagerMultiplier}× the bonus amount; it then converts to the withdrawable main wallet.</p>
    </Panel>
  );
}

// ---------------------------------------------------------------- Монеты · Coin Shop (site tab "coins")
// Mirrors the site's Coin Shop tab: order management (moved here as-is, in full, from the old
// "Orders & Rates" section — same admin_orders_list/admin_set_order RPCs, same 5 statuses), rates,
// promo codes (players redeem these in the Coin Shop's own promo field) and welcome-bonus/wagering.
function CoinsSection(props) {
  return (
    <div className="space-y-5">
      <OrdersSection {...props} />
      <WalletWageringPanel {...props} />
      <PromosSection {...props} />
    </div>
  );
}

// ---------------------------------------------------------------- Магазин · Store/Packs (site tab "store")
function StoreSection(props) {
  return (
    <div className="space-y-5">
      <PacksSection {...props} />
      <PlayerDropMatrix {...props} />
    </div>
  );
}

// ---------------------------------------------------------------- Bracket (site tab "bracket")
// No admin UI for Bracket Predictions exists yet in this codebase — admin_upsert_bracket_
// tournament / lock_bracket_tournament / settle_bracket_tournament (see src/bracket.js) have no
// admin-panel caller anywhere today. That's a separate, larger feature; this reorg only moves
// what already exists, so it's a placeholder rather than a half-built tournament editor.
function BracketSection() {
  return (
    <Panel title="Bracket Predictions · tournament admin" icon={GitBranch}
      desc="This VIP-only tournament game (src/components/BracketPredictions.jsx, src/bracket.js) has no admin UI yet in this project — creating/locking/settling a tournament calls admin_upsert_bracket_tournament / lock_bracket_tournament / settle_bracket_tournament directly from src/bracket.js, with no caller wired into this panel. Building that editor is a separate, larger pass; this section is a placeholder so operators know where it will live.">
      <p className="text-[13px] text-fg-2">Nothing to configure here yet — no settings were moved or invented for this tab.</p>
    </Panel>
  );
}

// ---------------------------------------------------------------- Guides (site tab "guides")
// The Guides & Coaching tab (training-plan PDFs, premium guide pack, tactics board, video
// reviews) is static content with no admin_config binding anywhere in the codebase today.
function GuidesSection() {
  return (
    <Panel title="Guides & Coaching · digital products" icon={GraduationCap}
      desc="The site's Guides tab is static content (training plans, the premium guide pack, the tactics board, video reviews) with nothing stored in admin_config. There is nothing configurable here, so no settings were invented for this tab.">
      <p className="text-[13px] text-fg-2">No live settings exist for Guides yet.</p>
    </Panel>
  );
}

// Operator's "report a problem" dialog for one order: a quick reason, free text, a choice of
// where the order lands (still fixable vs rejected-with-refund), and the send button that fires
// the (stubbed) email alongside the in-account notice.
function IssueModal({ order: o, onClose, onSubmit }) {
  const [msg, setMsg] = useState("");
  const [status, setStatusChoice] = useState("error");
  const [sending, setSending] = useState(false);
  useEffect(() => { if (o) { setMsg(""); setStatusChoice("error"); setSending(false); } }, [o?.id]);
  const send = async () => {
    if (!msg.trim() || sending) return;
    setSending(true);
    try { await onSubmit(status, msg.trim()); } finally { setSending(false); onClose(); }
  };
  return (
    <Dialog open={!!o} onClose={onClose} title={o ? `Сообщить о проблеме · ${o.id}` : ""} width={560}>
      {o && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {ISSUE_TEMPLATES.map(t => (
              <button key={t} type="button" onClick={() => setMsg(t)}
                className="rounded-full border border-line px-3 py-1.5 text-left text-[12px] font-semibold text-fg-2 hover:border-brand/40 hover:bg-brand/10 hover:text-fg-1">{t}</button>
            ))}
          </div>
          <Field label="Сообщение игроку"><Area value={msg} onChange={e => setMsg(e.target.value)} placeholder="Опишите, что не так с этим заказом…" /></Field>
          <Field label="Перевести заказ в статус">
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setStatusChoice("error")}
                className={`rounded-[10px] border px-3 py-2.5 text-left text-[12.5px] ${status === "error" ? "border-gold/50 bg-gold/10 text-fg-1" : "border-line text-fg-2"}`}>
                <b className="block font-semibold">С ошибкой</b>Остаётся открытым, без возврата — игрок сможет исправить и отправить заново.
              </button>
              <button type="button" onClick={() => setStatusChoice("cancelled")}
                className={`rounded-[10px] border px-3 py-2.5 text-left text-[12.5px] ${status === "cancelled" ? "border-danger/50 bg-danger/10 text-fg-1" : "border-line text-fg-2"}`}>
                <b className="block font-semibold">Отклонён</b>Баллы сразу возвращаются игроку.
              </button>
            </div>
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <Btn onClick={onClose}>Отмена</Btn>
            <Btn tone="danger" icon={sending ? Loader2 : Send} disabled={!msg.trim() || sending} onClick={send}>{sending ? "Отправка…" : "Отправить уведомление клиенту"}</Btn>
          </div>
        </div>
      )}
    </Dialog>
  );
}

// ---------------------------------------------------------------- 3. economy & RTP
const GAMES = [
  { id: "penalty", label: "Penalty Shootout", detail: () => Object.values(AC.penalty.zones).map(z => `${z.label} x${z.mult.toFixed(2)} @ ${(z.chance * 100).toFixed(1)}%`).join(" · ") },
  { id: "crossbar", label: "Crossbar Challenge", detail: () => `Net x${AC.crossbar.zones.goal.mult} @ ${AC.crossbar.zones.goal.share.toFixed(1)}% · Crossbar x${AC.crossbar.zones.bar.mult} @ ${AC.crossbar.zones.bar.share.toFixed(1)}%` },
  { id: "plinko", label: "Pitch Plinko", detail: () => `Pockets ${AC.plinko.mult.slice(0, 5).map((m, k) => `x${m} ${(plinkoChance(k) * (k < 4 ? 2 : 1) * 100).toFixed(1)}%`).join(" · ")}` },
  { id: "evolution", label: "Evolution Rush", detail: () => `Whistle ${rtpOf("evolution").toFixed(2)} / (1 − r) · ${Math.round((1 - rtpOf("evolution")) * 100)}% at once` },
  { id: "upgrade", label: "Card Upgrader", detail: () => `Chance scaling target ${(rtpOf("upgrade") * 100).toFixed(1)}% · same "outcome-first" draw as the other games` },
];
// Note: "Trophy Shuffle" was removed from the Arcade line-up earlier (per the team's own request)
// and no longer exists on the site, so it has no RTP slider here either.

// Plays 200,000 rounds with the game's own draws and shows the measured return next to the target.
function RtpTest({ game, target }) {
  const [res, setRes] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => setRes(null), [target]);
  const run = () => { setBusy(true); setTimeout(() => { const n = 200000, t0 = performance.now(), v = simulateRtp(game, n) * 100; setRes({ v, n, ms: Math.round(performance.now() - t0) }); setBusy(false); }, 30); };
  const diff = res ? res.v - target : 0;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-line pt-2.5">
      <Btn size="sm" onClick={run} disabled={busy}>{busy ? "Playing…" : "Test 200,000 rounds"}</Btn>
      {res && <span className="text-[12px] text-fg-2">Measured <b className="num text-fg-1">{res.v.toFixed(2)}%</b> vs target <b className="num">{target}%</b>
        <span className={`ml-1.5 font-semibold ${Math.abs(diff) < 0.6 ? "text-emerald" : "text-gold"}`}>({diff >= 0 ? "+" : ""}{diff.toFixed(2)})</span></span>}
    </div>
  );
}

// All-time profit of the site in demo coins, and the real RTP of each game next to its setting.
const GAME_NAMES = { penalty: "Penalty Shootout", crossbar: "Crossbar Challenge", plinko: "Pitch Plinko", evolution: "Evolution Rush" };
function ProfitPanel({ L }) {
  const t = useTick(2000);
  const l = useMemo(() => readLedger(), [t]);
  const g = k => l[k] || 0;
  const games = Object.keys(GAME_NAMES).map(id => ({ id, stake: g(`stake.${id}`), paid: g(`paid.${id}`) }));
  const stakes = games.reduce((a, x) => a + x.stake, 0), paid = games.reduce((a, x) => a + x.paid, 0);
  const rows = [
    ["Arcade: stakes − payouts", stakes - paid],
    ["Draft: entry fees − coin rewards", g("draft.entry") - g("draft.reward")],
    ["SBC: cards handed in (market value) − coin rewards", g("sbc.burned") - g("sbc.reward")],
    ["Packs: coin sales − quick-sell payouts", g("pack.sales") - g("pack.quicksell")],
  ];
  const net = rows.reduce((a, r) => a + r[1], 0);
  const sign = v => `${v >= 0 ? "+" : "−"}${fmt(Math.abs(v))}`;
  return (
    <Panel title="Net platform profit" icon={TrendingUp} desc={`All time${l.since ? ` since ${new Date(l.since).toLocaleDateString()}` : ""}, in demo coins, from what was really played in this browser.`}
      right={<Btn size="sm" icon={RotateCcw} onClick={resetLedger}>Reset</Btn>}>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <div className={`num font-display text-[2.6rem] font-black leading-none ${net >= 0 ? "text-emerald" : "text-danger"}`}>{sign(net)}</div>
          <div className="mt-1 text-[12px] text-fg-3">coins kept by the site (negative = players are ahead)</div>
          <ul className="mt-4 space-y-2 text-[13px]">
            {rows.map(([k, v]) => <li key={k} className="flex justify-between gap-3"><span className="text-fg-2">{k}</span><b className={`num ${v >= 0 ? "text-fg-1" : "text-danger"}`}>{sign(v)}</b></li>)}
          </ul>
        </div>
        <div>
          <div className="mb-2 flex items-baseline justify-between"><span className="text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3">Real RTP = payouts / stakes</span>
            <b className="num text-fg-1">{stakes ? (paid / stakes * 100).toFixed(2) : "—"}%</b></div>
          <Table head={["Game", "Staked", "Paid out", "Real RTP", "Set RTP"]} min={420}>
            {games.map(x => (
              <tr key={x.id}>
                <td className="font-semibold">{GAME_NAMES[x.id]}</td>
                <td className="num text-fg-2">{fmt(x.stake)}</td>
                <td className="num text-fg-2">{fmt(x.paid)}</td>
                <td className="num font-bold">{x.stake ? `${(x.paid / x.stake * 100).toFixed(1)}%` : "—"}</td>
                <td className="num text-fg-3">{DEFAULTS.rtp[x.id]}%{L.rtp[x.id] !== DEFAULTS.rtp[x.id] ? ` (test ${L.rtp[x.id]}%)` : ""}</td>
              </tr>
            ))}
          </Table>
          <p className="mt-2 text-[11.5px] text-fg-3">With few rounds the real RTP swings a lot; it settles toward the set value after thousands of rounds.</p>
        </div>
      </div>
    </Panel>
  );
}

// Prize Pool Bank: the coins the Arcade pays wins from. Open protection only: when the pool nears
// the floor, players see lower stake limits (or Evolution's round cap) BEFORE a round; started
// rounds always pay what the game shows.
const KIND = { stake: "Stake limited", cap: "Round cap shown" };
function BankPanel() {
  const b = useBank(), [add, setAdd] = useState(1_000_000);
  const h = health(b), hue = Math.round(h * 130);
  const lim = id => { const v = maxStake(id, b); return v >= 250000 ? "all stakes" : v < 10000 ? "paused" : `≤ ${fmtK(v)}`; };
  return (
    <>
      <Panel title="Prize Pool Bank" icon={PiggyBank} desc="Arcade wins are paid from this pool. Every lost stake adds the contribution rate to it; the rest is platform profit. Visitors always play the Arcade as before: the pool only keeps the books for them. Rounds are never limited or changed by the pool: every round pays what the game shows. The floor and the alert tell you when to top it up."
        right={<Btn size="sm" icon={RotateCcw} onClick={() => setBank({ pool: BANK_DEFAULTS.pool, since: Date.now() })}>Reset pool</Btn>}>
        <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <div className="flex items-baseline gap-3">
              <div className={`num font-display text-[2.6rem] font-black leading-none ${lowReserve(b) ? "text-gold" : "text-fg-1"}`}>{fmt(b.pool)}</div>
              {lowReserve(b) && <Pill tone="gold">Low payout reserve</Pill>}
            </div>
            <div className="mt-1 text-[12px] text-fg-3">currentPrizePool · free above floor: <b className="num text-fg-2">{fmt(free(b))}</b></div>
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3"><span>Pool health</span><span className="num">{Math.round(h * 100)}%</span></div>
              <div className="h-3 overflow-hidden rounded-full bg-white/[.06]">
                <div className="h-full origin-left rounded-full transition-transform duration-500" style={{ transform: `scaleX(${Math.max(0.02, h)})`, background: `linear-gradient(90deg, hsl(0 80% 55%), hsl(${hue} 75% 50%))` }} />
              </div>
              <div className="mt-1 text-[11px] text-fg-3">100% = the pool can pay the top win of any game at the top stake (250K).</div>
            </div>
            <div className="mt-4 flex flex-wrap items-end gap-2">
              <Field label="Top up (coins)" className="w-40"><Num min={0} step={100000} value={add} onChange={v => setAdd(v === "" ? 0 : v)} /></Field>
              <Btn tone="brand" icon={Plus} onClick={() => add > 0 && setBank(x => ({ pool: x.pool + add }))}>Add to pool</Btn>
            </div>
          </div>
          <div className="space-y-4">
            <Field label="minReserveFloor (N)" hint="The pool never pays a round whose top win would take it under this."><Num min={0} step={100000} value={b.floor} onChange={v => setBank({ floor: v === "" ? 0 : Math.max(0, v) })} /></Field>
            <Slider label="Pool contribution (rest = profit)" min={0} max={100} value={b.rate} onChange={v => setBank({ rate: v })} color="rgb(var(--emerald))" />
            <div className="rounded-[10px] border border-line bg-bg-2/30 p-3 text-[12px]">
              <div className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[.14em] text-fg-3">Stakes the pool could cover in full</div>
              <ul className="grid grid-cols-2 gap-1.5">
                <li>Penalty: <b>{lim("penalty")}</b></li><li>Crossbar: <b>{lim("crossbar")}</b></li>
                <li>Plinko: <b>{lim("plinko")}</b></li><li>Evolution (25K): <b>max x{evoCap(25000, b).toFixed(2)}</b></li>
              </ul>
            </div>
          </div>
        </div>
      </Panel>

      <Panel title="Risk Guard log" icon={ShieldAlert} desc="Last 20 times the pool limit was applied in admin test mode before a round (a lower stake or Evolution's round cap). Nothing here was taken from a round already in play."
        right={<Btn size="sm" icon={RotateCcw} onClick={() => setBank({ log: [], events: 0, saved: 0 })}>Clear log</Btn>}>
        <div className="mb-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
          <span className="text-fg-2">Total limits applied: <b className="num text-fg-1">{b.events}</b></span>
          <span className="text-fg-2">Bankroll protected (top wins not offered): <b className="num text-emerald">{fmt(b.saved)}</b> coins</span>
        </div>
        <Table head={["Time", "Player", "Game", "Asked", "Offered", "Type", "Reason"]} min={720} empty={!b.log.length && "No limits applied yet."}>
          {b.log.map((e, i) => (
            <tr key={i}>
              <td className="num text-fg-3">{new Date(e.at).toLocaleTimeString()}</td>
              <td className="font-semibold">{e.nick}</td>
              <td>{GAME_NAMES[e.game] || e.game}</td>
              <td className="num">{fmt(e.asked)}</td>
              <td className="num">{e.allowed ? fmt(e.allowed) : "paused"}</td>
              <td><Pill tone="gold">{KIND[e.kind] || e.kind}</Pill></td>
              <td className="text-[12px] text-fg-3">{e.reason}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

// ---------------------------------------------------------------- Аркада · Arcade (site tab "arcade")
// RTP sliders for Crossbar/Penalty/Plinko/Evolution/Card Upgrader, the bank/reserve, net-profit
// ledger, anti-drain cooldown and the Bonus Wheel's own 8 sectors — every RTP/bank/game-economy
// control that used to live under "Game Economy & RTP" is still here, just renamed to match the
// site's own Arcade tab. Wallet/wagering, Season Carry-Over and FC-ZONE VIP moved to their own
// matching sections below (Coins, Club, FC-ZONE VIP).
function ArcadeSection({ L, save }) {
  const [wheel, setWheel] = useState(() => (L.wheel || PRIZES.map(p => ({ label: p.label, sub: p.sub, coins: p.coins ?? null, weight: p.weight }))));
  const [uniformRtp, setUniformRtp] = useState(90);
  const total = wheel.reduce((a, p) => a + (+p.weight || 0), 0);
  const setW = (i, k, v) => setWheel(w => w.map((p, j) => (j === i ? { ...p, [k]: v } : p)));
  return (
    <div className="space-y-5">
      <Panel title="RTP engine" icon={SlidersHorizontal} desc={`Test mode: these values apply only while you are signed in as admin. Visitors always play the standard RTP (90% on every game), with the zones and chances they know. Kept to an adequate ${RTP_MIN}–${RTP_MAX}% range so every setting still reads as a fair game. The x's never change; RTP moves the win chances, and the Payouts panel shows them.`}
        right={<Btn size="sm" icon={RotateCcw} onClick={() => save({ rtp: DEFAULTS.rtp })}>Defaults</Btn>}>
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          {GAMES.map(g => (
            <div key={g.id} className="rounded-[12px] border border-line bg-bg-2/30 p-3.5">
              <Slider label={g.label} min={RTP_MIN} max={RTP_MAX} step={0.1} value={Math.min(RTP_MAX, Math.max(RTP_MIN, L.rtp[g.id]))} onChange={v => save(c => ({ ...c, rtp: { ...c.rtp, [g.id]: v } }))}
                color={L.rtp[g.id] > 95 ? "rgb(var(--brand))" : L.rtp[g.id] < 80 ? "rgb(var(--gold))" : "rgb(var(--brand))"} />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-fg-3">
                <span className="num">{g.detail()}</span>
                <span>Formula: <b className="text-fg-2">{(rtpOf(g.id) * 100).toFixed(1)}%</b></span>
              </div>
              {g.id === "upgrade"
                ? <p className="mt-2.5 border-t border-line pt-2.5 text-[11.5px] text-fg-3">No simulator here: the Upgrader draws its chance directly from this target every round (it isn't approximated from a payout table like the other three), so there's nothing to measure against.</p>
                : <RtpTest game={g.id} target={L.rtp[g.id]} />}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3">
          <Num value={uniformRtp} onChange={setUniformRtp} min={RTP_MIN} max={RTP_MAX} step={0.1} className="h-8 w-24 text-[12.5px]" />
          <Btn size="sm" tone="brand" onClick={() => { const v = Math.min(RTP_MAX, Math.max(RTP_MIN, +uniformRtp || 90)); save(c => ({ ...c, rtp: Object.fromEntries(GAMES.map(g => [g.id, v])) }), `Set every game's RTP to ${v}%`); }}>Apply this RTP to all games</Btn>
          <span className="text-[11.5px] text-fg-3">Sets Penalty, Crossbar, Plinko, Evolution Rush and the Card Upgrader to the same value in one click.</span>
        </div>
        <p className="mt-3 text-[11.5px] text-fg-3">Penalty: scoring chance per zone. Crossbar: the zones keep their size on screen; the runner's speed in each zone changes how much of every sweep it spends there. Plinko: pocket chances (its lowest pocket pays x0.2, so it starts at 20%; now {(PLINKO_RTP * 100).toFixed(1)}%). Evolution Rush: how long rounds run. Card Upgrader: scales the chance shown before every spin.</p>
      </Panel>

      <ProfitPanel L={L} />

      <BankPanel />

      <Panel title="Anti-drain (hot streak cooldown)" icon={ShieldAlert} desc="Once a session is this far ahead, jackpot chances ease down. It is shown to the player while active, so the odds they see stay true.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Starts at session profit (coins)" hint={`Full effect at ${fmt(AC.antiDrain.full)}`}><Num min={50000} step={50000} value={L.antiDrain.from} onChange={v => save(c => ({ ...c, antiDrain: { ...c.antiDrain, from: v === "" ? 500000 : Math.max(50000, v) } }))} /></Field>
          <Slider label="Jackpot chance cut" min={0} max={30} value={L.antiDrain.cut} onChange={v => save(c => ({ ...c, antiDrain: { ...c.antiDrain, cut: v } }))} color="rgb(var(--gold))" />
        </div>
      </Panel>

      <Panel title="Bonus wheel sectors" icon={Disc3} desc="Names, coin amounts and weights of the 8 sectors. Chance = weight / total weight; the wheel's odds table shows the same numbers."
        right={<div className="flex gap-2"><Btn size="sm" icon={RotateCcw} onClick={() => { save({ wheel: null }); setTimeout(() => setWheel(PRIZES.map(p => ({ label: p.label, sub: p.sub, coins: p.coins ?? null, weight: p.weight }))), 0); }}>Defaults</Btn><Btn size="sm" tone="brand" onClick={() => save({ wheel })}>Save wheel</Btn></div>}>
        <Table head={["#", "Sector", "Label", "Caption", "Coins", "Weight", "Chance"]} min={680}>
          {wheel.map((p, i) => (
            <tr key={i}>
              <td className="num text-fg-3">{i + 1}</td>
              <td><span className="inline-block h-5 w-5 rounded-full ring-1 ring-white/20" style={{ background: `linear-gradient(135deg, ${PRIZES[i].fill[0]}, ${PRIZES[i].fill[1]})` }} /></td>
              <td><Text value={p.label} maxLength={8} onChange={e => setW(i, "label", e.target.value)} className="h-8 w-28" /></td>
              <td><Text value={p.sub} maxLength={14} onChange={e => setW(i, "sub", e.target.value)} className="h-8 w-36" /></td>
              <td>{p.coins != null ? <Num value={p.coins} step={10000} min={0} onChange={v => setW(i, "coins", v)} className="h-8 w-32" /> : <span className="text-[12px] text-fg-3">promo code</span>}</td>
              <td><Num value={p.weight} min={0} step={1} onChange={v => setW(i, "weight", v)} className="h-8 w-20" /></td>
              <td className="num font-semibold">{total ? ((+p.weight || 0) / total * 100).toFixed(1) : 0}%</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  );
}

// Season Carry-Over: configures what the "Eternal Club" promises on the site actually do —
// the Season Vault's deposit bonus and recalculation rate, and the per-Legend Coin Shop
// discount step/cap (src/legacy.js, CoinShop's EternalClubBanner, ClubHub's SeasonVault /
// LegacyHall). No real season has ended yet, so `rate` only drives the projection players see.
function SeasonCarryoverPanel({ L, save }) {
  const c = L.seasonCarryover || { rate: 0.35, vaultBonus: 25, legendDiscountStep: 1, legendDiscountMax: 15 };
  const totalVaulted = useMemo(() => backend.listUsers().reduce((a, u) => a + (u.wallet?.vault || 0), 0), [L]);
  const set = patch => save(cfg => ({ ...cfg, seasonCarryover: { ...(cfg.seasonCarryover || c), ...patch } }));
  return (
    <Panel title="Season Carry-Over (Eternal Club)" icon={Vault} desc="What the site's 'Eternal Club' promise actually pays out: the Season Vault's bonus and recalculation rate, and the Legacy Hall's per-Legend discount. Demo only — no season has ended yet, so the recalculation rate only drives the projection players see on their Vault.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vault deposit bonus (%)" hint="Added the instant a deposit is made"><Num min={0} max={100} step={5} value={c.vaultBonus} onChange={v => set({ vaultBonus: v === "" ? 0 : Math.max(0, v) })} /></Field>
        <Field label="Recalculation rate" hint="Share of the Vault projected to carry over next season"><Num min={0} max={1} step={0.05} value={c.rate} onChange={v => set({ rate: v === "" ? 0.35 : Math.max(0, Math.min(1, v)) })} /></Field>
        <Field label="Legacy discount per Legend (%)" hint="92+ rated or Icon card, counted once each"><Num min={0} max={10} step={0.5} value={c.legendDiscountStep} onChange={v => set({ legendDiscountStep: v === "" ? 1 : Math.max(0, v) })} /></Field>
        <Field label="Legacy discount cap (%)"><Num min={0} max={50} step={1} value={c.legendDiscountMax} onChange={v => set({ legendDiscountMax: v === "" ? 15 : Math.max(0, v) })} /></Field>
      </div>
      <div className="mt-4 rounded-[10px] border border-line bg-bg-2/40 px-4 py-3 text-[13px]">
        <span className="font-semibold text-fg-2">Total coins reserved in Future Season Vaults, across every account: </span>
        <span className="font-display font-bold text-gold">{fmtK(totalVaulted)}</span>
        <span className="ml-2 text-[11.5px] text-fg-3">(sum of each account's last-synced Vault balance — see Users' synced wallet snapshots)</span>
      </div>
    </Panel>
  );
}

// FC-ZONE VIP subscription (src/vip.js, supabase/vip.sql): dividend/draw/wheel/pricing config,
// plus the two admin-triggered actions this project has no real cron for yet (execute_daily_
// vip_draw, process_season_rollover) — same Live Support operator key every other admin-only
// Supabase call already uses, never a new hardcoded credential. Per-pack vipOnly/
// earlyAccessUntil/maxVipOpensPerDay fields live in the Pack Builder (AdminCatalog.jsx), not
// here, next to that pack's other settings.
function VipPanel({ L, save }) {
  const v = L.vip || DEFAULTS.vip;
  const set = patch => save(cfg => ({ ...cfg, vip: { ...(cfg.vip || DEFAULTS.vip), ...patch } }));
  const [sectorsText, setSectorsText] = useState(() => JSON.stringify(v.wheel_sectors || [], null, 2));
  const [sectorsErr, setSectorsErr] = useState("");
  const [busy, setBusy] = useState(""); const [result, setResult] = useState("");
  const run = (label, fn) => { setBusy(label); setResult(""); fn().then(r => setResult(JSON.stringify(r))).catch(e => setResult(`Error: ${e.message}`)).finally(() => setBusy("")); };
  const saveSectors = () => {
    try { const arr = JSON.parse(sectorsText); if (!Array.isArray(arr)) throw new Error("must be an array"); set({ wheel_sectors: arr }); setSectorsErr(""); }
    catch (e) { setSectorsErr(e.message); }
  };
  return (
    <Panel title="FC-ZONE VIP subscription" icon={Crown} desc="Demo-currency subscription (no real billing — see supabase/vip.sql's own header note). Every number here is read directly by the Supabase RPCs, so a change here changes what the real backend pays out, not just what the site displays.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display price ($/mo)" hint="Shown on the subscribe screen only — no payment is wired to it"><Num min={0} step={100} value={(v.price_usd_cents ?? 999) / 100} onChange={n => set({ price_usd_cents: Math.round((n === "" ? 9.99 : n) * 100) })} /></Field>
        <Field label="Weekly dividend (%)" hint="Of main balance, every 7 days"><Num min={0} max={20} step={0.5} value={v.dividend_rate_pct ?? 2} onChange={n => set({ dividend_rate_pct: n === "" ? 2 : Math.max(0, n) })} /></Field>
        <Field label="Dividend cap (coins/payout)"><Num min={0} step={10000} value={v.dividend_max_payout ?? 500000} onChange={n => set({ dividend_max_payout: n === "" ? 500000 : Math.max(0, n) })} /></Field>
        <Field label="Daily VIP draw pool (coins)"><Num min={0} step={100000} value={v.draw_pool_default ?? 2000000} onChange={n => set({ draw_pool_default: n === "" ? 2000000 : Math.max(0, n) })} /></Field>
        <Field label="Supplier discount (%)" hint="Extra Coin Shop discount, stacks with every other discount"><Num min={0} max={50} step={1} value={v.supplier_discount_pct ?? 15} onChange={n => set({ supplier_discount_pct: n === "" ? 0 : Math.max(0, n) })} /></Field>
        <Field label="VIP Wheel cooldown (hours)"><Num min={1} max={168} step={1} value={v.wheel_cooldown_hours ?? 24} onChange={n => set({ wheel_cooldown_hours: n === "" ? 24 : Math.max(1, n) })} /></Field>
        <Field label="Season Vault cap — non-subscriber (coins)"><Num min={0} step={100000} value={v.vault_cap_base ?? 2000000} onChange={n => set({ vault_cap_base: n === "" ? 2000000 : Math.max(0, n) })} /></Field>
        <Field label="Season Vault cap — FC-ZONE VIP (coins)"><Num min={0} step={1000000} value={v.vault_cap_vip ?? 20000000} onChange={n => set({ vault_cap_vip: n === "" ? 20000000 : Math.max(0, n) })} /></Field>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <label className="text-[12.5px] font-semibold text-fg-2">VIP Wheel sectors (JSON)</label>
          <Btn size="sm" tone="brand" onClick={saveSectors}>Save sectors</Btn>
        </div>
        <Area rows={8} value={sectorsText} onChange={e => setSectorsText(e.target.value)} className="font-mono text-[12px]" />
        <p className="mt-1.5 text-[11.5px] text-fg-3">Each sector is <code className="text-fg-2">{"{ kind: \"coins\", amount, weight }"}</code> or <code className="text-fg-2">{"{ kind: \"cardTier\", tier: \"gold\"|\"eliteGold\"|\"icon\", weight }"}</code> or <code className="text-fg-2">{"{ kind: \"pack\", packId, weight }"}</code>. Chance = weight / total weight — real server-side odds, same rule as the Bonus Wheel above.</p>
        {sectorsErr && <p className="mt-1 text-[11.5px] text-danger">{sectorsErr}</p>}
      </div>

      <div className="mt-4 grid gap-3 rounded-[10px] border border-line bg-bg-2/40 p-4 sm:grid-cols-2">
        <div>
          <div className="text-[12.5px] font-semibold text-fg-2">Run today's VIP draw</div>
          <p className="mt-0.5 text-[11.5px] text-fg-3">No real cron exists yet — trigger it by hand once a day (or wire a scheduled job to call the same RPC with the operator key).</p>
          <Btn size="sm" tone="brand" className="mt-2" disabled={busy === "draw"} onClick={() => run("draw", () => adminExecuteDailyDraw())}>
            {busy === "draw" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Run today's draw
          </Btn>
        </div>
        <div>
          <div className="text-[12.5px] font-semibold text-fg-2">Run season rollover</div>
          <p className="mt-0.5 text-[11.5px] text-fg-3">Infrastructure for when a real season actually ends — no code calls this automatically yet. Idempotent: safe to click twice for the same season id.</p>
          <div className="mt-2 flex gap-2">
            <Btn size="sm" tone="brand" disabled={busy === "rollover"} onClick={() => run("rollover", () => adminProcessSeasonRollover(prompt("New season id (e.g. 2026-W51)") || ""))}>
              {busy === "rollover" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}Run rollover…
            </Btn>
          </div>
        </div>
        {result && <p className="sm:col-span-2 break-all rounded-field border border-line bg-bg-0/60 px-3 py-2 font-mono text-[11px] text-fg-2">{result}</p>}
      </div>
    </Panel>
  );
}
