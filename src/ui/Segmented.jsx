import { useId, useRef } from "react";
import { motion } from "framer-motion";
import { spring } from "../motion.js";

// Segmented control: a row of options with one sliding indicator.
//
//   <Segmented value={tab} onChange={setTab} options={[{ value: "promo", label: "Promo", badge: 3 }, ...]} />
//
// - options: { value, label, icon?, badge?, disabled? }[]
// - size: sm (36 px) | md (44 px) | lg (52 px, display font)
// - tone: brand | gold | neutral (colour of the indicator's glow line)
// - block: stretch to the container's width, options share it equally
// Keyboard: arrow keys move and select, Home / End jump to the ends (WAI-ARIA radio group).
// The indicator is a shared-layout element, so it slides with a transform, never a resize.
const SIZE = {
  sm: "h-9 px-3 text-small font-semibold",
  md: "h-11 px-4 text-[0.9375rem] font-semibold",
  lg: "h-13 px-5 font-display text-[1.25rem] font-bold uppercase tracking-[.03em]",
};
const LINE = {
  brand: "from-transparent via-brand to-transparent",
  gold: "from-transparent via-gold to-transparent",
  neutral: "from-transparent via-white/40 to-transparent",
};
// "#rrggbb" -> "r g b", for an option's own `accent` (overrides `tone` for that option only).
function accentRgb(hex) {
  let h = (hex || "").replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join("");
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export default function Segmented({ options, value, onChange, size = "md", tone = "brand", block = false, label, className = "" }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const refs = useRef([]);
  const enabled = options.filter(o => !o.disabled);

  const move = (e, i) => {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next = null;
    if (e.key in keys) {
      const at = enabled.findIndex(o => o.value === options[i].value);
      next = enabled[(at + keys[e.key] + enabled.length) % enabled.length];
    } else if (e.key === "Home") next = enabled[0];
    else if (e.key === "End") next = enabled[enabled.length - 1];
    if (!next) return;
    e.preventDefault();
    onChange(next.value);
    refs.current[options.indexOf(next)]?.focus();
  };

  return (
    <div role="radiogroup" aria-label={label}
      className={`relative inline-flex gap-1 rounded-[12px] border border-line bg-bg-1/70 p-1 shadow-hairline ${block ? "flex w-full" : "w-fit max-w-full overflow-x-auto no-scrollbar"} ${className}`}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button key={o.value} ref={el => (refs.current[i] = el)} type="button" role="radio" aria-checked={on}
            tabIndex={on ? 0 : -1} disabled={o.disabled} style={o.accent ? { "--acc": accentRgb(o.accent) } : undefined}
            onClick={() => !on && onChange(o.value)} onKeyDown={e => move(e, i)}
            className={`pressable group relative inline-flex min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-field transition-colors duration-hover ease-out
              ${SIZE[size]} ${block ? "flex-1" : "shrink-0"}
              ${on ? "text-fg-1" : "text-fg-3 hover:text-fg-2"} ${o.disabled ? "cursor-not-allowed opacity-40" : ""}`}>
            {on && (
              <motion.span layoutId={`seg-${id}`} transition={spring.snappy} aria-hidden="true"
                className="absolute inset-0 overflow-hidden rounded-field border border-line-strong bg-[linear-gradient(180deg,rgb(var(--bg-3)),rgb(var(--bg-2)))] shadow-[inset_0_1px_0_rgb(255_255_255/.08),0_4px_12px_-4px_rgb(0_0_0/.6)]">
                {o.accent && <span aria-hidden="true" className="absolute inset-0 opacity-80" style={{ background: "radial-gradient(70% 140% at 50% 115%, rgb(var(--acc)/.28), transparent)" }} />}
                <span className={o.accent ? "absolute inset-x-3 -bottom-px h-px" : `absolute inset-x-3 -bottom-px h-px bg-gradient-to-r ${LINE[tone]}`}
                  style={o.accent ? { background: "linear-gradient(90deg,transparent,rgb(var(--acc)),transparent)" } : undefined} />
              </motion.span>
            )}
            {o.icon && <span className={`relative inline-flex transition-colors duration-hover ease-out [&>svg]:h-[1.1em] [&>svg]:w-[1.1em] ${o.accent ? (on ? "text-[rgb(var(--acc))]" : "group-hover:text-[rgb(var(--acc))]") : ""}`}>{o.icon}</span>}
            <span className="relative truncate">{o.label}</span>
            {o.badge != null && (
              <span className={`relative rounded-md px-1.5 font-sans text-[11px] font-semibold tracking-normal ${on ? (o.accent ? "" : "bg-brand/15 text-brand") : "bg-white/[.06] text-fg-3"}`}
                style={on && o.accent ? { background: "rgb(var(--acc)/.15)", color: "rgb(var(--acc))" } : undefined}>{o.badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
