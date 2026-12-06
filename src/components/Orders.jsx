import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, Loader2, ClipboardList, Copy, BellRing, X, Gamepad2, Monitor, NotebookPen, Wallet, Mail, KeyRound, ClipboardPaste } from "lucide-react";
import Modal from "./Modal.jsx";
import { PointsIcon } from "./Icons.jsx";
import { GoldCoinIcon } from "./CurrencyIcons.jsx";
import { Button, Card, Badge, IconButton } from "../ui/index.js";
import { ease, spring } from "../motion.js";
import { fmt } from "../data.js";
import { t } from "../i18n.js";
import { STAGES, stageIndex, stageTime, progress, isCancelled } from "../orders.js";

// Re-renders every `ms` while `active`, for live order status.
export function useNow(active, ms = 200) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const i = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(i);
  }, [active, ms]);
  return now;
}
const time = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

// Vertical status stepper for one order. The filled line grows with scaleY (transform only);
// the active step breathes with a CSS loop.
export function Tracker({ order, now }) {
  const cur = stageIndex(order, now);
  return (
    <ol className="relative space-y-4" aria-label="Order status">
      <span aria-hidden="true" className="absolute bottom-3 left-[15px] top-3 w-[2px] bg-white/[.07]" />
      <span aria-hidden="true" className="absolute left-[15px] top-3 w-[2px] origin-top bg-emerald transition-transform duration-page ease-out"
        style={{ height: "calc(100% - 24px)", transform: `scaleY(${cur / (STAGES.length - 1)})` }} />
      {STAGES.map((st, i) => {
        const done = i < cur || (i === cur && i === STAGES.length - 1), active = i === cur && !done;
        return (
          <li key={st.id} className="relative flex items-start gap-3" aria-current={active ? "step" : undefined}>
            <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 transition-colors duration-hover
              ${done ? "border-emerald bg-emerald text-[#022c22]" : active ? "step-pulse border-gold bg-bg-0 text-gold" : "border-line-strong bg-bg-0 text-fg-3"}`}>
              {done ? <Check className="h-4 w-4" strokeWidth={3} /> : active ? <Loader2 className="h-4 w-4 animate-spin" /> : <span className="text-[12px] font-bold">{i + 1}</span>}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className={`font-semibold ${i > cur ? "text-fg-3" : "text-fg-1"}`}>{st.label}</span>
                {i <= cur && <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="num text-[11px] text-fg-3">{time(stageTime(order, i))}</motion.span>}
              </div>
              <div className="text-[12px] text-fg-3">{st.note}</div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Review step, then live tracking of the same order.
export function OrderModal({ draft, order, onConfirm, onClose, points }) {
  const now = useNow(!!order);
  const open = !!(draft || order);
  const o = order || draft;
  const cur = order ? stageIndex(order, now) : -1, finished = order && cur === STAGES.length - 1;
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState(""), [dest, setDest] = useState("balance"), [gameId, setGameId] = useState("");
  const [gameEmail, setGameEmail] = useState(""), [sentCode, setSentCode] = useState(null), [codeInput, setCodeInput] = useState(""), [verified, setVerified] = useState(false), [codeErr, setCodeErr] = useState(false);
  useEffect(() => { if (draft) { setNote(""); setDest("balance"); setGameEmail(""); setSentCode(null); setCodeInput(""); setVerified(false); setCodeErr(false); } }, [draft?.id]);
  const gameOk = /^[A-Za-z0-9_.-]{4,32}$/.test(gameId.trim()), emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gameEmail.trim());
  const sendCode = () => { const code = String(Math.floor(100000 + Math.random() * 900000)); setSentCode(code); setCodeInput(""); setCodeErr(false); setVerified(false); };
  const checkCode = v => { setCodeInput(v); if (v.length === 6) { if (v === sentCode) { setVerified(true); setCodeErr(false); } else setCodeErr(true); } else { setVerified(false); setCodeErr(false); } };
  const blocked = dest === "game" && (!gameOk || !verified);
  const PlatIcon = o && /pc/i.test(o.platform || "") ? Monitor : Gamepad2;
  const rows = o ? [
    ["Platform", o.platform], ["Delivery", o.modeLabel], ["Coins", fmt(o.coins)],
    ...(order ? [["Credit to", order.dest === "game" ? `Game account · ${order.gameId}` : "Site balance"]] : []),
    ["Bonus", o.bonus ? `+${fmt(o.bonus)} (+${o.bonusPct}%)` : "—"],
    ...(o.wheelBonus ? [["Wheel bonus", `+${fmt(o.wheelBonus)}`]] : []),
    ...(o.milestoneBonus ? [["500K milestone", `+${fmt(o.milestoneBonus)}`]] : []),
    ...(o.eventBonus ? [["Event bonus", `+${fmt(o.eventBonus)} (+20%)`]] : []),
    ...(o.vipDiscount ? [[o.discountLabel || "VIP discount", `−${fmt(o.vipDiscount)} pts`]] : []),
    ...(o.bonusOff ? [[`Bonus coins (${fmt(o.bonusUsed)})`, `−${fmt(o.bonusOff)} pts`]] : []),
    ...(o.cashbackPct ? [[`Cashback ${o.cashbackPct}%`, `+${fmt(Math.round(o.coins * o.cashbackPct / 100))} bonus`]] : []),
    ...(o.promo ? [["Promo " + o.promo, `−${fmt(o.discount)} pts`]] : []),
  ] : [];
  const copy = () => { navigator.clipboard?.writeText(o.id); setCopied(true); setTimeout(() => setCopied(false), 1200); };

  return (
    <Modal open={open} onClose={onClose} accent={finished ? "#34D399" : "#FBBF24"} width={520} label={order ? t("om.tracking") : t("om.review")}>
      {o && (
        <div className="p-6 sm:p-7">
          <div className="flex items-center gap-2 text-label uppercase text-fg-3"><ClipboardList className="h-4 w-4" />{order ? t("om.tracking") : t("om.review")}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 pr-8">
            <h2 className="num font-display text-[2.25rem] font-black leading-none tracking-wide text-fg-1">{o.id}</h2>
            <IconButton label={copied ? "Copied" : "Copy order ID"} size="sm" onClick={copy}>
              {copied ? <Check className="text-emerald" /> : <Copy />}
            </IconButton>
            {order && (isCancelled(order)
              ? <Badge tone="danger" variant="soft" className="ml-auto">{t("om.cancelled")}</Badge>
              : <Badge tone={finished ? "emerald" : "gold"} variant={finished ? "solid" : "soft"} className="ml-auto" dot={!finished} pulse={!finished}>{STAGES[cur].label}</Badge>)}
          </div>

          {/* order recap */}
          <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-card border border-gold/25 bg-[linear-gradient(100deg,rgb(var(--gold)/.10),transparent_60%)] px-3.5 py-3">
            <span className="grid h-10 w-10 place-items-center rounded-field bg-bg-0/70 ring-1 ring-inset ring-line"><PlatIcon className="h-5 w-5 text-fg-1" /></span>
            <div className="min-w-0">
              <div className="truncate text-[12px] text-fg-3">{o.platform} · {o.modeLabel}</div>
              <div className="num flex items-center gap-1.5 font-display text-[1.4rem] font-black leading-none text-gold"><GoldCoinIcon className="h-5 w-5" />{fmt(o.total)}<span className="font-sans text-[11px] font-semibold text-fg-3">{t("om.inclBonus")}</span></div>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {!order ? (
              <motion.div key="review" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25, ease: ease.out }}>
                <dl className="mt-5 space-y-2 rounded-card border border-line bg-bg-0/50 p-4 text-small">
                  {rows.map(([a, b]) => (
                    <div key={a} className="flex justify-between gap-3">
                      <dt className="text-fg-3">{a}</dt>
                      <dd className={`num text-right font-semibold ${a.startsWith("Promo") ? "text-emerald" : "text-fg-1"}`}>{b}</dd>
                    </div>
                  ))}
                  <div className="!my-3 h-px bg-line" />
                  <div className="flex items-center justify-between gap-3"><dt className="text-fg-3">You get</dt><dd className="num flex items-center gap-1.5 font-display text-[1.5rem] font-black text-gold"><GoldCoinIcon className="h-6 w-6" />{fmt(o.total)}</dd></div>
                  <div className="flex items-center justify-between gap-3"><dt className="text-fg-3">{t("cs.youPay")}</dt><dd className="num flex items-center gap-1.5 font-display text-[1.5rem] font-black text-fg-1"><PointsIcon className="h-5 w-5" />{fmt(o.price)}</dd></div>
                  <div className="flex flex-wrap justify-between gap-x-3 text-[12px] text-fg-3"><span>Estimated delivery {o.eta}</span><span className="num">Balance after {fmt(points - o.price)} pts</span></div>
                </dl>
                <fieldset className="mt-4">
                  <legend className="mb-2 text-[12px] font-semibold text-fg-2">Where should the coins go?</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {[["balance", "Site balance", Wallet], ["game", "Game account balance", Gamepad2]].map(([k, label, I]) => (
                      <button key={k} type="button" role="checkbox" aria-checked={dest === k} onClick={() => setDest(k)}
                        className={`flex items-center gap-2 rounded-[10px] border px-3 py-2 text-left text-[13px] font-semibold transition ${dest === k ? "border-gold/60 bg-gold/10 text-gold" : "border-line text-fg-2 hover:bg-white/5"}`}>
                        <span className={`grid h-5 w-5 shrink-0 place-items-center rounded-[6px] border ${dest === k ? "border-gold bg-gold text-bg-0" : "border-line"}`}>{dest === k && <Check className="h-3.5 w-3.5" strokeWidth={3} />}</span><I className="h-4 w-4 shrink-0" /><span className="min-w-0 flex-1">{label}</span>
                      </button>
                    ))}
                  </div>
                  {dest === "game" && (
                    <div className="mt-2 space-y-2">
                      <input value={gameId} onChange={e => setGameId(e.target.value)} maxLength={32} placeholder="Public game ID" aria-label="Public game ID"
                        className="h-10 w-full rounded-field border border-line bg-bg-0/60 px-3 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-fg-3"><Mail className="h-3.5 w-3.5" />Email</span>
                          <div className="flex gap-1.5">
                            <input value={gameEmail} onChange={e => { setGameEmail(e.target.value); setSentCode(null); setVerified(false); }} maxLength={64} placeholder="you@example.com" aria-label="Email"
                              className="h-10 min-w-0 flex-1 rounded-field border border-line bg-bg-0/60 px-3 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
                            <button type="button" disabled={!emailOk} onClick={sendCode} className="shrink-0 rounded-field border border-gold/40 bg-gold/10 px-3 text-[12px] font-semibold text-gold disabled:opacity-30">{sentCode ? "Resend" : "Send code"}</button>
                          </div>
                        </div>
                        <div>
                          <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-fg-3"><KeyRound className="h-3.5 w-3.5" />Confirmation code</span>
                          <input value={codeInput} onChange={e => checkCode(e.target.value.replace(/\D/g, "").slice(0, 6))} maxLength={6} inputMode="numeric" disabled={!sentCode} placeholder="6-digit code" aria-label="Confirmation code"
                            className={`h-10 w-full rounded-field border bg-bg-0/60 px-3 text-small text-fg-1 placeholder:text-fg-3 outline-none focus:ring-2 disabled:opacity-40 ${verified ? "border-emerald/60 focus:ring-emerald/30" : codeErr ? "border-rose-400/70 focus:ring-rose-400/20" : "border-line focus:border-gold/50 focus:ring-gold/30"}`} />
                        </div>
                      </div>
                      {sentCode && !verified && (
                        <div className="flex items-center justify-between gap-2 rounded-field border border-gold/30 bg-gold/5 px-3 py-2 text-[11px] text-fg-2">
                          <span>Demo code for {gameEmail}: <b className="num text-fg-1">{sentCode}</b> · simulated, nothing was sent</span>
                          <button type="button" onClick={() => checkCode(sentCode)} className="flex shrink-0 items-center gap-1 rounded-md bg-gold px-2 py-1 text-[11px] font-bold text-bg-0"><ClipboardPaste className="h-3 w-3" />Paste</button>
                        </div>
                      )}
                      {verified && <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald"><Check className="h-3.5 w-3.5" />Email confirmed</div>}
                      {codeErr && <div className="text-[11px] font-semibold text-rose-400">Wrong code, try again.</div>}
                      <span className="block text-[11px] text-fg-3">Public ID only (4–32 characters). Never enter a password. Delivery to the game starts working once the game's server is connected; until then the order is only recorded.</span>
                    </div>
                  )}
                </fieldset>
                <label className="mt-4 block">
                  <span className="mb-1.5 flex items-center justify-between text-[12px] font-semibold text-fg-2"><span className="flex items-center gap-1.5"><NotebookPen className="h-4 w-4 text-gold" />{t("om.note")} <span className="font-normal text-fg-3">(optional)</span></span><span className="num font-normal text-fg-3">{note.length}/200</span></span>
                  <textarea value={note} onChange={e => setNote(e.target.value.slice(0, 200))} rows={3} placeholder={t("om.notePh")}
                    className="w-full resize-none rounded-field border border-line bg-bg-0/60 px-3 py-2 text-small text-fg-1 placeholder:text-fg-3 focus:border-gold/50 focus:outline-none focus:ring-2 focus:ring-gold/30" />
                  <span className="mt-1 block text-[11px] text-fg-3">{t("om.noteHint")}</span>
                </label>
                <div className="mt-4 flex items-start gap-2 rounded-card bg-emerald/[.07] p-3 text-[12px] leading-relaxed text-fg-2 ring-1 ring-inset ring-emerald/20">
                  <BellRing className="mt-px h-4 w-4 shrink-0 text-emerald" />Status updates appear right here and as notifications on the page. No contact details needed.
                </div>
                <div className="mt-5 flex gap-3">
                  <Button variant="outline" size="lg" onClick={onClose} className="flex-1 !font-sans !text-[0.9375rem] !font-semibold !tracking-normal">{t("om.cancel")}</Button>
                  <Button variant="emerald" size="lg" magnetic sheen data-autofocus disabled={blocked} onClick={() => onConfirm(note.trim(), { dest, gameId: gameId.trim(), gameEmail: gameEmail.trim() })} className="flex-[2] uppercase tracking-[.12em]">{t("om.confirm")}</Button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="track" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: ease.out }} className="mt-5">
                <div className="mb-5 h-2 overflow-hidden rounded-full bg-white/[.07]" role="progressbar" aria-label="Delivery progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress(order, now) * 100)}>
                  <div className="h-full origin-left rounded-full bg-[linear-gradient(90deg,rgb(var(--gold)),rgb(var(--emerald)))] transition-transform duration-200 ease-linear"
                    style={{ transform: `scaleX(${progress(order, now)})` }} />
                </div>
                <Tracker order={order} now={now} />
                {order.note && <div className="mt-4 flex gap-2 rounded-card border border-line bg-bg-0/50 p-3 text-[12px] text-fg-2"><NotebookPen className="mt-px h-4 w-4 shrink-0 text-gold" /><span className="min-w-0 break-words"><b className="text-fg-1">Your note:</b> {order.note}</span></div>}
                <AnimatePresence>
                  {finished && (
                    <motion.div role="status" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={spring.pop}
                      className="relative mt-5 flex items-center gap-3 overflow-hidden rounded-card bg-emerald/10 p-4 ring-1 ring-inset ring-emerald/40">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald shadow-glow-emerald"><Check className="h-5 w-5 text-[#022c22]" strokeWidth={3} /></span>
                      <div>
                        <div className="num font-display text-[1.5rem] font-black leading-none text-gold">+{fmt(order.total)}</div>
                        <div className="mt-1 text-[12px] text-fg-2">coins added to your wallet</div>
                      </div>
                      {Array.from({ length: 10 }, (_, i) => (
                        <motion.span key={i} aria-hidden="true" className="absolute left-8 top-1/2 h-2 w-2 rounded-full bg-gold" initial={{ x: 0, y: 0, opacity: 1 }}
                          animate={{ x: 60 + i * 28, y: (i % 2 ? -1 : 1) * (10 + i * 3), opacity: 0 }} transition={{ duration: 0.9, ease: ease.out }} />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
                <Button variant="outline" size="lg" block onClick={onClose} className="mt-5 !font-sans !text-[0.9375rem] !font-semibold !tracking-normal">
                  {finished ? t("om.close") : t("om.hide")}
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </Modal>
  );
}

// Compact list of recent orders with live status.
export function OrdersPanel({ orders, onOpen, onClear }) {
  const active = orders.some(o => !o.status && stageIndex(o) < STAGES.length - 1);
  const now = useNow(active, 300);
  return (
    <Card as="section" tone={1} pad="md" aria-labelledby="orders-title">
      <div className="flex items-center gap-2">
        <ClipboardList className="h-5 w-5 text-gold" />
        <h2 id="orders-title" className="font-display text-display-m uppercase text-fg-1">{t("om.myOrders")}</h2>
        {orders.length > 0 && (
          <Button variant="ghost" size="sm" className="ml-auto" icon={<X />} onClick={onClear}>Clear finished</Button>
        )}
      </div>
      {orders.length ? (
        <ul className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {orders.slice(0, 3).map(o => {
              const i = stageIndex(o, now), fin = i === STAGES.length - 1, cx = isCancelled(o);
              return (
                <motion.li key={o.id} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 24 }} transition={{ duration: 0.3, ease: ease.out }}>
                  <button type="button" onClick={() => onOpen(o.id)} aria-label={`Order ${o.id}, ${STAGES[i].label}`}
                    className="pressable grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-card border border-line bg-bg-2/40 px-3 py-2.5 text-left transition-colors duration-hover hover:border-line-strong hover:bg-bg-2/70">
                    <span className={`grid h-9 w-9 place-items-center rounded-field ${cx ? "bg-danger/15 text-danger" : fin ? "bg-emerald/15 text-emerald" : "bg-gold/15 text-gold"}`}>
                      {cx ? <X className="h-4 w-4" strokeWidth={3} /> : fin ? <Check className="h-4 w-4" strokeWidth={3} /> : <Loader2 className="h-4 w-4 animate-spin" />}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-baseline gap-2"><b className="num font-display text-[1.125rem] tracking-wide text-fg-1">{o.id}</b><span className="truncate text-[12px] text-fg-3">{o.platform}</span></span>
                      <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/[.07]">
                        <span className="block h-full origin-left rounded-full bg-[linear-gradient(90deg,rgb(var(--gold)),rgb(var(--emerald)))] transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${progress(o, now)})` }} />
                      </span>
                    </span>
                    <span className="text-right">
                      <span className="num block font-semibold text-gold">+{fmt(o.total)}</span>
                      <span className={`block text-[11px] font-semibold uppercase tracking-wider ${cx ? "text-danger" : fin ? "text-emerald" : "text-fg-3"}`}>{cx ? "Cancelled" : STAGES[i].label}</span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      ) : (
        <p className="mt-4 rounded-card border border-dashed border-line-strong px-4 py-8 text-center text-small text-fg-3">No orders yet. Create one above and track it here. The last 3 orders are shown.</p>
      )}
    </Card>
  );
}
