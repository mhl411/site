import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Send, CheckCircle2, RotateCcw, Headset, Bot, User, Crown, Coins, ReceiptText, Gift, MessagesSquare, Zap, KeyRound, WifiOff, Cloud } from "lucide-react";
import { useTickets, sendOp, markOpRead, setStatus, giveBonus, unreadForOp, awaiting, lastMsg, REMOTE, getOpKey, setOpKey } from "../support.js";
import { statusOf } from "../orders.js";
import { fmt } from "../data.js";
import { sfx } from "../sfx.js";
import { Btn, Pill, fmtK } from "./kit.jsx";

// Support Desk (Intercom / Crisp style): conversations on the left, the chat in the middle,
// the customer's file on the right. Chats come from the site's support widget: through Supabase
// (any device, needs the operator key) or localStorage (tabs of this browser).
const MACROS = {
  ru: ["Здравствуйте! Проверяем вашу заявку, ожидайте 5 минут", "Монеты успешно зачислены на ваш счёт!", "Уточните, пожалуйста, номер вашей заявки"],
  en: ["Hello! We're checking your order, please wait 5 minutes", "The coins have been credited to your account!", "Could you please tell me your order number?"],
};
const BONUS = 25000;
const FILTERS = [["all", "All"], ["waiting", "Awaiting reply"], ["closed", "Closed"]];
const time = at => { const d = new Date(at); return d.toDateString() === new Date().toDateString() ? d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : d.toLocaleDateString([], { day: "numeric", month: "short" }); };
const STATUS_TONE = { pending: "gold", processing: "info", completed: "emerald", cancelled: "danger" };

export const waitingCount = list => list.filter(awaiting).length;

