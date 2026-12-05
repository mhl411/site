import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calculator, ChevronDown, MessageCircle, X, Send, Bot, Percent, ArrowRightLeft } from "lucide-react";
import { fmt } from "../data.js";
import { popover, fadeUp } from "../motion.js";
import { useScrollState, useMedia } from "../ui/hooks.js";

const card = "rounded-2xl border border-white/[.06] bg-[#151A23]";
const TAX = .05;
// Valid market price steps: prices snap to these increments.
const step = p => (p < 1000 ? 50 : p < 10000 ? 100 : p < 50000 ? 250 : p < 100000 ? 500 : 1000);
const snapUp = p => { const s = step(p); return Math.ceil(p / s) * s; };
const num = v => parseInt(String(v).replace(/\D/g, ""), 10) || 0;

// 1. Market tax calculator (5%).
export function TaxCalculator() {
  const [mode, setMode] = useState("sell"), [val, setVal] = useState("25,000");
  const v = num(val);
  const sell = mode === "sell" ? v : snapUp(Math.ceil(v / (1 - TAX))), tax = Math.floor(sell * TAX), net = sell - tax;
  const exact = mode === "want" ? Math.ceil(v / (1 - TAX)) : null;
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#F59E0B]/15 text-[#F59E0B]"><Calculator className="h-5 w-5" /></span>
        <h3 className="font-display text-2xl font-bold uppercase tracking-wide">Market tax calculator</h3>
        <span className="rounded-md bg-white/5 px-2 py-0.5 text-xs font-semibold text-slate-400">5% tax</span>
      </div>
      <div className="mt-4 flex rounded-xl border border-white/10 bg-[#0B0E14] p-1">
        {[["sell", "I list for"], ["want", "I want to receive"]].map(([id, label]) => (
          <button key={id} onClick={() => setMode(id)} className={`relative flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${mode === id ? "text-black" : "text-slate-400 hover:text-white"}`}>
            {mode === id && <motion.span layoutId="taxTab" className="absolute inset-0 rounded-lg bg-[#F59E0B]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span className="relative">{label}</span>
          </button>
        ))}
      </div>
      <label className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B0E14] px-3 py-2.5 focus-within:border-[#F59E0B]/70">
        <span className="text-sm text-slate-500">{mode === "sell" ? "Listing price" : "Amount you want"}</span>
        <input value={val} onChange={e => setVal(e.target.value.replace(/[^\d,]/g, ""))} onBlur={() => setVal(fmt(num(val)))} inputMode="numeric" aria-label="Price"
          className="min-w-0 flex-1 bg-transparent text-right font-display text-2xl font-bold tabular-nums outline-none" />
      </label>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[["List for", sell, "text-white"], ["Tax 5%", -tax, "text-rose-400"], ["You receive", net, "text-[#10B981]"]].map(([k, n, c]) => (
          <div key={k} className="rounded-xl bg-[#0B0E14]/70 px-2 py-3">
            <div className="text-[10px] font-semibold uppercase tracking-[.16em] text-slate-500">{k}</div>
            <motion.div key={n} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className={`font-display text-xl font-bold tabular-nums ${c}`}>{n < 0 ? "−" + fmt(-n) : fmt(n)}</motion.div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-2 overflow-hidden rounded-full">
        <motion.div className="bg-[#10B981]" animate={{ width: "95%" }} /><div className="flex-1 bg-rose-500" />
      </div>
      <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
        <ArrowRightLeft className="mt-px h-3.5 w-3.5 shrink-0" />
        {mode === "want" ? <>To receive {fmt(v)} you need {fmt(exact)} before tax, rounded up to the next valid price step ({fmt(step(exact))}).</> : <>Tax is 5% of the listing price, rounded down. Prices move in steps of {fmt(step(v))} at this level.</>}
      </p>
    </section>
  );
}

// 2. FAQ accordion. Answers are reused by the help chat.
export const FAQ = [
  { q: "What is Z1-FUT?", a: "A free, fan-made pack opening simulator. Players and clubs are fictional, and it is not affiliated with EA or any game publisher.", k: ["what", "z1-fut", "z1", "about"] },
  { q: "Is any real money involved?", a: "No. Coins and points are demo currency. You can't buy them, sell them or cash them out, and you can top up points for free at any time.", k: ["money", "pay", "real", "price", "cost", "card"] },
  { q: "How long does a Coin Shop order take?", a: "Instant credit completes in about 2 seconds and Boosted delivery in about 5. You can follow every stage in My orders.", k: ["long", "time", "order", "delivery", "wait", "status"] },
  { q: "How do promo codes and bonuses work?", a: "START takes 5% off the points price. Volume bonuses add 2% from 500K, 5% from 1M, 7% from 2M and 10% from 5M, plus 3% in Boosted mode.", k: ["promo", "code", "bonus", "discount", "start"] },
  { q: "How are pack odds calculated?", a: "Each pack has a fixed table of chances per item slot. The Pack probabilities button in the store shows exactly those numbers.", k: ["odds", "chance", "probab", "pack"] },
  { q: "What happens to duplicates?", a: "They're marked in My club. Use Quick sell duplicates to turn them into coins in one click.", k: ["duplicate", "sell", "club"] },
  { q: "Where is my progress saved?", a: "In this browser only. Clearing site data resets your wallet, club and order history.", k: ["save", "data", "progress", "reset", "account", "login", "password"] },
];
export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section className={`${card} p-5 sm:p-6`}>
      <h3 className="font-display text-2xl font-bold uppercase tracking-wide">FAQ</h3>
      <div className="mt-4 divide-y divide-white/[.06]">
        {FAQ.map((f, i) => (
          <div key={f.q}>
            <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-3 py-3.5 text-left font-semibold hover:text-[#F59E0B]" aria-expanded={open === i}>
              {f.q}<motion.span animate={{ rotate: open === i ? 180 : 0 }}><ChevronDown className="h-4 w-4 text-slate-400" /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {open === i && (
                <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 32 }}
                  className="overflow-hidden pb-4 text-sm leading-relaxed text-slate-400">{f.a}</motion.p>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </section>
  );
}

// 3. Floating help chat with quick questions and automated answers.
const answer = text => {
  const t = text.toLowerCase(), hit = FAQ.find(f => f.k.some(k => t.includes(k)));
  return hit ? hit.a : "I'm an automated helper and only know about this simulator. Try one of the quick questions below.";
};
export function HelpChat({ raised = false }) {
  const [open, setOpen] = useState(false), [msgs, setMsgs] = useState([{ from: "bot", text: "Hi! I'm the Z1-FUT helper. I answer common questions about the simulator automatically." }]);
  const [typing, setTyping] = useState(false), [input, setInput] = useState("");
  const end = useRef(null), panel = useRef(null), fab = useRef(null);
  const { dir } = useScrollState(24);
  const wide = useMedia("(min-width: 1024px)"); // the Coin Shop bar shows below lg
  // On phones the Coin Shop has its own bar above the bottom navigation: sit above both.
  const bottom = `calc(var(--bottom-nav) + 16px${raised && !wide ? " + 68px" : ""})`;
  const hidden = !open && dir === "down";

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [msgs, typing, open]);
  useEffect(() => {
    if (!open) return;
    const key = e => { if (e.key === "Escape") { setOpen(false); fab.current?.focus(); } };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  const ask = text => {
    if (!text.trim() || typing) return;
    setMsgs(m => [...m, { from: "me", text }]); setInput(""); setTyping(true);
    setTimeout(() => { setMsgs(m => [...m, { from: "bot", text: answer(text) }]); setTyping(false); }, 700 + Math.random() * 500);
  };

  return (
    <div className="fixed right-4 z-[65] transition-[bottom] duration-enter ease-out sm:right-6" style={{ bottom }}>
      <AnimatePresence>
        {open && (
          <motion.div ref={panel} role="dialog" aria-label="Help chat" variants={popover} initial="hidden" animate="show" exit="exit"
            style={{ transformOrigin: "bottom right" }}
            className="glass absolute bottom-[60px] right-0 flex h-[min(520px,calc(100dvh-var(--bottom-nav)-140px))] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-card shadow-e3">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <span className="relative grid h-9 w-9 place-items-center rounded-full bg-brand/15 text-brand">
                <Bot className="h-5 w-5" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-bg-1 bg-brand" />
              </span>
              <div className="leading-tight"><div className="text-[14px] font-semibold text-fg-1">Z1-FUT Help</div><div className="text-[12px] text-fg-3">Automated answers</div></div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close chat"
                className="pressable ml-auto grid h-9 w-9 place-items-center rounded-field text-fg-3 transition-colors duration-hover ease-out hover:bg-white/[.07] hover:text-fg-1"><X className="h-4 w-4" /></button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto overscroll-contain p-4" aria-live="polite">
              {msgs.map((m, i) => (
                <motion.div key={i} variants={fadeUp} initial="hidden" animate="show"
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed ${m.from === "me" ? "ml-auto rounded-br-md bg-brand text-bg-0" : "rounded-bl-md border border-line bg-bg-2/80 text-fg-1"}`}>{m.text}</motion.div>
              ))}
              {typing && (
                <div className="flex w-fit gap-1 rounded-2xl rounded-bl-md border border-line bg-bg-2/80 px-3.5 py-3" aria-label="Typing">
                  {[0, 1, 2].map(i => <span key={i} className="h-1.5 w-1.5 animate-float-sm rounded-full bg-fg-3" style={{ animationDuration: "800ms", animationDelay: `${i * 150}ms` }} />)}
                </div>
              )}
              <div ref={end} />
            </div>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2">
              {FAQ.slice(1, 6).map(f => (
                <button key={f.q} type="button" onClick={() => ask(f.q)}
                  className="pressable shrink-0 rounded-full border border-line px-3 py-1.5 text-[12px] text-fg-2 transition-colors duration-hover ease-out hover:border-brand/50 hover:text-fg-1">{f.q}</button>
              ))}
            </div>
            <form onSubmit={e => { e.preventDefault(); ask(input); }} className="flex items-center gap-2 border-t border-line p-3">
              <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask about the simulator…" aria-label="Message" data-autofocus
                className="h-10 min-w-0 flex-1 rounded-field border border-line bg-bg-2/80 px-3 text-[14px] text-fg-1 outline-none transition-[border-color,box-shadow] duration-hover ease-out placeholder:text-fg-3 focus:border-brand/60 focus:shadow-[0_0_0_3px_rgb(var(--brand)/.14)]" />
              <button type="submit" aria-label="Send" className="pressable grid h-10 w-10 place-items-center rounded-field bg-brand text-bg-0"><Send className="h-4 w-4" /></button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
      <button ref={fab} type="button" onClick={() => setOpen(o => !o)} aria-label={open ? "Close help chat" : "Open help chat"} aria-expanded={open}
        className={`relative grid h-12 w-12 place-items-center rounded-full bg-brand-fill text-bg-0 shadow-[inset_0_1px_0_rgb(255_255_255/.45),0_10px_28px_-8px_rgb(var(--brand)/.7)] transition-[transform,opacity] duration-enter ease-out ${hidden ? "fab-hide" : ""}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={open ? "x" : "c"} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: .16 }}>
            {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
          </motion.span>
        </AnimatePresence>
      </button>
    </div>
  );
}
