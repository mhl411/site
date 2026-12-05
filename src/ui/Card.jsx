import { forwardRef } from "react";
import { motion } from "framer-motion";
import { spotlightHandlers, spring, canHover } from "../motion.js";

const TONES = {
  1: "surface-1", // default card on the page background
  2: "surface-2", // raised card, or a card inside another card
  glass: "glass shadow-e2", // only where something visible sits underneath
  flat: "border border-line bg-bg-2/50", // nested tiles: no shadow, quieter
};
const PAD = { none: "", sm: "p-4", md: "p-5 sm:p-6", lg: "p-6 sm:p-8" };
const RADIUS = { card: "rounded-card", panel: "rounded-panel", field: "rounded-field" };

// Surface container.
//
//   <Card tone={1} pad="md" interactive spot="251 191 36" accent>...</Card>
//
// - tone: 1 | 2 | glass | flat
// - pad: none | sm | md | lg; radius: card (16) | panel (24) | field (10)
// - interactive: lifts 6 px on hover and follows the cursor with a soft light spot (mouse only)
// - spot: rgb channels for the spotlight colour, default brand
// - accent: a 1px gradient line on the top edge, in the spot colour
// - as: render as another motion element ("section", "article", "button", ...)
// Layout classes (grid, flex, space-y) passed in className apply to the children directly.
const Card = forwardRef(function Card(
  { tone = 1, pad = "md", radius = "card", interactive = false, spot, accent = false, as = "div", className = "", style, children, ...rest },
  ref,
) {
  const Tag = motion[as] || motion.div;
  const hover = interactive && canHover();
  return (
    <Tag
      ref={ref}
      {...(hover ? { whileHover: { y: -6 }, transition: spring.soft, ...spotlightHandlers() } : {})}
      style={{ ...(spot ? { "--spot": spot } : {}), ...style }}
      className={[
        "relative isolate", RADIUS[radius], TONES[tone], PAD[pad],
        interactive ? "spotlight transition-[border-color,box-shadow] duration-hover ease-out hover:border-line-strong hover:shadow-e2" : "",
        className,
      ].join(" ")}
      {...rest}
    >
      {accent && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, rgb(${spot || "var(--brand)"} / .8), transparent)` }} />
      )}
      {children}
    </Tag>
  );
});

export default Card;

// Header row for a card: optional eyebrow label, title, description and a right-side action.
export function CardHeader({ eyebrow, title, description, action, icon, className = "" }) {
  return (
    <div className={`flex items-start justify-between gap-4 ${className}`}>
      <div className="flex min-w-0 items-start gap-3">
        {icon && <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-field border border-line bg-bg-2 text-fg-2 shadow-hairline [&>svg]:h-5 [&>svg]:w-5">{icon}</span>}
        <div className="min-w-0">
          {eyebrow && <div className="mb-2 text-label uppercase text-fg-3">{eyebrow}</div>}
          {title && <h3 className="font-display text-display-m uppercase text-fg-1">{title}</h3>}
          {description && <p className="mt-1.5 max-w-prose text-small text-fg-2">{description}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

// Section heading used between blocks on a screen.
export function SectionHeader({ eyebrow, title, description, action, className = "" }) {
  return (
    <div className={`mb-6 flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        {eyebrow && <div className="mb-2 text-label uppercase text-brand">{eyebrow}</div>}
        <h2 className="font-display text-display-l uppercase text-fg-1">{title}</h2>
        {description && <p className="mt-2 max-w-prose text-body text-fg-2">{description}</p>}
      </div>
      {action}
    </div>
  );
}
