import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { spring } from "../motion.js";

// Notification toast for the shell.
//
//   <Toast toast={toast} onClose={() => setToast(null)} duration={5000}>
//     {t => <ToastBody icon={...} title="Order completed" detail="+1,050,000" action={...} />}
//   </Toast>
//
// - glass panel above the phone bottom bar; bottom right from lg up
// - a thin bar shows the time left; hovering or focusing the toast pauses it
// - swipe it sideways (or press the ×) to dismiss; a new toast replaces the current one
// - role="status" + aria-live="polite", so screen readers announce it without interrupting
export default function Toast({ toast, onClose, duration = 5000, children }) {
  const [paused, setPaused] = useState(false);
  const left = useRef(duration), started = useRef(0), timer = useRef(0);

  // Restart the clock for every new toast; pause and resume keep the remaining time.
  useEffect(() => { left.current = duration; }, [toast, duration]);
  useEffect(() => {
    if (!toast) return;
    if (paused) return;
    started.current = performance.now();
    timer.current = setTimeout(onClose, left.current);
    return () => {
      clearTimeout(timer.current);
      left.current = Math.max(0, left.current - (performance.now() - started.current));
    };
  }, [toast, paused, onClose]);

  const id = toast ? toast.id ?? JSON.stringify(toast) : null;

  return (
    <div className="pointer-events-none fixed inset-x-0 z-[70] flex justify-center px-4 xl:justify-end xl:px-6"
      style={{ bottom: "calc(var(--bottom-nav) + var(--page-bar, 0px) + 16px)" }}>
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div key={id} role="status" aria-live="polite"
            initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98, transition: { duration: 0.16 } }} transition={spring.soft}
            drag="x" dragSnapToOrigin dragElastic={0.5}
            onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 600) onClose(); }}
            onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
            className="glass pointer-events-auto relative w-full max-w-[440px] cursor-grab touch-pan-y overflow-hidden rounded-card shadow-e3 active:cursor-grabbing">
            <div className="flex items-center gap-3 py-3 pl-3 pr-2">
              {children(toast)}
              <button type="button" onClick={onClose} aria-label="Dismiss"
                className="pressable grid h-9 w-9 shrink-0 place-items-center rounded-field text-fg-3 transition-colors duration-hover ease-out hover:bg-white/[.07] hover:text-fg-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            {/* time left: one compositor animation per toast, paused with the timer */}
            <span aria-hidden="true" key={`bar-${id}`}
              className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-brand/70 to-brand"
              style={{ animation: `toast-timer ${duration}ms linear forwards`, animationPlayState: paused ? "paused" : "running" }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Standard toast content: an icon tile, a title line, an optional detail and actions.
export function ToastBody({ icon, title, detail, detailClass = "text-gold", actions }) {
  return (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-field border border-line bg-bg-2/80 [&>svg]:h-6 [&>svg]:w-6">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14px] font-semibold text-fg-1">{title}</div>
        {detail && <div className={`num truncate text-small font-semibold ${detailClass}`}>{detail}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
    </>
  );
}
