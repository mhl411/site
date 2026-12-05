import { memo, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { Gamepad2, ShieldCheck, Plus, Trophy, Puzzle } from "lucide-react";
import { CoinIcon, PointsIcon, ClubIcon, StoreIcon } from "./Icons.jsx";
import { CountUp } from "../ui/Stat.jsx";
import { useScrollState } from "../ui/hooks.js";
import { spring } from "../motion.js";
import { fmt, fmtShort } from "../data.js";

// The six screens, shared by the header navigation and the phone bottom bar.
export const NAV = [
  { id: "store", label: "Store", Icon: StoreIcon },
  { id: "coins", label: "Coin Shop", short: "Coins", Icon: p => <CoinIcon {...p} /> },
  { id: "arcade", label: "Arcade", Icon: Gamepad2 },
  { id: "sbc", label: "Challenges", short: "SBC", Icon: Puzzle },
  { id: "race", label: "Race", Icon: Trophy },
  { id: "club", label: "Club", Icon: ClubIcon },
];

// Slim disclaimer line above the header. Same message as before, quieter styling.
export function Disclaimer() {
  return (
    <div className="border-b border-line bg-bg-1/80">
      <p className="mx-auto flex max-w-content items-center justify-center gap-2 px-4 py-1.5 text-center text-[12px] leading-snug text-fg-3 sm:px-8">
        <ShieldCheck className="hidden h-3.5 w-3.5 shrink-0 text-fg-3 sm:block" aria-hidden="true" />
        <span className="lg:hidden">Fan-made simulator · not affiliated with EA · demo currency only</span>
        <span className="hidden lg:inline">Independent fan-made interface, not affiliated with EA or any game publisher. Players and clubs are fictional. Coins and points are free demo currency with no real value.</span>
      </p>
    </div>
  );
}

// Brand mark: the Z1 monogram in a shield, plus the wordmark. A light glint crosses the
// mark on hover (one-shot sheen, transform only).
function Logo({ onHome }) {
  return (
    <button type="button" onClick={onHome} aria-label="Z1-FUT home" className="group flex shrink-0 items-center gap-2.5 rounded-field">
      <span className="sheen-on-hover relative grid h-9 w-9 place-items-center rounded-[10px] border border-brand/40 bg-bg-1 shadow-[inset_0_1px_0_rgb(255_255_255/.08),0_6px_20px_-8px_rgb(var(--brand)/.6)] sm:h-10 sm:w-10">
        <svg viewBox="0 0 64 64" className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true">
          <defs><linearGradient id="logo-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#86FFD3" /><stop offset=".55" stopColor="#19F5A6" /><stop offset="1" stopColor="#08B276" /></linearGradient></defs>
          <path d="M19 22h15l-15 20h15" fill="none" stroke="url(#logo-g)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 22l4-3v23" fill="none" stroke="#F1F5F9" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="hidden text-left leading-none min-[400px]:block">
        <span className="block whitespace-nowrap font-display text-[22px] font-bold tracking-[.1em] text-fg-1 sm:text-[24px]">Z1-<span className="text-brand">FUT</span></span>
        <span className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-[.22em] text-fg-3 xl:block">Fan Pack Simulator</span>
      </span>
    </button>
  );
}

// One currency inside the balance capsule. The number rolls to its new value, and the icon
// gives a short bump when the balance goes up (WAAPI transform, no re-render).
function Amount({ icon, value, label, tint }) {
  const iconRef = useRef(null), prev = useRef(value);
  useEffect(() => {
    if (value > prev.current && iconRef.current) {
      iconRef.current.animate([{ transform: "scale(1)" }, { transform: "scale(1.25) rotate(-8deg)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
    }
    prev.current = value;
  }, [value]);
  return (
    <div className="flex items-center gap-2" title={`${label}: ${fmt(value)}`}>
      <span ref={iconRef} className="inline-flex">{icon}</span>
      <span className="leading-none">
        <span className="hidden text-[10px] font-semibold uppercase tracking-[.16em] text-fg-3 xl:block">{label}</span>
        <span className={`font-display text-[19px] font-bold leading-none sm:text-[21px] ${tint}`}>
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
    <div className="flex h-11 items-center gap-3 rounded-[12px] border border-line bg-bg-1/70 pl-2.5 pr-1 shadow-hairline sm:h-12 sm:gap-4 sm:pl-3">
      <Amount icon={<CoinIcon className="h-6 w-6 sm:h-7 sm:w-7" />} value={coins} label="Coins" tint="text-gold" />
      <span className="h-6 w-px bg-line" aria-hidden="true" />
      <Amount icon={<PointsIcon className="h-6 w-6 sm:h-7 sm:w-7" />} value={points} label="Points" tint="text-emerald" />
      <button type="button" onClick={onTopUp} aria-label="Top up balance for free" title="Free top up"
        className={`pressable grid h-9 w-9 place-items-center rounded-field transition-colors duration-hover ease-out sm:h-10 sm:w-10
          ${coins < 15000 ? "bg-gold-fill text-[#3b2300] shadow-glow-gold" : "bg-white/[.05] text-fg-2 hover:bg-brand hover:text-bg-0"}`}>
        <Plus className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}

// Desktop navigation (xl and up): a pill that slides between tabs on a snappy spring.
function DesktopNav({ view, setView, badge }) {
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 rounded-[14px] border border-line bg-bg-1/60 p-1 shadow-hairline xl:flex">
      {NAV.map(({ id, label, Icon }) => {
        const on = view === id, b = id === "club" ? badge : 0;
        return (
          <button key={id} type="button" onClick={() => setView(id)} aria-current={on ? "page" : undefined}
            className={`pressable relative flex h-10 items-center gap-2 whitespace-nowrap rounded-[10px] px-4 text-[14px] font-semibold transition-colors duration-hover ease-out
              ${on ? "text-fg-1" : "text-fg-3 hover:text-fg-1"}`}>
            {on && (
              <motion.span layoutId="nav-pill" transition={spring.snappy} aria-hidden="true"
                className="absolute inset-0 rounded-[10px] border border-line-strong bg-[linear-gradient(180deg,rgb(var(--bg-3)),rgb(var(--bg-2)))] shadow-[inset_0_1px_0_rgb(255_255_255/.08),0_6px_16px_-8px_rgb(0_0_0/.8)]">
                <span className="absolute inset-x-4 -bottom-px h-px bg-gradient-to-r from-transparent via-brand to-transparent" />
              </motion.span>
            )}
            <span className="relative inline-flex [&>svg]:h-[18px] [&>svg]:w-[18px]"><Icon className="h-[18px] w-[18px]" /></span>
            <span className="relative">{label}</span>
            {b > 0 && <span className="relative rounded-md bg-brand/15 px-1.5 text-[11px] font-bold text-brand">{b}</span>}
          </button>
        );
      })}
    </nav>
  );
}

// Site header: one row on every width.
// - At the top of the page it is transparent; after 24 px of scroll it turns into glass
//   (bg-1 at 72% with a 16 px backdrop blur and a hairline). Only the glass layer's opacity
//   changes, so the transition costs nothing.
// - xl and up: logo, centred navigation, balance, account.
// - Below xl: logo, balance, account; navigation moves to the bottom bar (MobileNav).
function Header({ view, setView, coins, points, clubCount, packCount, onTopUp, account }) {
  const { scrolled } = useScrollState(24);
  return (
    <header className="sticky top-0 z-40">
      <div aria-hidden="true" className={`glass absolute inset-0 border-x-0 border-t-0 transition-opacity duration-enter ease-out ${scrolled ? "opacity-100" : "opacity-0"}`} />
      <div className="relative mx-auto grid h-16 max-w-content grid-cols-[auto_1fr_auto] items-center gap-3 px-4 sm:h-[72px] sm:gap-6 sm:px-8">
        <Logo onHome={() => setView("store")} />
        <div className="flex justify-center"><DesktopNav view={view} setView={setView} badge={clubCount + packCount} /></div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Balance coins={coins} points={points} onTopUp={onTopUp} />
          {account}
        </div>
      </div>
    </header>
  );
}

export default memo(Header);
