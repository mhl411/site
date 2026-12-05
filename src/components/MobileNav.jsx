import { memo } from "react";
import { motion } from "framer-motion";
import { NAV } from "./Header.jsx";
import { spring } from "../motion.js";
import { haptic } from "../ui/hooks.js";

// Bottom tab bar for phones and tablets (hidden from xl up).
// Glass over the content, 64 px tall plus the home-indicator safe area. Each tab is a
// full-height target (well over 44 px); the active tab gets a sliding glow line on top
// and a tinted icon. A short haptic tick confirms the switch on phones that support it.
function MobileNav({ view, setView, badge }) {
  return (
    <nav aria-label="Main" className="glass fixed inset-x-0 bottom-0 z-[60] border-x-0 border-b-0 pb-[var(--safe-bottom)] xl:hidden">
      <div className="mx-auto grid h-16 max-w-md grid-cols-4">
        {NAV.map(({ id, label, short, Icon }) => {
          const on = view === id, b = id === "club" ? badge : 0;
          return (
            <button key={id} type="button" aria-current={on ? "page" : undefined}
              onClick={() => { if (!on) { haptic(6); setView(id); } }}
              className={`pressable relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors duration-hover ease-out
                ${on ? "text-fg-1" : "text-fg-3"}`}>
              {on && (
                <motion.span layoutId="mnav-line" transition={spring.snappy} aria-hidden="true"
                  className="absolute inset-x-5 top-0 h-[2px] rounded-full bg-brand shadow-[0_0_12px_rgb(var(--brand)/.8)]" />
              )}
              <span className={`relative inline-flex transition-transform duration-hover ease-out [&>svg]:h-[22px] [&>svg]:w-[22px] ${on ? "-translate-y-px text-brand" : ""}`}>
                <Icon className="h-[22px] w-[22px]" />
                {b > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full border-2 border-bg-1 bg-brand px-1 text-center text-[10px] font-bold leading-[14px] text-bg-0">{b > 99 ? "99+" : b}</span>
                )}
              </span>
              <span className="relative">{short || label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default memo(MobileNav);