export default function SupportDesk({ s, user, onToast }) {
  const { list, avg, error, ready } = useTickets("op");
  const [filter, setFilter] = useState("all"), [q, setQ] = useState(""), [sel, setSel] = useState(null);
  const [text, setText] = useState(""), [lang, setLang] = useState("ru");
  const end = useRef(null), heard = useRef(null);

  const shown = useMemo(() => list
    .filter(t => filter === "all" || (filter === "waiting" ? awaiting(t) : t.status === "solved"))
    .filter(t => !q || `${t.id} ${t.nick} ${t.msgs.map(m => m.text).join(" ")}`.toLowerCase().includes(q.toLowerCase()))
    // Legend VIP (personal manager) chats that await a reply go first
    .sort((a, b) => (awaiting(b) && b.vip === "Legend VIP") - (awaiting(a) && a.vip === "Legend VIP") || b.updatedAt - a.updatedAt), [list, filter, q]);
  const t = list.find(x => x.id === sel) || null;
  useEffect(() => { if (!sel && shown[0]) setSel(shown[0].id); }, [shown, sel]);

  // read receipts for the visitor + scroll to the newest message
  const unread = t ? unreadForOp(t) : 0;
  useEffect(() => { if (t && unread) markOpRead(t.id); }, [t?.id, unread]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [t?.id, t?.msgs.length]);
  // a sound when a visitor writes
  const newest = list.flatMap(x => x.msgs.filter(m => m.from === "user")).reduce((a, m) => Math.max(a, m.at), 0);
  useEffect(() => { if (heard.current && newest > heard.current) sfx.coin(); heard.current = newest; }, [newest]);

  const reply = txt => { if (!t || !txt.trim()) return; sendOp(t.id, txt, user?.nickname); setText(""); };
  // the visitor's own snapshot (sent with each message); in local mode fall back to this browser's wallet
  const orders = useMemo(() => !t ? [] : t.snap?.orders || (REMOTE ? [] : (s.orders || []).filter(o => (t.guest ? !o.user : o.user === t.nick)).slice(0, 5)), [t, s.orders]);
  const coins = t?.snap ? t.snap.coins : REMOTE ? null : s.coins || 0;
  const bonus = () => {
    if (!t || t.bonus) return;
    giveBonus(t.id, BONUS, `+${fmt(BONUS)} bonus coins were credited to you for the wait.`)
      .then(() => onToast?.(`+${fmtK(BONUS)} credited to ${t.nick}`), e => onToast?.(`Bonus failed: ${e.message}`));
  };

  if (REMOTE && error === "key") return <KeyForm bad={!!getOpKey()} />;

  return (
    <>
    {REMOTE && (
      <div className={`mb-2 flex items-center gap-2 text-[12px] ${error ? "text-danger" : "text-fg-3"}`}>
        {error ? <><WifiOff className="h-3.5 w-3.5" />Support server unreachable, retrying…</> : <><Cloud className="h-3.5 w-3.5 text-brand" />{ready ? "Connected to the support server · chats from every device" : "Connecting…"}</>}
        {!error && <button type="button" onClick={() => setOpKey("")} className="ml-auto text-fg-3 underline-offset-2 hover:text-fg-1 hover:underline">Sign out of the desk</button>}
      </div>
    )}
    <div className="grid h-[calc(100dvh-210px)] min-h-[520px] grid-cols-1 overflow-hidden rounded-[16px] border border-line bg-bg-1/80 shadow-hairline md:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px]">
      {/* conversations */}
      <aside className="flex min-h-0 flex-col border-b border-line md:border-b-0 md:border-r">
        <div className="space-y-2 border-b border-line p-3">
          <label className="flex h-9 items-center gap-2 rounded-[10px] border border-line bg-bg-0/60 px-2.5 text-fg-3 focus-within:border-brand/60">
            <Search className="h-4 w-4" /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, ticket or text" className="min-w-0 flex-1 bg-transparent text-[13px] text-fg-1 outline-none placeholder:text-fg-3" />
          </label>
          <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-bg-0/60 p-1">
            {FILTERS.map(([id, l]) => {
              const n = id === "waiting" ? waitingCount(list) : null;
              return (
                <button key={id} type="button" onClick={() => setFilter(id)} className={`relative rounded-[8px] px-1 py-1.5 text-[11.5px] font-semibold ${filter === id ? "text-fg-1" : "text-fg-3 hover:text-fg-2"}`}>
                  {filter === id && <motion.span layoutId="desk-filter" className="absolute inset-0 rounded-[8px] bg-white/[.07]" />}
                  <span className="relative">{l}{n ? <span className="ml-1 rounded-full bg-danger px-1.5 text-[10px] text-white">{n}</span> : null}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {!shown.length && <p className="p-5 text-center text-[13px] text-fg-3">{REMOTE ? "No conversations yet. They appear here when a visitor writes in the support chat (bottom right of the site)." : "No conversations yet. Open the site in another tab and write in the support chat (bottom right)."}</p>}
          {shown.map(x => {
            const lm = lastMsg(x), n = unreadForOp(x), on = x.id === sel;
            return (
              <button key={x.id} type="button" onClick={() => setSel(x.id)}
                className={`relative flex w-full gap-3 border-b border-line/60 px-3 py-3 text-left transition-colors ${on ? "bg-brand/[.08]" : "hover:bg-white/[.03]"}`}>
                {on && <span className="absolute inset-y-0 left-0 w-[3px] bg-brand" />}
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[13px] font-bold ${x.guest ? "bg-white/[.06] text-fg-2" : "bg-gold/15 text-gold"}`}>{(x.nick || "G")[0].toUpperCase()}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <b className="truncate text-[13.5px] text-fg-1">{x.nick}</b>
                    {x.guest && <span className="text-[10px] uppercase text-fg-3">guest</span>}
                    {x.vip === "Legend VIP" && <span className="rounded bg-gold/15 px-1 text-[10px] font-bold uppercase text-gold">Personal manager</span>}
                    <span className="ml-auto shrink-0 text-[11px] text-fg-3">{time(x.updatedAt)}</span>
                  </span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-fg-3">{lm?.from === "op" ? "You: " : ""}{lm?.text}</span>
                  <span className="mt-1 flex items-center gap-1.5">
                    <Pill tone={x.status === "solved" ? "emerald" : awaiting(x) ? "gold" : "info"}>{x.status === "solved" ? "Solved" : awaiting(x) ? "Awaiting reply" : "Open"}</Pill>
                    <span className="font-mono text-[10px] text-fg-3">{x.id}</span>
                    {n > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[10.5px] font-bold text-white">{n}</span>}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <div className="border-t border-line px-3 py-2 text-[11.5px] text-fg-3">Avg. first reply: {avg ? `${avg} min` : "no data yet"} · shown to visitors</div>
      </aside>

      {/* chat */}
      <section className="flex min-h-0 flex-col">
        {!t ? (
          <div className="grid flex-1 place-items-center p-6 text-center text-fg-3"><div><MessagesSquare className="mx-auto mb-2 h-8 w-8" />Pick a conversation</div></div>
        ) : (
          <>
            <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold text-fg-1">{t.nick} <span className="font-mono text-[11px] font-normal text-fg-3">{t.id}</span></div>
                <div className="text-[12px] text-fg-3">Started {new Date(t.createdAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
              </div>
              {t.status === "solved"
                ? <Btn size="sm" icon={RotateCcw} onClick={() => setStatus(t.id, "open")}>Reopen</Btn>
                : <Btn size="sm" tone="emerald" icon={CheckCircle2} onClick={() => setStatus(t.id, "solved")}>Close ticket (solved)</Btn>}
            </header>
            <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4">
              {t.msgs.map(m => m.from === "system" ? (
                <div key={m.id} className="text-center text-[11.5px] text-fg-3">{m.text}</div>
              ) : (
                <div key={m.id} className={`flex flex-col ${m.from === "user" ? "items-start" : "items-end"}`}>
                  <span className="mb-0.5 flex items-center gap-1 text-[10.5px] font-semibold uppercase tracking-wider text-fg-3">
                    {m.from === "user" ? <><User className="h-3 w-3" />{t.nick}</> : m.from === "bot" ? <><Bot className="h-3 w-3" />Auto-greeting</> : <><Headset className="h-3 w-3 text-brand" />{m.nick || "Operator"}</>}
                  </span>
                  <div className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed ${m.from === "user" ? "rounded-tl-md border border-line bg-bg-2 text-fg-1" : m.from === "bot" ? "rounded-tr-md border border-line bg-bg-2/50 text-fg-3" : "rounded-tr-md bg-brand text-bg-0"}`}>{m.text}</div>
                  <span className="mt-0.5 text-[10.5px] text-fg-3">{time(m.at)}{m.from === "op" && m.at <= (t.userRead || 0) ? " · seen" : ""}</span>
                </div>
              ))}
              <div ref={end} />
            </div>
            <div className="border-t border-line p-3">
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-gold" />
                {MACROS[lang].map(m => (
                  <button key={m} type="button" onClick={() => reply(m)} title="Send now"
                    className="max-w-full truncate rounded-full border border-line bg-bg-0/50 px-2.5 py-1 text-[12px] text-fg-2 transition-colors hover:border-brand/50 hover:text-fg-1">{m}</button>
                ))}
                <button type="button" onClick={() => setLang(l => (l === "ru" ? "en" : "ru"))} className="ml-auto rounded-md px-1.5 py-0.5 text-[10.5px] font-bold uppercase text-fg-3 hover:text-fg-1" title="Macro language">{lang}</button>
              </div>
              <form onSubmit={e => { e.preventDefault(); reply(text); }} className="flex items-end gap-2">
                <textarea value={text} onChange={e => setText(e.target.value)} rows={2} placeholder="Type a reply… (Enter to send, Shift+Enter for a new line)"
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); reply(text); } }}
                  className="min-h-[44px] min-w-0 flex-1 resize-none rounded-[10px] border border-line bg-bg-0/60 px-3 py-2 text-[14px] text-fg-1 outline-none placeholder:text-fg-3 focus:border-brand/60" />
                <Btn tone="brand" icon={Send} type="submit" disabled={!text.trim()}>Send reply</Btn>
              </form>
            </div>
          </>
        )}
      </section>

      {/* customer file */}
      <aside className="hidden min-h-0 flex-col overflow-y-auto border-l border-line p-4 xl:flex">
        {t && (
          <AnimatePresence mode="wait">
            <motion.div key={t.id} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="space-y-4">
              <div className="flex items-center gap-3">
                <span className={`grid h-12 w-12 place-items-center rounded-full text-[18px] font-bold ${t.guest ? "bg-white/[.06] text-fg-2" : "bg-gold/15 text-gold"}`}>{(t.nick || "G")[0].toUpperCase()}</span>
                <div className="min-w-0">
                  <div className="truncate text-[15px] font-semibold text-fg-1">{t.nick}</div>
                  <div className="text-[12px] text-fg-3">{t.guest ? "Guest (not signed in)" : "Registered account"}</div>
                </div>
              </div>
              <dl className="space-y-2 text-[13px]">
                {t.vip && <div className="flex items-center justify-between"><dt className="flex items-center gap-1.5 text-fg-3"><Crown className="h-3.5 w-3.5" />VIP</dt><dd className="font-semibold text-gold">{t.vip}</dd></div>}
                <div className="flex items-center justify-between"><dt className="flex items-center gap-1.5 text-fg-3"><Coins className="h-3.5 w-3.5" />Coin balance</dt><dd className="num font-semibold text-fg-1">{coins == null ? "—" : fmt(coins)}</dd></div>
                <div className="flex items-center justify-between"><dt className="flex items-center gap-1.5 text-fg-3"><ReceiptText className="h-3.5 w-3.5" />Last order</dt><dd className="num font-semibold text-fg-1">{t.lastOrder || "—"}</dd></div>
              </dl>
              <p className="text-[11px] leading-snug text-fg-3">{t.snap ? "Balance and orders as the visitor's browser reported them with their last message." : "Balance and orders are this browser's wallet (demo storage)."}</p>
              <div>
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3">Recent orders</div>
                {!orders.length && <p className="text-[12.5px] text-fg-3">No orders.</p>}
                <ul className="space-y-1.5">
                  {orders.map(o => { const st = statusOf(o); return (
                    <li key={o.id} className="flex items-center gap-2 rounded-[10px] border border-line bg-bg-0/40 px-2.5 py-2 text-[12.5px]">
                      <span className="num font-semibold text-fg-1">{o.id}</span>
                      <span className="num text-fg-3">{fmtK(o.total)}</span>
                      <span className="ml-auto"><Pill tone={STATUS_TONE[st] || "info"}>{st}</Pill></span>
                    </li>
                  ); })}
                </ul>
              </div>
              <Btn tone="gold" icon={Gift} className="w-full" disabled={!!t.bonus} onClick={bonus}>
                {t.bonus ? `+${fmtK(t.bonus)} already credited` : `Credit +${fmtK(BONUS)} bonus coins for the wait`}
              </Btn>
              <p className="text-[11px] leading-snug text-fg-3">Credited by the visitor's own browser the next time the site is open there (demo wallets live in the browser). The visitor sees a note in the chat.</p>
            </motion.div>
          </AnimatePresence>
        )}
      </aside>
    </div>
    </>
  );
}

