import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

// Centered modal with a spring panel. Closes on backdrop click or Escape.
export default function Modal({ open, onClose, children, accent = "#22d3ee", width = 560, label }) {
  useEffect(() => {
    if (!open) return;
    const k = e => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[90] flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label={label}>
          <div className="absolute inset-0 bg-black/75" onClick={onClose} />
          <motion.div className="relative max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-white/10 bg-ink-900 shadow-[0_40px_120px_-20px_rgba(0,0,0,.9)]" style={{ maxWidth: width }}
            initial={{ y: 40, scale: .94, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 20, scale: .97, opacity: 0 }} transition={{ type: "spring", stiffness: 320, damping: 28 }}>
            <div className="absolute inset-x-0 top-0 h-[2px]" style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }} />
            <div className="pointer-events-none absolute left-1/2 top-0 h-40 w-full -translate-x-1/2" style={{ background: `radial-gradient(50% 80% at 50% 0%, ${accent}26, transparent)` }} />
            <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-lg text-xl text-slate-400 hover:bg-white/10 hover:text-white">×</button>
            <div className="relative">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
