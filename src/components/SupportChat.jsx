import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Headset, Bot, Check, CheckCheck, Crown, ReceiptText, User } from "lucide-react";
import { popover, fadeUp } from "../motion.js";
import { useScrollState, useMedia } from "../ui/hooks.js";
import { sfx } from "../sfx.js";
import { translateText } from "../domI18n.js";
import { useTickets, ticketOf, ownerKey, sendUser, markUserRead, unreadForUser, guest, setGuestName, REMOTE } from "../support.js";

// Live support widget. Messages go to the Support Desk in the Admin panel (admin.html): through
// Supabase when SUPPORT_SUPABASE is set (any device), otherwise through localStorage (this browser).
// Shows the real state: "Operator online" only while a Support Desk tab is open, and the
// average reply time measured from answered chats.
const CHIPS = ["Where is my order?", "How does coin crediting work?", "Problem with a promo code"];

const CLAIMED = "support_bonus_claimed";
const claimed = () => { try { return JSON.parse(localStorage.getItem(CLAIMED)) || {}; } catch { return {}; } };

export default function SupportChat({ raised = false, user = null, vip = null, lastOrder = null, snap = null, onBonus }) {
  const [open, setOpen] = useState(false), [input, setInput] = useState("");
  const { list, online, avg } = useTickets("user", { fast: open });
  const owner = ownerKey(user);
  const ticket = ticketOf(list, owner);
  const unread = unreadForUser(ticket);
  const [name, setName] = useState(() => guest().name);
  const end = useRef(null), fab = useRef(null), seen = useRef(null);
  const { dir } = useScrollState(24);
  const wide = useMedia("(min-width: 1024px)");
  const bottom = `calc(var(--bottom-nav) + 16px${raised && !wide ? " + 68px" : ""})`;
  const hidden = !open && dir === "down";

  // new operator reply: sound (once per message) and mark read while the window is open
  const lastOp = ticket?.msgs.filter(m => m.from === "op").slice(-1)[0];
  useEffect(() => {
    if (!lastOp) return;
    if (seen.current && seen.current !== lastOp.id) sfx.coin();
    seen.current = lastOp.id;
  }, [lastOp?.id]);
  useEffect(() => { if (open && ticket && unread) markUserRead(ticket.id); }, [open, ticket?.id, unread]);
  // a bonus the operator gave: this browser credits it to the wallet once
  useEffect(() => {
    if (!ticket?.bonus || !onBonus) return;
    const c = claimed(), due = ticket.bonus - (c[ticket.id] || 0);
    if (due <= 0) return;
    try { localStorage.setItem(CLAIMED, JSON.stringify({ ...c, [ticket.id]: ticket.bonus })); } catch {}
    onBonus(due);
  }, [ticket?.id, ticket?.bonus]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [ticket?.msgs.length, open]);
  useEffect(() => {
    if (!open) return undefined;
    const key = e => { if (e.key === "Escape") { setOpen(false); fab.current?.focus(); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const send = text => {
    if (!text.trim()) return;
    const g = user ? null : setGuestName(name);
    sendUser(owner, text, {
      nick: user ? user.nickname : (g.name || "Guest"), userId: user?.id || null, guest: !user,
      vip: user ? vip : null, lastOrder: lastOrder || null, snap,
    });
    setInput(""); sfx.tap();
  };

  const msgs = ticket?.msgs || [];
  const lastUserAt = msgs.filter(m => m.from === "user").slice(-1)[0]?.at;
  const read = ticket && lastUserAt && ticket.opRead >= lastUserAt;
  const solved = ticket?.status === "solved";

  return (
    <div className="fixed right-4 z-[65] transition-[bottom] duration-enter ease-out sm:right-6" style={{ bottom }}>
      <AnimatePresence>
        {open && (
          <motion.div role="dialog" aria-label="Support chat" variants={popover} initial="hidden" animate="show" exit="exit"
            style={{ transformOrigin: "bottom right" }}
            className="glass absolute bottom-[60px] right-0 flex h-[min(560px,calc(100dvh-var(--bottom-nav)-140px))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-card shadow-e3">
            {/* header */}
            <div className="flex items-center gap-3 border-b border-line bg-[linear-gradient(180deg,rgb(var(--brand)/.10),transparent)] px-4 py-3">
              <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand/15 text-brand ring-1 ring-brand/30">
                <Headset className="h-5 w-5" />
                <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-bg-1 ${online ? "bg-brand" : "bg-fg-3"}`} />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-[14px] font-semibold text-fg-1">Support <span className="text-fg-3">•</span> <span className={online ? "text-brand" : "text-fg-3"}>{online ? "Operator online" : "Operator away"}</span></div>
                <div className="truncate text-[12px] text-fg-3">{vip === "Legend VIP" ? <span className="font-semibold text-gold">Legend VIP · your chats go to the top of the queue</span> : avg ? <>Average reply time: <span className="num">{avg}</span> min</> : "Replies appear in this window"}</div>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat"
                className="pressable ml-auto grid h-9 w-9 shrink-0 place-items-center rounded-field text-fg-3 transition-colors duration-hover ease-out hover:bg-white/[.07] hover:text-fg-1"><X className="h-4 w-4" /></button>
            </div>

            {/* who is writing */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-4 py-2 text-[11.5px]">
              {user ? (
                <>
                  <span className="flex items-center gap-1 rounded-full bg-white/[.05] px-2 py-0.5 text-fg-2"><User className="h-3 w-3" />{user.nickname}</span>
                  {vip && <span className="flex items-center gap-1 rounded-full bg-gold/10 px-2 py-0.5 text-gold"><Crown className="h-3 w-3" />{vip}</span>}
                  {lastOrder && <span className="flex items-center gap-1 rounded-full bg-white/[.05] px-2 py-0.5 text-fg-2"><ReceiptText className="h-3 w-3" /><span className="num">{lastOrder}</span></span>}
                  <span className="text-fg-3">· shared with the operator</span>
                </>
              ) : (
                <label className="flex w-full items-center gap-2 text-fg-3">
                  <User className="h-3.5 w-3.5 shrink-0" />
                  <input value={name} onChange={e => setName(e.target.value.slice(0, 32))} placeholder="Your name (optional)" aria-label="Your name"
                    className="h-7 min-w-0 flex-1 rounded-md border border-line bg-bg-2/70 px-2 text-[12.5px] text-fg-1 outline-none placeholder:text-fg-3 focus:border-brand/60" />
                  <span className="shrink-0">or just write</span>
                </label>
              )}
            </div>

            {/* messages */}
            <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-4" aria-live="polite">
              {!msgs.length && (
                <div className="rounded-2xl rounded-bl-md border border-line bg-bg-2/80 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-fg-1">
                  Hi! Write your question and an operator will answer here. Pick a quick topic below or type your own.
                </div>
              )}
              {msgs.map(m => m.from === "system" ? (
                <div key={m.id} className="py-1 text-center text-[11.5px] text-fg-3">{m.text}</div>
              ) : (
                <motion.div key={m.id} variants={fadeUp} initial="hidden" animate="show" className={`flex flex-col ${m.from === "user" ? "items-end" : "items-start"}`}>
                  {m.from !== "user" && (
                    <span className="mb-0.5 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-fg-3">
                      {m.from === "bot" ? <><Bot className="h-3 w-3" />Assistant</> : <><Headset className="h-3 w-3 text-brand" />Operator{m.nick ? ` · ${m.nick}` : ""}</>}
                    </span>
                  )}
                  <div className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed ${m.from === "user" ? "rounded-br-md bg-brand text-bg-0" : m.from === "bot" ? "rounded-bl-md border border-line bg-bg-2/60 text-fg-2" : "rounded-bl-md border border-brand/30 bg-bg-2/90 text-fg-1"}`}>{m.text}</div>
                  <span className="mt-0.5 text-[10.5px] text-fg-3">
                    {new Date(m.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    {m.from === "user" && m.at === lastUserAt && (read
                      ? <span className="ml-1 inline-flex items-center gap-0.5 text-brand"><CheckCheck className="h-3 w-3" />Read by operator</span>
                      : <span className="ml-1 inline-flex items-center gap-0.5"><Check className="h-3 w-3" />Sent</span>)}
                  </span>
                </motion.div>
              ))}
              <div ref={end} />
            </div>

            {(!ticket || solved) && (
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2">
                {CHIPS.map(c => (
                  <button key={c} type="button" onClick={() => send(translateText(c) ?? c)}
                    className="pressable shrink-0 rounded-full border border-line px-3 py-1.5 text-[12px] text-fg-2 transition-colors duration-hover ease-out hover:border-brand/50 hover:text-fg-1">{c}</button>
                ))}
              </div>
            )}
            <form onSubmit={e => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-line p-3">
              <input value={input} onChange={e => setInput(e.target.value)} placeholder={solved ? "Write to open a new question…" : "Write a message…"} aria-label="Message" data-autofocus maxLength={1000}
                className="h-10 min-w-0 flex-1 rounded-field border border-line bg-bg-2/80 px-3 text-[14px] text-fg-1 outline-none transition-[border-color,box-shadow] duration-hover ease-out placeholder:text-fg-3 focus:border-brand/60 focus:shadow-[0_0_0_3px_rgb(var(--brand)/.14)]" />
              <button type="submit" aria-label="Send" disabled={!input.trim()} className="pressable grid h-10 w-10 place-items-center rounded-field bg-brand text-bg-0 disabled:opacity-50"><Send className="h-4 w-4" /></button>
            </form>
            <p className="px-3 pb-2 text-center text-[10.5px] text-fg-3">{REMOTE ? "Chats are stored on the Z1-FUT support server. Never share passwords or card numbers." : "Demo: chats are kept in this browser. Never share passwords or card numbers."}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className={`relative flex items-center gap-2 transition-[transform,opacity] duration-enter ease-out ${hidden ? "fab-hide" : ""}`}>
        {!open && (
          <span className="hidden items-center gap-1.5 rounded-full border border-line bg-bg-1/90 px-2.5 py-1 text-[11.5px] font-semibold text-fg-2 shadow-e2 sm:flex">
            <span className={`h-2 w-2 rounded-full ${online ? "bg-brand shadow-[0_0_8px_rgb(var(--brand))]" : "bg-fg-3"}`} />{online ? "Operator online" : "Support chat"}
          </span>
        )}
        <button ref={fab} type="button" onClick={() => setOpen(o => !o)} aria-label={open ? "Close support chat" : unread ? `Open support chat, ${unread} new` : "Open support chat"} aria-expanded={open}
          className="relative grid h-14 w-14 place-items-center rounded-full bg-brand-fill text-bg-0 shadow-[inset_0_1px_0_rgb(255_255_255/.45),0_0_0_4px_rgb(var(--brand)/.15),0_12px_32px_-8px_rgb(var(--brand)/.8)]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={open ? "x" : "c"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: .16 }}>
              {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-6 w-6" />}
            </motion.span>
          </AnimatePresence>
          {!open && unread > 0 && (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-bg-0 bg-danger px-1 text-[10.5px] font-bold text-white">{unread > 9 ? "9+" : unread}</motion.span>
          )}
        </button>
      </div>
    </div>
  );
}
