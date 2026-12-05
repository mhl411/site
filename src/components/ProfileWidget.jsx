import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn, ChevronDown, UserRound, Gift, ListOrdered, ShieldCheck, LogOut, BadgeCheck, LayoutDashboard } from "lucide-react";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import Avatar from "./Avatars.jsx";
import { tierOf, canClaimDaily, DAILY_BONUS } from "../auth.js";
import { fmt } from "../data.js";
import { popover } from "../motion.js";

// One row of the account menu.
function Item({ icon, children, onClick, disabled, danger, hint }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} disabled={disabled}
      className={`flex w-full items-center gap-3 rounded-field px-3 py-2.5 text-left text-[14px] font-medium transition-colors duration-hover ease-out disabled:cursor-not-allowed disabled:opacity-50
        ${danger ? "text-danger hover:bg-danger/10" : "text-fg-1 hover:bg-white/[.05]"}`}>
      <span className={`inline-flex [&>svg]:h-[18px] [&>svg]:w-[18px] ${danger ? "" : "text-fg-3"}`}>{icon}</span>
      <span className="flex-1">{children}</span>
      {hint && <span className="text-[12px] font-semibold text-gold">{hint}</span>}
    </button>
  );
}

// Account control in the header.
// Signed out: a brand "Sign in" button (icon only on narrow phones).
// Signed in: avatar with tier and progress; opens a menu that grows from its top-right
// corner. The menu closes on outside click, Escape, or after choosing an item, and
// supports arrow-key navigation between items.
export default function ProfileWidget({ user, volume, coins, onSignIn, onOpen, onDaily, onSignOut, onAdmin }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null), menu = useRef(null), trigger = useRef(null);

  useEffect(() => {
    if (!open) return;
    const away = e => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const key = e => {
      if (e.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const items = [...(menu.current?.querySelectorAll("[role=menuitem]:not([disabled])") || [])];
        if (!items.length) return;
        e.preventDefault();
        const i = items.indexOf(document.activeElement);
        items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length].focus();
      }
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  if (!user) {
    return (
      <button type="button" onClick={onSignIn}
        className="pressable flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[10px] bg-brand-fill px-2.5 text-[13px] font-semibold text-bg-0 shadow-[inset_0_1px_0_rgb(255_255_255/.45),0_8px_24px_-10px_rgb(var(--brand)/.7)] transition-shadow duration-hover ease-out hover:shadow-[inset_0_1px_0_rgb(255_255_255/.5),0_12px_30px_-10px_rgb(var(--brand)/.85)] sm:px-3.5">
        <LogIn className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Sign in</span>
      </button>
    );
  }

  const t = tierOf(volume, user?.vipTier), daily = canClaimDaily(user);
  const go = f => () => { setOpen(false); f(); };

  return (
    <div ref={ref} className="relative shrink-0">
      <button ref={trigger} type="button" onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu"
        className="pressable flex h-9 items-center gap-2 rounded-[10px] border border-line bg-bg-1/70 p-0.5 shadow-hairline transition-colors duration-hover ease-out hover:border-line-strong sm:pr-2">
        <span className="relative">
          <Avatar i={user.avatar} className="h-8 w-8" />
          {daily && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-bg-1 bg-gold" aria-label="Daily bonus available" />}
        </span>
        <span className="hidden min-w-[92px] text-left leading-tight 2xl:block">
          <span className="flex max-w-[140px] items-center gap-1 text-[13px] font-semibold text-fg-1"><span className="truncate">{user.nickname}</span>{user.verified !== false && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald" aria-label="Verified" />}</span>
          <span className="block text-[9px] font-bold uppercase tracking-[.14em]" style={{ color: t.color }}>{t.name}</span>
          <span className="mt-0.5 block h-0.5 w-full overflow-hidden rounded-full bg-white/10">
            <span className="block h-full origin-left rounded-full" style={{ transform: `scaleX(${Math.max(0.04, t.progress)})`, background: t.color }} />
          </span>
        </span>
        <ChevronDown className={`hidden h-4 w-4 text-fg-3 transition-transform duration-hover ease-out sm:block ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div ref={menu} role="menu" aria-label="Account" variants={popover} initial="hidden" animate="show" exit="exit"
            style={{ transformOrigin: "top right" }}
            className="glass absolute right-0 top-[calc(100%+10px)] z-50 w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-card shadow-e3">
            <div className="flex items-center gap-3 border-b border-line p-4">
              <Avatar i={user.avatar} className="h-12 w-12" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5"><span className="truncate font-semibold text-fg-1">{user.nickname}</span>{user.verified !== false && <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-emerald/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald"><BadgeCheck className="h-3 w-3" />Verified</span>}</div>
                <div className="truncate text-small text-fg-3">{user.telegram && user.contact === "telegram" ? user.telegram : user.email || `via ${user.provider}`}</div>
              </div>
            </div>
            <div className="space-y-2.5 border-b border-line p-4 text-[14px]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-fg-2"><GoldCoinIcon className="h-4 w-4" glow={false} />Balance</span>
                <b className="num text-gold">{fmt(coins)}</b>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-fg-2">{t.name}</span>
                <span className="text-small font-semibold" style={{ color: t.color }}>{t.discount}% off orders</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full origin-left rounded-full" style={{ transform: `scaleX(${Math.max(0.03, t.progress)})`, background: t.color }} />
              </div>
              <div className="text-[12px] text-fg-3">{t.next ? `${fmt(t.toNext)} more coins in orders to ${t.next.name}` : "Top tier reached"}</div>
            </div>
            <div className="p-2">
              {user.role === "admin" && <Item icon={<LayoutDashboard />} onClick={go(onAdmin)} hint="ADMIN">Admin panel</Item>}
              <Item icon={<UserRound />} onClick={go(() => onOpen("overview"))}>My profile</Item>
              <Item icon={<ListOrdered />} onClick={go(() => onOpen("orders"))}>My orders</Item>
              <Item icon={<ShieldCheck />} onClick={go(() => onOpen("settings"))}>Security</Item>
              <Item icon={<Gift />} onClick={go(onDaily)} disabled={!daily} hint={daily ? `+${fmt(DAILY_BONUS)}` : null}>{daily ? "Daily bonus" : "Daily bonus claimed"}</Item>
              <div className="my-1 h-px bg-line" />
              <Item icon={<LogOut />} onClick={go(onSignOut)} danger>Sign out</Item>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
