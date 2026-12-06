import { useCallback, useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import { backdrop, modalPanel, sheet } from "../motion.js";
import { useFocusTrap, useScrollLock, useMedia } from "../ui/hooks.js";

// Turns "#rrggbb" / "#rgb" into "r g b" so the accent can be used with any alpha.
function channels(color) {
  if (!color || color[0] !== "#") return "var(--brand)";
  let h = color.slice(1);
  if (h.length === 3) h = h.split("").map(c => c + c).join("");
  const n = parseInt(h.slice(0, 6), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
const BackIcon = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
);

// Dialog used by every pop-up on the site.
//
//   <Modal open={open} onClose={close} label="Pack probabilities" accent="#19f5a6" width={560}>...</Modal>
//
// Desktop and tablet: a centred panel that rises 16 px on a soft spring over a dimmed,
// blurred backdrop. Phones (under 640 px): a bottom sheet that slides up, with a grab
// handle; drag it down past 120 px (or flick it) to close.
//
// Behaviour:
// - focus moves into the dialog on open (to [data-autofocus] if present), Tab and Shift+Tab
//   cycle inside it, and focus returns to the opening button on close
// - page scroll is locked while open, without a sideways jump from the scrollbar
// - Escape and a click on the backdrop close it (pass dismissible={false} to prevent that)
// - rendered into document.body, so no parent's overflow or transform can clip it
// - role="dialog", aria-modal, and aria-labelledby when a title is given (aria-label otherwise)
//
// Props: open, onClose, label, title (optional visible heading), accent (hex),
// width (px, desktop), dismissible (default true), className (panel), onBack (shows a
// back arrow next to Close, for a dialog with its own earlier step to return to).
export default function Modal({ open, onClose, children, accent = "#19f5a6", width = 560, label, title, dismissible = true, className = "", onBack }) {
  const phone = useMedia("(max-width: 639px)");
  const panel = useRef(null);
  const titleId = `dlg-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const drag = useDragControls();
  const rgb = channels(accent);

  useFocusTrap(panel, open);
  useScrollLock(open);

  const close = useCallback(() => { if (dismissible) onClose?.(); }, [dismissible, onClose]);

  // Escape closes the top-most dialog only: stop the event once handled.
  useEffect(() => {
    if (!open) return;
    const onKey = e => { if (e.key === "Escape") { e.stopPropagation(); close(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={`fixed inset-0 z-[90] flex ${phone ? "items-end" : "items-center justify-center p-4 sm:p-6"}`}>
          {/* backdrop: blur is static, only its opacity animates */}
          <motion.div variants={backdrop} initial="hidden" animate="show" exit="exit" onClick={close} aria-hidden="true"
            className="modal-backdrop absolute inset-0" />

          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={title ? undefined : label}
            aria-labelledby={title ? titleId : undefined}
            tabIndex={-1}
            variants={phone ? sheet : modalPanel}
            initial="hidden"
            animate="show"
            exit="exit"
            {...(phone ? {
              drag: "y", dragControls: drag, dragListener: false, dragConstraints: { top: 0, bottom: 0 }, dragElastic: { top: 0, bottom: 0.6 },
              onDragEnd: (_, info) => { if (info.offset.y > 120 || info.velocity.y > 600) close(); },
            } : {})}
            style={{ "--accent": rgb, ...(phone ? {} : { maxWidth: width }) }}
            className={[
              "relative w-full overflow-hidden border border-line-strong bg-bg-1 shadow-e3 outline-none",
              phone ? "max-h-[92dvh] rounded-t-panel border-b-0 pb-safe" : "max-h-[min(90dvh,900px)] rounded-panel",
              className,
            ].join(" ")}
          >
            {/* accent: a hairline on the top edge and a soft wash of light under it */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-px bg-[linear-gradient(90deg,transparent,rgb(var(--accent)/.9),transparent)]" />
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(60%_100%_at_50%_0%,rgb(var(--accent)/.16),transparent)]" />

            {/* grab handle: the only place a drag can start, so inner scrolling still works */}
            {phone && (
              <div onPointerDown={e => drag.start(e)} className="relative z-[3] flex h-7 cursor-grab touch-none items-center justify-center active:cursor-grabbing">
                <span className="h-1 w-10 rounded-full bg-white/25" />
              </div>
            )}

            {onBack && (
              <button type="button" onClick={onBack} aria-label="Back"
                className="pressable absolute left-3 top-3 z-[4] grid h-10 w-10 place-items-center rounded-field text-fg-3 transition-colors duration-hover ease-out hover:bg-white/[.07] hover:text-fg-1">
                <BackIcon />
              </button>
            )}
            {dismissible && (
              <button type="button" onClick={close} aria-label="Close"
                className="pressable absolute right-3 top-3 z-[4] grid h-10 w-10 place-items-center rounded-field text-fg-3 transition-colors duration-hover ease-out hover:bg-white/[.07] hover:text-fg-1">
                <CloseIcon />
              </button>
            )}

            <div className={`relative overflow-y-auto overscroll-contain ${phone ? "max-h-[calc(92dvh-1.75rem)]" : "max-h-[min(90dvh,900px)]"}`}>
              {title && <h2 id={titleId} className="px-6 pt-6 pr-14 font-display text-display-m uppercase text-fg-1">{title}</h2>}
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
