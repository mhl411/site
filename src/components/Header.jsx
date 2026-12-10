import { memo, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Gamepad2, ShieldCheck, Plus, Trophy, Puzzle, Swords, Volume2, VolumeX, Gift, Bell, GraduationCap, GitBranch } from "lucide-react";
import { sfx, useMuted } from "../sfx.js";
import { CoinIcon, PointsIcon, ClubIcon, StoreIcon } from "./Icons.jsx";
import LogoMark from "./LogoMark.jsx";
import { CountUp } from "../ui/Stat.jsx";
import { useScrollState } from "../ui/hooks.js";
import { spring } from "../motion.js";
import { fmt, fmtShort } from "../data.js";
import { t, useLang } from "../i18n.js";
import LangSwitcher from "./LangSwitcher.jsx";

// The seven screens, shared by the header navigation and the phone bottom bar.
// `main` ones sit in the phone tab bar; the rest live behind its "More" tab.
// `accent`: each tab's own colour, so the active pill/underline/icon hints at what's
// behind it (pitch green for packs, gold for coins, a violet arcade glow, and so on)
// instead of every tab lighting up the same way.
export const NAV = [
  // 2026-12-10: reopened (user's own request) — the 2026-12-09 payment-processor closure
  // is reversed; nothing underneath any of these was ever touched or removed.
  { id: "store", get label() { return t("nav.store"); }, Icon: StoreIcon, main: true, accent: "#19f5a6" },
  // 2026-12-10: landing tab is now Coin Shop (user's request); the static dot moved here too.
  { id: "coins", get label() { return t("nav.coins"); }, get short() { return t("nav.coinsShort"); }, Icon: p => <CoinIcon {...p} />, main: true, accent: "#fbbf24", highlight: true },
  { id: "arcade", get label() { return t("nav.arcade"); }, Icon: Gamepad2, accent: "#a78bfa" },
  { id: "sbc", get label() { return t("nav.sbc"); }, get short() { return t("nav.sbcShort"); }, Icon: Puzzle, accent: "#38bdf8" },
  { id: "draft", get label() { return t("nav.draft"); }, Icon: Swords, main: true, accent: "#fb7185" },
  { id: "race", get label() { return t("nav.race"); }, Icon: Trophy, accent: "#f59e0b" },
  // 2026-12-10: VIP moved out of the top nav (user's request) — it now lives in a pulsing
  // floating edge tab on the right side of the screen instead (VipEdgeTab.jsx). The view id
  // "vip" and every bit of its own logic (VipHub.jsx, subscribe sheet, etc.) are unchanged.
  { id: "bracket", label: "Bracket", Icon: GitBranch, accent: "#F59E0B" },
  { id: "club", get label() { return t("nav.club"); }, Icon: ClubIcon, main: true, accent: "#34d399" },
  // 2026-12-10: moved from first to last position (user's request); no longer the landing
  // tab either (see App.jsx's initialTab()) — that moved to Coin Shop the same day.
  { id: "guides", label: "Guides", Icon: GraduationCap, main: true, accent: "#10b981" },
];
// "#rrggbb" -> "r g b", for rgb(var(--acc)/alpha) in the styles below.
export function accentRgb(hex) {
  let h = (hex || "#19f5a6").replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join("");
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

// Slim disclaimer line above the header. Same message as before, quieter styling.
export function Disclaimer() {
  useLang();
  return (
    <div className="border-b border-line bg-bg-1/80">
      <p className="mx-auto flex h-7 max-w-content items-center justify-center gap-2 px-3 text-center text-[10px] leading-snug text-fg-3 sm:h-auto sm:px-8 sm:py-1.5 sm:text-[12px]">
        <ShieldCheck className="hidden h-3.5 w-3.5 shrink-0 text-fg-3 sm:block" aria-hidden="true" />
        <span className="lg:hidden">{t("disc.short")}</span>
        <span className="hidden lg:inline">{t("disc.long")}</span>
      </p>
    </div>
  );
}

// Brand mark: the Z1 monogram in a shield, plus the wordmark. A light glint crosses the
// mark on hover (one-shot sheen, transform only).
function Logo({ onHome }) {
  return (
    <button type="button" onClick={onHome} aria-label="Z1 home" className="group flex shrink-0 items-center gap-2.5 rounded-field">
      <span className="sheen-on-hover relative grid h-7 w-7 place-items-center overflow-hidden rounded-[8px] border border-brand/40 bg-bg-1 shadow-[inset_0_1px_0_rgb(255_255_255/.08),0_6px_20px_-8px_rgb(var(--brand)/.6)] sm:h-10 sm:w-10 sm:rounded-[10px]">
        <LogoMark />
      </span>
    </button>
  );
}

// One currency inside the balance capsule. The number rolls to its new value, and the icon
// gives a short bump when the balance goes up (WAAPI transform, no re-render).
function Amount({ icon, value, label, tint }) {
  const iconRef = useRef(null), prev = useRef(value);
  useEffect(() => {
    if (value > prev.current && label === "Coins") sfx.coin();
    if (value > prev.current && iconRef.current) {
      iconRef.current.animate([{ transform: "scale(1)" }, { transform: "scale(1.25) rotate(-8deg)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    prev.current = value;
  }, [value]);
  return (
    <div className="flex items-center gap-1" title={`${label}: ${fmt(value)}`} aria-label={`${label}: ${fmt(value)}`}>
      <span ref={iconRef} className="inline-flex">{icon}</span>
      <span className="leading-none">
        <span className={`text-[11px] font-semibold leading-none tracking-[-.01em] sm:text-[14px] ${tint}`}>
          <span className="sm:hidden num">{fmtShort(value)}</span>
          <CountUp value={value} format={fmt} className="hidden sm:inline" />
        </span>
      </span>
    </div>
  );
}

// Coins and points in one capsule, with a single free top-up button.
function Balance({ coins, points, onTopUp }) {
  return (
    <div className="num flex h-7 items-center gap-1.5 rounded-[8px] border border-line bg-bg-1/70 pl-2 pr-0.5 shadow-hairline sm:h-9 sm:gap-2.5 sm:rounded-[10px] sm:pl-2.5 sm:pr-1 sm:gap-3">
      <Amount icon={<CoinIcon className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />} value={coins} label="Coins" tint="text-fg-1" />
      <span className="h-3 w-px bg-line sm:h-4" aria-hidden="true" />
      <Amount icon={<PointsIcon className="h-3.5 w-3.5 sm:h-[18px] sm:w-[18px]" />} value={points} label="Points" tint="text-fg-1" />
      <button type="button" onClick={onTopUp} aria-label="Top up balance for free" title="Free top up"
        className={`pressable grid h-6 w-6 place-items-center rounded-[6px] transition-colors duration-hover ease-out sm:h-7 sm:w-7 sm:rounded-[8px]
          ${coins < 15000 ? "bg-gold-fill text-[#3b2300] shadow-glow-gold" : "bg-white/[.05] text-fg-2 hover:bg-brand hover:text-bg-0"}`}>
        <Plus className="h-3 w-3 sm:h-3.5 sm:w-3.5" strokeWidth={2.5} />
      </button>
    </div>
  );
}

// Desktop navigation (768 px and up; icons only until xl). The active tab carries a pill
// and a glowing underline that slide between tabs on one shared layoutId. Badges count
// things waiting for you (unopened packs, a finished draft to claim, a free daily pack).
function DesktopNav({ view, setView, badges = {} }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-0.5 rounded-[12px] border border-line bg-bg-1/60 p-[3px] shadow-hairline md:flex">
      {NAV.map(({ id, label, Icon, accent, disabled, highlight }) => {
        const on = view === id, b = badges[id] || 0;
        return (
          <button key={id} type="button" onClick={() => !disabled && setView(id)} disabled={disabled} aria-current={on ? "page" : undefined}
            title={disabled ? `${label} — temporarily closed` : label} aria-label={disabled ? `${label}, temporarily closed` : b ? `${label}, ${b} waiting` : label}
            style={{ "--acc": accentRgb(accent) }}
            className={`pressable group relative flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[9px] px-2.5 text-[13px] font-medium transition-colors duration-hover ease-out xl:px-3
              ${highlight && !on ? "ring-1 ring-inset ring-[rgb(var(--acc)/.35)]" : ""}
              ${disabled ? "cursor-not-allowed opacity-40" : on ? "text-fg-1" : "text-fg-3 hover:text-fg-1"}`}>
            {/* a static dot marks this as the landing tab — no pulse, no gradient */}
            {highlight && <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full bg-[rgb(var(--acc))]" />}
            {on && (
              <motion.span layoutId="nav-pill" transition={spring.snappy} aria-hidden="true"
                className="absolute inset-0 overflow-hidden rounded-[9px] border border-line-strong bg-[linear-gradient(180deg,rgb(var(--bg-3)),rgb(var(--bg-2)))] shadow-[inset_0_1px_0_rgb(255_255_255/.08),0_6px_16px_-8px_rgb(0_0_0/.8)]">
                <span aria-hidden="true" className="absolute inset-0 opacity-80" style={{ background: "radial-gradient(70% 140% at 50% 115%, rgb(var(--acc)/.22), transparent)" }} />
                <span className="absolute inset-x-3 -bottom-[4px] h-[2px] rounded-full bg-[rgb(var(--acc))] shadow-[0_0_10px_rgb(var(--acc)/.9)]" />
              </motion.span>
            )}
            <span className={`relative inline-flex transition-colors duration-hover ease-out [&>svg]:h-4 [&>svg]:w-4 ${on ? "text-[rgb(var(--acc))]" : "group-hover:text-[rgb(var(--acc))]"}`}><Icon className="h-4 w-4" /></span>
            <span className="relative hidden xl:inline">{label}</span>
            {b > 0 && <span className="absolute -right-1 -top-1 min-w-[16px] rounded-full bg-gold px-1 text-center text-[10px] font-bold leading-[16px] text-[#3b2300] xl:relative xl:right-auto xl:top-auto">{b > 99 ? "99+" : b}</span>}
          </button>
        );
      })}
    </nav>
  );
}

// Sound on / off. The choice is remembered (localStorage pp_sound).
function SoundToggle() {
  const [muted, setMuted] = useMuted();
  return (
    <button type="button" onClick={() => { setMuted(!muted); if (muted) setTimeout(() => sfx.tap(), 0); }} aria-pressed={!muted}
      aria-label={muted ? "Sound off. Turn sound on" : "Sound on. Turn sound off"} title={muted ? "Unmute" : "Mute"}
      className="pressable grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-line bg-bg-1/70 text-fg-3 transition-colors hover:text-fg-1">
      {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4 text-brand" />}
    </button>
  );
}

// Site header: one row on every width.
// - At the top of the page it is transparent; after 24 px of scroll it turns into glass
//   (bg-1 at 72% with a 16 px backdrop blur and a hairline). Only the glass layer's opacity
//   changes, so the transition costs nothing.
// - 768 px and up: logo, centred navigation (labels from xl), sound, balance, account.
// - Phones: logo, sound, balance, account; navigation moves to the bottom bar (MobileNav).
// Guest-only CTA next to the (always-zero) balance: the only way to get playable coins is to
// register, so this is pulsed to draw the eye rather than left as a quiet sign-in link.
function ClaimBonusButton({ onClick }) {
  return (
    <button type="button" onClick={onClick}
      className="pressable relative hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-neon-mint px-2.5 text-[11.5px] font-bold uppercase tracking-wide text-black shadow-glow-brand sm:flex sm:h-9 sm:rounded-[10px] sm:px-3 sm:text-[12.5px]">
      <span aria-hidden="true" className="ping-ring absolute inset-0 rounded-[8px] bg-neon-mint sm:rounded-[10px]" />
      <Gift className="relative h-3.5 w-3.5 sm:h-4 sm:w-4" />
      <span className="relative">Claim 50,000 coins</span>
    </button>
  );
}

function Header({ view, setView, coins, points, badges, onTopUp, account, top = null, user, onClaimBonus, issueOrders = [], onOpenIssue, demoEconomy = true }) {
  const { scrolled } = useScrollState(24);
  useLang(); // nav labels follow the interface language
  return (
    <header className="sticky top-0 z-40 pt-safe">
      {top}
      <div className="relative">
      <div aria-hidden="true" className={`glass absolute inset-0 border-x-0 border-t-0 transition-opacity duration-enter ease-out ${scrolled ? "opacity-100" : "opacity-0"}`} />
      <div className="relative mx-auto grid h-12 max-w-content grid-cols-[auto_1fr_auto] items-center gap-2 px-3 sm:h-[60px] sm:gap-6 sm:px-8">
        <Logo onHome={() => setView("coins")} />
        <div className="flex justify-center"><DesktopNav view={view} setView={setView} badges={badges} /></div>
        <div className="flex items-center gap-1.5 sm:gap-3">
          {user && issueOrders.length > 0 && <IssueBell orders={issueOrders} onClick={onOpenIssue} />}
          <LangSwitcher />
          <div className="hidden md:block"><SoundToggle /></div>
          {demoEconomy && !user && <ClaimBonusButton onClick={onClaimBonus} />}
          {demoEconomy && <Balance coins={coins} points={points} onTopUp={onTopUp} />}
          {account}
        </div>
      </div>
      </div>
    </header>
  );
}

function IssueBell({ orders, onClick }) {
  const first = orders[0];
  return (
    <button type="button" onClick={onClick} title={`Problem with order ${first?.id || ""}: ${first?.issue?.message || ""}`}
      className="relative grid h-9 w-9 place-items-center rounded-full border border-danger/30 bg-danger/10 text-danger transition-colors hover:bg-danger/20">
      <Bell className="h-4 w-4" />
      <span className="absolute -right-0.5 -top-0.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-danger text-[9px] font-black text-bg-0">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-60" />
        <span className="relative">{orders.length}</span>
      </span>
    </button>
  );
}

export default memo(Header);
