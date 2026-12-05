import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogIn, ChevronDown, LayoutDashboard, Gift, Link2, LogOut } from "lucide-react";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import Avatar from "./Avatars.jsx";
import { tierOf, canClaimDaily, DAILY_BONUS } from "../auth.js";
import { fmt } from "../data.js";

export default function ProfileWidget({ user, volume, coins, onSignIn, onOpen, onDaily, onSignOut }) {
  const [open, setOpen] = useState(false), ref = useRef(null);
  useEffect(() => { const f = e => !ref.current?.contains(e.target) && setOpen(false); document.addEventListener("pointerdown", f); return () => document.removeEventListener("pointerdown", f); }, []);
  if (!user) return (
    <button onClick={onSignIn} className="flex h-[50px] items-center gap-2 rounded-xl bg-neon-mint px-4 text-sm font-bold text-black shadow-[0_0_24px_-6px_#19f5a6] hover:brightness-110">
      <LogIn className="h-4 w-4" /><span className="hidden sm:inline">Sign in / Register</span><span className="sm:hidden">Sign in</span>
    </button>
  );
  const t = tierOf(volume), daily = canClaimDaily(user);
  const go = f => () => { setOpen(false); f(); };
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex h-[50px] items-center gap-2.5 rounded-xl border border-white/10 bg-ink-900/80 py-1.5 pl-1.5 pr-2.5 hover:bg-white/[.06]">
        <div className="relative"><Avatar i={user.avatar} className="h-9 w-9" />{daily && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-ink-900 bg-amber-400" />}</div>
        <div className="hidden min-w-[96px] text-left leading-tight sm:block">
          <div className="max-w-[120px] truncate text-sm font-semibold">{user.nickname}</div>
          <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: t.color }}>{t.name}</div>
          <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${Math.max(4, t.progress * 100)}%`, background: t.color }} /></div>
        </div>
        <ChevronDown className={`h-4 w-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: .97 }} transition={{ duration: .15 }}
            className="absolute right-0 top-[calc(100%+8px)] z-50 w-72 overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-white/[.07] p-4">
              <Avatar i={user.avatar} className="h-12 w-12" />
              <div className="min-w-0"><div className="truncate font-semibold">{user.nickname}</div><div className="truncate text-xs text-slate-400">{user.email || `via ${user.provider}`}</div></div>
            </div>
            <div className="space-y-2 border-b border-white/[.07] p-4 text-sm">
              <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-slate-400"><GoldCoinIcon className="h-4 w-4" glow={false} />Balance</span><b className="text-amber-200">{fmt(coins)}</b></div>
              <div className="flex items-center justify-between"><span className="text-slate-400">{t.name}</span><span className="text-xs" style={{ color: t.color }}>{t.discount}% off orders</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full" style={{ width: `${Math.max(3, t.progress * 100)}%`, background: t.color }} /></div>
              <div className="text-[11px] text-slate-500">{t.next ? `${fmt(t.toNext)} more coins in orders to ${t.next.name}` : "Top tier reached"}</div>
            </div>
            <div className="p-2 text-sm">
              <button onClick={go(() => onOpen("overview"))} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-white/5"><LayoutDashboard className="h-4 w-4 text-slate-400" />My dashboard</button>
              <button onClick={go(onDaily)} disabled={!daily} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-white/5 disabled:opacity-50"><Gift className="h-4 w-4 text-amber-300" />{daily ? `Daily bonus · +${fmt(DAILY_BONUS)}` : "Daily bonus claimed"}</button>
              <button onClick={go(() => onOpen("settings"))} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 hover:bg-white/5"><Link2 className="h-4 w-4 text-slate-400" />Linked platforms</button>
              <button onClick={go(onSignOut)} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-rose-300 hover:bg-rose-500/10"><LogOut className="h-4 w-4" />Sign out</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
