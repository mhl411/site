import { motion } from "framer-motion";
import { Crown, ChevronLeft } from "lucide-react";

// A floating "tab" pinned to the right edge of the viewport, mostly off-screen so it reads as
// something sticking out of the side of the page — tap it to open VIP. Replaces the old top-nav
// "VIP" entry (2026-12-10, user's request: move it off the nav bar entirely into its own edge
// button). Pulses continuously (box-shadow + scale) so it stays noticeable without blocking
// anything; slides fully into view on hover/tap for feedback, then springs back.
export default function VipEdgeTab({ onOpen }) {
  return (
    <motion.button
      type="button"
      onClick={onOpen}
      initial={{ x: 34 }}
      whileHover={{ x: 0 }}
      whileTap={{ x: 0, scale: 0.97 }}
      animate={{
        x: [34, 22, 34],
        boxShadow: [
          "0 0 0px 0px rgb(var(--gold)/0)",
          "0 0 28px 6px rgb(var(--gold)/.55)",
          "0 0 0px 0px rgb(var(--gold)/0)",
        ],
      }}
      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
      className="fixed right-0 top-1/2 z-40 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-2xl border border-r-0 border-gold/50 bg-gradient-to-l from-[#1a1308] to-[#0d0c10] py-5 pl-4 pr-3 text-gold shadow-[0_8px_30px_-8px_rgb(0_0_0/.7)] sm:py-6 sm:pl-5 sm:pr-4"
      aria-label="Open FC-ZONE VIP"
    >
      <ChevronLeft className="h-4 w-4 opacity-70" />
      <Crown className="h-7 w-7 sm:h-8 sm:w-8" strokeWidth={1.8} />
      <span className="font-display text-[13px] font-black uppercase leading-none tracking-wider sm:text-[15px]" style={{ writingMode: "vertical-rl" }}>
        VIP
      </span>
    </motion.button>
  );
}
