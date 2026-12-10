import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Clock3, Copy, Check, Loader2, PackageCheck, TimerOff, XCircle, X, Crown } from "lucide-react";
import { ease } from "../motion.js";
import { fmt } from "../data.js";

// Pure visual status screen for a Coin Shop request — demo only. No money, no addresses,
// no networks, no wallet/localStorage/admin wiring: everything it shows comes from `request`.
//
//   <RequestProgressView request={{ id: "#REQ-48213", coins: 1000000, status: "IN_PROGRESS" }} onClose={() => {}} />
//
// Props:
//   request — { id, coins, status, startedAt? }. `status` is one of STATUSES' keys below;
//             `startedAt` (ms epoch) drives the 20:00 countdown — omit it to start fresh.
//   onClose — called when the sheet's own Close button is pressed.
const DURATION = 20 * 60; // 20:00, display only — nothing times out for real here

const STATUSES = {
  QUEUED:     { label: "Queued", tone: "#94A3B8", Icon: Clock3, hint: "Your request is in line. Hang tight — it'll start shortly." },
  IN_PROGRESS:{ label: "In progress", tone: "#F59E0B", Icon: Loader2, spin: true, hint: "Being worked on right now. This usually only takes a moment." },
  DONE:       { label: "Done", tone: "#10B981", Icon: PackageCheck, hint: "All set — your request is complete." },
  EXPIRED:    { label: "Expired", tone: "#94A3B8", Icon: TimerOff, hint: "This request's window ran out. You can start a new one any time." },
  CANCELLED:  { label: "Cancelled", tone: "#F87171", Icon: XCircle, hint: "This request was cancelled. Nothing was taken from your balance." },
};
const ORDER = ["QUEUED", "IN_PROGRESS", "DONE", "EXPIRED", "CANCELLED"];

const mmss = s => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, "0")}:${String(Math.max(0, s) % 60).padStart(2, "0")}`;

export default function RequestProgressView({ request, onClose }) {
  const [status, setStatus] = useState(request?.status || "QUEUED");
  const [started] = useState(() => request?.startedAt || Date.now());
  const [now, setNow] = useState(Date.now());
  const live = status === "QUEUED" || status === "IN_PROGRESS";

  useEffect(() => {
    if (!live) return undefined;
    const i = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(i);
  }, [live]);

  const left = Math.max(0, DURATION - Math.floor((now - started) / 1000));
  const s = STATUSES[status] || STATUSES.QUEUED;
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard?.writeText(request?.id || ""); setCopied(true); setTimeout(() => setCopied(false), 1200); };

  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[20px] border border-white/[.08] bg-[#151A23] p-5 text-[#E7EAF0] shadow-[0_20px_60px_-15px_rgba(0,0,0,.6)]" style={{ background: "#0B0E14" }}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[.14em] text-[#8891A1]">
          Coin Shop request
          {request?.priority && (
            <span className="flex items-center gap-1 rounded-[6px] bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-bold tracking-[.08em] text-[#F59E0B]">
              <Crown className="h-3 w-3" />VIP PRIORITY
            </span>
          )}
        </span>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close"
            className="grid h-9 w-9 place-items-center rounded-[10px] text-[#8891A1] transition-colors hover:bg-white/[.06] hover:text-[#E7EAF0]">
            <X className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      {/* request card */}
      <div className="mt-3 rounded-[16px] border border-white/[.08] p-4" style={{ background: "#151A23" }}>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="whitespace-nowrap text-[17px] font-black leading-none tracking-wide text-[#E7EAF0]">{request?.id || "#REQ-00000"}</div>
            <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#F59E0B]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#F59E0B]" />{fmt(request?.coins || 0)} coins
            </div>
          </div>
          {live && (
            <div className="shrink-0 rounded-[10px] border border-white/[.08] bg-white/[.03] px-3 py-1.5 text-right">
              <div className="text-[9px] font-semibold uppercase tracking-[.1em] text-[#8891A1]">Time left</div>
              <div className="num text-[18px] font-black leading-tight text-[#E7EAF0]">{mmss(left)}</div>
            </div>
          )}
        </div>
        <button type="button" onClick={copy}
          className="mt-3 flex w-full items-center justify-between gap-2 rounded-[10px] border border-white/[.08] bg-white/[.03] px-3 text-left text-[13px] font-semibold text-[#8891A1] transition-colors hover:bg-white/[.06]"
          style={{ height: 40 }}>
          <span className="truncate">Request code: {request?.id || "#REQ-00000"}</span>
          {copied ? <Check className="h-4 w-4 shrink-0 text-[#10B981]" /> : <Copy className="h-4 w-4 shrink-0" />}
        </button>
      </div>

      {/* status */}
      <AnimatePresence mode="wait">
        <motion.div key={status} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2, ease: ease.out }}
          className="mt-3 flex items-start gap-3 rounded-[16px] border p-4" style={{ borderColor: `${s.tone}40`, background: `${s.tone}14` }}>
          <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[10px]" style={{ background: `${s.tone}26`, color: s.tone }}>
            <s.Icon className={`h-[18px] w-[18px] ${s.spin ? "animate-spin" : ""}`} />
          </span>
          <div className="min-w-0">
            <div className="text-[14px] font-bold leading-none" style={{ color: s.tone }}>{s.label}</div>
            <p className="mt-1.5 text-[13px] leading-snug text-[#AEB5C2]">{s.hint}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* dev-only state switcher: lets anyone preview every screen without wiring real data.
          A horizontally scrolling row (not a wrapping grid) keeps every label on one line
          even on the narrowest phones, with no visible scrollbar (same pattern used for
          horizontal chip rows elsewhere on the site). */}
      <div className="mt-4 rounded-[14px] border border-dashed border-white/[.12] p-3">
        <div className="mb-2 text-[10px] font-semibold uppercase tracking-[.1em] text-[#8891A1]">Preview states</div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto overflow-y-hidden">
          {ORDER.map(k => (
            <button key={k} type="button" onClick={() => setStatus(k)}
              className="shrink-0 whitespace-nowrap rounded-[8px] border px-2.5 py-1.5 text-center text-[11px] font-bold leading-none transition-colors"
              style={status === k
                ? { borderColor: STATUSES[k].tone, background: `${STATUSES[k].tone}22`, color: STATUSES[k].tone }
                : { borderColor: "rgba(255,255,255,.08)", color: "#8891A1" }}>
              {STATUSES[k].label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