function KeyForm({ bad }) {
  const [k, setK] = useState("");
  return (
    <form onSubmit={e => { e.preventDefault(); if (k.trim()) setOpKey(k); }}
      className="mx-auto mt-10 max-w-md space-y-3 rounded-[16px] border border-line bg-bg-1/80 p-6 shadow-hairline">
      <div className="flex items-center gap-2 text-[16px] font-semibold text-fg-1"><KeyRound className="h-5 w-5 text-gold" />Operator key</div>
      <p className="text-[13px] leading-relaxed text-fg-3">The support chat runs on Supabase. Enter the operator key once on this device. Get it in Supabase → SQL Editor: <code className="rounded bg-bg-0 px-1 text-fg-2">select admin_key from support_config;</code></p>
      {bad && <p className="text-[12.5px] text-danger">That key was not accepted.</p>}
      <input value={k} onChange={e => setK(e.target.value)} placeholder="Operator key" aria-label="Operator key" autoComplete="off" spellCheck={false}
        className="h-10 w-full rounded-[10px] border border-line bg-bg-0/60 px-3 font-mono text-[13px] text-fg-1 outline-none focus:border-brand/60" />
      <Btn tone="brand" icon={KeyRound} type="submit" disabled={!k.trim()}>Open the Support Desk</Btn>
    </form>
  );
}
