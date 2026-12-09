import { memo } from "react";
import { motion } from "framer-motion";
import { NAV, accentRgb } from "./Header.jsx";
import { spring } from "../motion.js";
import { haptic } from "../ui/hooks.js";
import { useLang } from "../i18n.js";

// Phone tab bar (below 768 px): all seven screens in one row, no "More" sheet. The
// active tab gets a sliding glow line (shared layoutId) and a tinted icon; badges
// count things waiting for you. Icons/labels are a touch smaller than a 5-tab bar
// so seven targets still clear Apple's ~44px floor on a 375px-wide phone.
function Badge({ n }) {
  if (!n) return null;
  return <span className="absolute -right-2 -top-1 min-w-[16px] rounded-full border-2 border-bg-1 bg-gold px-1 text-center text-[9px] font-bold leading-[13px] text-[#3b2300]">{n > 99 ? "99+" : n}</span>;
}

function Tab({ on, label, Icon, badge, onClick, accent, disabled, highlight }) {
  return (
    <button type="button" aria-current={on ? "page" : undefined} onClick={disabled ? undefined : onClick} disabled={disabled}
      title={disabled ? `${label} — temporarily closed` : undefined} style={accent ? { "--acc": accentRgb(accent) } : undefined}
      className={`pressable relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[10px] px-0.5 text-[9px] font-semibold leading-none tracking-tight transition-colors duration-hover ease-out
        ${highlight && !on ? "ring-1 ring-inset ring-[rgb(var(--acc)/.35)]" : ""}
        ${disabled ? "cursor-not-allowed text-fg-3 opacity-40" : on ? "text-fg-1" : "text-fg-3"}`}>
      {on && <motion.span layoutId="mnav-line" transition={spring.snappy} aria-hidden="true" className={`absolute inset-x-3 top-0 h-[2px] rounded-full ${accent ? "bg-[rgb(var(--acc))] shadow-[0_0_12px_rgb(var(--acc)/.8)]" : "bg-brand shadow-[0_0_12px_rgb(var(--brand)/.8)]"}`} />}
      {/* a static dot marks this as the landing tab — no pulse, no gradient */}
      {highlight && <span aria-hidden="true" className="absolute right-[18%] top-0.5 h-1.5 w-1.5 rounded-full bg-[rgb(var(--acc))]" />}
      <span className={`relative inline-flex transition-transform duration-hover ease-out [&>svg]:h-4 [&>svg]:w-4 ${on ? `-translate-y-px ${accent ? "text-[rgb(var(--acc))]" : "text-brand"}` : ""}`}>
        <Icon className="h-4 w-4" /><Badge n={badge} />
      </span>
      <span className="relative w-full truncate text-center">{label}</span>
    </button>
  );
}

function MobileNav({ view, setView, badges = {} }) {
  useLang();
  const go = id => { if (id !== view) { haptic(6); setView(id); } };
  return (
    <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-[60] border-x-0 border-b-0 pb-[var(--safe-bottom)] md:hidden">
      <div className="mx-auto grid h-14 max-w-md gap-0.5 px-0.5" style={{ gridTemplateColumns: `repeat(${NAV.length}, minmax(0, 1fr))` }}>
        {NAV.map(({ id, label, short, Icon, accent, disabled, highlight }) => <Tab key={id} on={view === id} label={short || label} Icon={Icon} accent={accent} badge={badges[id]} disabled={disabled} highlight={highlight} onClick={() => go(id)} />)}
      </div>
    </nav>
  );
}

export default memo(MobileNav);
