import { memo, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutGrid } from "lucide-react";
import { NAV, accentRgb } from "./Header.jsx";
import { spring } from "../motion.js";
import { haptic } from "../ui/hooks.js";
import { t, useLang } from "../i18n.js";

// Phone tab bar (below 768 px): five one-thumb targets. Four main screens plus "More",
// which slides up a small sheet with the other screens. The active tab gets a sliding
// glow line (shared layoutId) and a tinted icon; badges count things waiting for you.
const MAIN = NAV.filter(n => n.main), REST = NAV.filter(n => !n.main);

function Badge({ n }) {
  if (!n) return null;
  return <span className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full border-2 border-bg-1 bg-gold px-1 text-center text-[10px] font-bold leading-[14px] text-[#3b2300]">{n > 99 ? "99+" : n}</span>;
}

function Tab({ on, label, Icon, badge, onClick, expanded, accent }) {
  return (
    <button type="button" aria-current={on ? "page" : undefined} aria-expanded={expanded} onClick={onClick} style={accent ? { "--acc": accentRgb(accent) } : undefined}
      className={`pressable relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors duration-hover ease-out ${on ? "text-fg-1" : "text-fg-3"}`}>
      {on && <motion.span layoutId="mnav-line" transition={spring.snappy} aria-hidden="true" className={`absolute inset-x-5 top-0 h-[2px] rounded-full ${accent ? "bg-[rgb(var(--acc))] shadow-[0_0_12px_rgb(var(--acc)/.8)]" : "bg-brand shadow-[0_0_12px_rgb(var(--brand)/.8)]"}`} />}
      <span className={`relative inline-flex transition-transform duration-hover ease-out [&>svg]:h-[22px] [&>svg]:w-[22px] ${on ? `-translate-y-px ${accent ? "text-[rgb(var(--acc))]" : "text-brand"}` : ""}`}>
        <Icon className="h-[22px] w-[22px]" /><Badge n={badge} />
      </span>
      <span className="relative">{label}</span>
    </button>
  );
}

function MobileNav({ view, setView, badges = {} }) {
  const [more, setMore] = useState(false);
  useLang();
  const inRest = REST.some(n => n.id === view), restBadge = REST.reduce((a, n) => a + (badges[n.id] || 0), 0);
  useEffect(() => { if (!more) return undefined; const k = e => e.key === "Escape" && setMore(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [more]);
  const go = id => { setMore(false); if (id !== view) { haptic(6); setView(id); } };
  return (
    <>
      <AnimatePresence>
        {more && (
          <>
            <motion.div key="veil" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-x-0 top-0 z-[66] bg-bg-0/60 md:hidden" style={{ bottom: "var(--bottom-nav)" }} onClick={() => setMore(false)} />
            <motion.div key="sheet" role="dialog" aria-label="More sections" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={spring.snappy}
              className="glass fixed inset-x-0 z-[67] rounded-t-[18px] border-x-0 border-b-0 p-3 md:hidden" style={{ bottom: "var(--bottom-nav)" }}>
              <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-white/20" aria-hidden="true" />
              <div className="grid grid-cols-3 gap-2">
                {REST.map(({ id, label, Icon, accent }) => (
                  <button key={id} type="button" onClick={() => go(id)} aria-current={view === id ? "page" : undefined} style={{ "--acc": accentRgb(accent) }}
                    className={`pressable relative flex flex-col items-center gap-1.5 rounded-card border p-3 text-[12px] font-semibold ${view === id ? "border-[rgb(var(--acc)/.6)] bg-[rgb(var(--acc)/.1)] text-fg-1" : "border-line bg-bg-2/50 text-fg-2"}`}>
                    <span className={`relative inline-flex [&>svg]:h-6 [&>svg]:w-6 ${view === id ? "text-[rgb(var(--acc))]" : ""}`}><Icon className="h-6 w-6" /><Badge n={badges[id]} /></span>{label}
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-[60] border-x-0 border-b-0 pb-[var(--safe-bottom)] md:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-5">
          {MAIN.map(({ id, label, short, Icon, accent }) => <Tab key={id} on={view === id && !more} label={short || label} Icon={Icon} accent={accent} badge={badges[id]} onClick={() => go(id)} />)}
          <Tab on={inRest || more} label={t("nav.more")} Icon={LayoutGrid} badge={restBadge} expanded={more} onClick={() => setMore(m => !m)} />
        </div>
      </nav>
    </>
  );
}

export default memo(MobileNav);
