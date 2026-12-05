import { forwardRef } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";
import { magnetHandlers, spring } from "../motion.js";
import { haptic } from "./hooks.js";

// Visual variants. Each one sets fill, text, border and its hover / glow treatment.
// Only "primary", "gold" and "emerald" glow: one glowing action per screen keeps hierarchy.
const VARIANTS = {
  primary:
    "bg-brand-fill text-bg-0 shadow-[inset_0_1px_0_rgb(255_255_255/.45),0_1px_2px_rgb(0_0_0/.3),0_10px_28px_-10px_rgb(var(--brand)/.7)] hover:shadow-[inset_0_1px_0_rgb(255_255_255/.5),0_1px_2px_rgb(0_0_0/.3),0_14px_36px_-10px_rgb(var(--brand)/.85)]",
  gold:
    "bg-gold-fill text-[#3b2300] shadow-[inset_0_1px_0_rgb(255_255_255/.6),0_1px_2px_rgb(0_0_0/.3),0_10px_28px_-10px_rgb(var(--gold)/.75)] hover:shadow-[inset_0_1px_0_rgb(255_255_255/.65),0_1px_2px_rgb(0_0_0/.3),0_14px_36px_-10px_rgb(var(--gold)/.9)]",
  emerald:
    "bg-[linear-gradient(180deg,rgb(var(--emerald-light)),rgb(var(--emerald))_55%,#059669)] text-[#022c22] shadow-[inset_0_1px_0_rgb(255_255_255/.5),0_1px_2px_rgb(0_0_0/.3),0_10px_28px_-10px_rgb(var(--emerald)/.7)]",
  outline:
    "border border-line-strong bg-bg-2/40 text-fg-1 shadow-hairline hover:border-[rgb(255_255_255/.28)] hover:bg-bg-3/70",
  ghost:
    "text-fg-2 hover:bg-bg-3/70 hover:text-fg-1",
  danger:
    "border border-danger/40 bg-danger/10 text-danger hover:bg-danger/20",
};

// Height, padding, type and gap per size. Heights are 36 / 44 / 52 / 60 px; 44 is the
// minimum touch target, so "sm" is for dense desktop rows only.
const SIZES = {
  sm: "h-9 rounded-field px-3.5 text-small font-semibold gap-1.5",
  md: "h-11 rounded-field px-5 text-[0.9375rem] font-semibold gap-2",
  lg: "h-13 rounded-[12px] px-6 font-display text-[1.375rem] font-bold tracking-[.02em] gap-2.5",
  xl: "h-[60px] rounded-[14px] px-8 font-display text-[1.625rem] font-bold tracking-[.02em] gap-3",
};
// Filled buttons use the display face: condensed, bold, upper case, a little italic.
const FILLED_TYPE = {
  sm: "font-display text-[0.95rem] font-bold uppercase tracking-[.08em]",
  md: "font-display text-[1.06rem] font-bold uppercase tracking-[.08em]",
  lg: "font-display text-[1.375rem] font-extrabold uppercase italic tracking-[.06em]",
  xl: "font-display text-[1.625rem] font-black uppercase italic tracking-[.06em]",
};
const HALO = { primary: "var(--brand)", gold: "var(--gold)", emerald: "var(--emerald)" };
const ICON_ONLY = { sm: "w-9 px-0", md: "w-11 px-0", lg: "w-13 px-0", xl: "w-[60px] px-0" };

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="h-[1.1em] w-[1.1em] animate-spin" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

// The one button of the site.
//
//   <Button variant="gold" size="lg" icon={<CoinIcon />} magnetic sheen onClick={buy}>150,000</Button>
//
// - variant: primary | gold | emerald | outline | ghost | danger
// - size: sm | md | lg | xl
// - icon / iconRight: elements placed before / after the label
// - magnetic: follows the cursor by up to 6 px (mouse only); use on main actions
// - sheen: a light stripe sweeps across once per hover (CSS transform, no loop)
// - loading: shows a spinner, keeps the width, blocks clicks and sets aria-busy
// - block: full width; iconOnly: square button, pass aria-label
// - haptic: short vibration on tap (phones), on by default for filled variants
// Press feedback is scale .97 on a snappy spring; hover lift is 1 px. All transform-only.
const Button = forwardRef(function Button(
  { variant = "primary", size = "md", icon, iconRight, magnetic = false, sheen = false, loading = false, block = false,
    iconOnly = false, haptic: tick, className = "", children, disabled, type = "button", onClick, ...rest },
  ref,
) {
  const x = useSpring(useMotionValue(0), spring.snappy), y = useSpring(useMotionValue(0), spring.snappy);
  const off = disabled || loading;
  const filled = variant === "primary" || variant === "gold" || variant === "emerald";
  const magnet = magnetic && !off ? magnetHandlers(x, y, 6) : {};

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={off || undefined}
      onClick={e => {
        if (off) { e.preventDefault(); return; }
        if (tick ?? filled) haptic();
        onClick?.(e);
      }}
      style={{ ...(magnetic ? { x, y } : null), ...(filled ? { "--halo": HALO[variant] } : null) }}
      // The magnetic version already moves with the cursor, so it skips the 1 px hover lift.
      whileHover={off || magnetic ? undefined : { y: -1 }}
      whileTap={off ? undefined : magnetic ? { scale: 0.97 } : { scale: 0.97, y: 0 }}
      transition={spring.snappy}
      {...magnet}
      className={[
        "relative inline-flex select-none items-center justify-center whitespace-nowrap",
        "transition-[background-color,border-color,color,box-shadow,filter] duration-hover ease-out",
        SIZES[size], VARIANTS[variant],
        filled && !iconOnly ? FILLED_TYPE[size] : "",
        filled && !off ? "btn-glow" : "",
        iconOnly ? ICON_ONLY[size] : "",
        block ? "w-full" : "",
        sheen && !off && !filled ? "sheen-on-hover" : "",
        off ? "cursor-not-allowed opacity-50 saturate-50 shadow-none" : "cursor-pointer",
        className,
      ].join(" ")}
      {...rest}
    >
      {filled && !off && <><span aria-hidden="true" className="btn-halo decor-loop" /><span aria-hidden="true" className="btn-ring decor-loop" /><span aria-hidden="true" className="btn-sheen" /></>}
      {/* label stays in the layout while loading, so the width never jumps */}
      <span className={`relative z-[2] inline-flex items-center justify-center gap-[inherit] ${loading ? "opacity-0" : ""}`}>
        {icon && <span className="inline-flex shrink-0 [&>svg]:h-[1.15em] [&>svg]:w-[1.15em]">{icon}</span>}
        {children != null && children !== false && <span className={`num ${filled ? "btn-label" : ""}`}>{children}</span>}
        {iconRight && <span className="inline-flex shrink-0 [&>svg]:h-[1.1em] [&>svg]:w-[1.1em]">{iconRight}</span>}
      </span>
      {loading && <span className="absolute inset-0 z-[2] grid place-items-center"><Spinner /></span>}
    </motion.button>
  );
});

export default Button;

// Square icon button with a required accessible name.
export const IconButton = forwardRef(function IconButton({ label, variant = "ghost", size = "md", children, ...rest }, ref) {
  return <Button ref={ref} variant={variant} size={size} iconOnly aria-label={label} title={label} icon={children} {...rest} />;
});
