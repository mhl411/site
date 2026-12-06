import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn, ChevronDown, Shield, Gift, History, Settings2, LogOut, BadgeCheck, LayoutDashboard, Crown, UserPlus } from "lucide-react";
import ClubCrest from "./ClubCrest.jsx";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import { tierOf, canClaimDaily, DAILY_BONUS } from "../auth.js";
import { fmt, fmtShort } from "../data.js";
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
export default function ProfileWidget({ user, volume, coins, club, bonus = 0, onSignIn, onOpen, onDaily, onSignOut, onAdmin }) {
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
        className="pressable flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-[8px] bg-brand-fill px-2 text-[12px] font-semibold text-bg-0 shadow-[inset_0_1px_0_rgb(255_255_255/.45),0_8px_24px_-10px_rgb(var(--brand)/.7)] transition-shadow duration-hover ease-out hover:shadow-[inset_0_1px_0_rgb(255_255_255/.5),0_12px_30px_-10px_rgb(var(--brand)/.85)] sm:h-9 sm:rounded-[10px] sm:px-3.5 sm:text-[13px]">
        <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
        <span className="sr-only sm:not-sr-only">Sign in</span>
      </button>
    );
  }

  const t = tierOf(volume, user?.vipTier), daily = canClaimDaily(user);
  const go = f => () => { setOpen(false); f(); };

  return (
    <div ref={ref} className="relative shrink-0">
      <button ref={trigger} type="button" onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open} aria-label={`${club?.name || "My Club"}: account menu`}
        className="pressable flex h-7 items-center gap-2 rounded-[8px] border border-line bg-bg-1/70 p-0.5 shadow-hairline transition-colors duration-hover ease-out hover:border-line-strong sm:h-9 sm:rounded-[10px] sm:pr-2">
        <span className="relative">
          <ClubCrest crest={club?.crest} className="h-6 w-6 sm:h-8 sm:w-8" glow={false} />
          {club?.ovr ? <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-brand px-0.5 font-display text-[9px] font-black leading-[11px] text-bg-0 2xl:hidden">{club.ovr}</span> : null}
          {daily && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-bg-1 bg-gold" aria-label="Daily bonus available" />}
        </span>
        <span className="hidden min-w-[96px] text-left leading-tight 2xl:block">
          <span className="block max-w-[150px] truncate font-display text-[13px] font-black uppercase italic text-fg-1" data-no-i18n>{club?.name}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold">
            <span className="flex items-center gap-1 text-gold"><GoldCoinIcon className="h-3 w-3" glow={false} /><span className="num">{fmtShort(coins)}</span></span>
            <span className="rounded bg-brand/15 px-1 font-display text-[10.5px] font-black text-brand">{club?.ovr || "—"} OVR</span>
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
              <ClubCrest crest={club?.crest} className="h-12 w-12" glow={false} />
              <div className="min-w-0">
                <div className="truncate font-display text-[15px] font-black uppercase italic text-fg-1" data-no-i18n>{club?.name}</div>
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
                <span className="text-small font-semibold" style={{ color: t.color }}>{t.cashback ? `${t.discount}% off · ${t.cashback}% cashback` : "Base rate"}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <div className="h-full origin-left rounded-full" style={{ transform: `scaleX(${Math.max(0.03, t.progress)})`, background: t.color }} />
              </div>
              <div className="text-[12px] text-fg-3">{t.next ? `${fmt(t.toNext)} more coins in orders to ${t.next.name}` : "Top tier reached"}</div>
            </div>
            <div className="p-2">
              {user.role === "admin" && <Item icon={<LayoutDashboard />} onClick={go(onAdmin)} hint="ADMIN">Admin panel</Item>}
              <Item icon={<Shield />} onClick={go(() => onOpen("squad"))} hint={club?.ovr ? `${club.ovr} OVR` : null}>My Club</Item>
              <Item icon={<History />} onClick={go(() => onOpen("history"))}>Club history</Item>
              <Item icon={<Crown />} onClick={go(() => onOpen("vip"))} hint={bonus ? `+${fmtShort(bonus)}` : null}>VIP & bonus</Item>
              <Item icon={<UserPlus />} onClick={go(() => onOpen("invite"))}>Invite a friend</Item>
              <Item icon={<Settings2 />} onClick={go(() => onOpen("settings"))}>Club settings</Item>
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
