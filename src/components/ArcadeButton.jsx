// Premium buttons for the Arcade games: a jewel-like main action (glossy layered gradient,
// inner bevel, rotating edge light, breathing glow, sheen on hover) with an icon medallion,
// a two-line label and a glass amount plate; a glass secondary button; and stake chips.
// All motion is transform/opacity only (see .pbtn in index.css).
import { forwardRef } from "react";
import { CoinIcon } from "./Icons.jsx";
import { Plus } from "lucide-react";
import { t } from "../i18n.js";

const HALO = { mint: "25 245 166", gold: "252 211 77", cyan: "34 211 238" };

export const PlayButton = forwardRef(function PlayButton({ tone = "mint", icon: Icon, label, hint, amount, onClick, disabled, size = "lg", className = "", children, ...rest }, ref) {
  return (
    <button ref={ref} type="button" onClick={onClick} disabled={disabled} {...rest}
      className={`pbtn pbtn-${tone} pbtn-${size} btn-glow ${className}`} style={{ "--halo": HALO[tone] || HALO.mint }}>
      {!disabled && <><span aria-hidden="true" className="btn-halo decor-loop" /><span aria-hidden="true" className="btn-ring decor-loop" /><span aria-hidden="true" className="btn-sheen" /></>}
      <span aria-hidden="true" className="pbtn-gloss" />
      <span className="pbtn-body">
        {Icon && <span className="pbtn-medal"><Icon /></span>}
        <span className="pbtn-text">
          <span className="pbtn-label">{label}</span>
          {hint && <span className="pbtn-hint">{hint}</span>}
        </span>
        {amount != null && <span className="pbtn-amount"><CoinIcon className="h-[1.05em] w-[1.05em]" />{amount}</span>}
        {children}
      </span>
    </button>
  );
});

// "Not enough coins" state: dark glass with a gold edge, opens the demo top-up.
export function TopUpButton({ onClick, size = "lg", className = "", text }) {
  return (
    <button type="button" onClick={onClick} className={`pbtn pbtn-topup pbtn-${size} ${className}`}>
      <span className="pbtn-body">
        <span className="pbtn-medal"><Plus /></span>
        <span className="pbtn-text"><span className="pbtn-label">{text || t("ar.notEnough")}</span><span className="pbtn-hint">{t("ar.addFree")}</span></span>
      </span>
    </button>
  );
}

export function GlassButton({ icon: Icon, children, className = "", ...p }) {
  return (
    <button type="button" className={`gbtn ${className}`} {...p}>
      {Icon && <Icon className="h-4 w-4" />}<span>{children}</span>
    </button>
  );
}

export function StakeChip({ value, label, on, disabled, poor, onClick, size = "md", title }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on} title={title}
      className={`schip schip-${size} ${on ? "is-on" : ""} ${poor ? "is-poor" : ""}`}>
      <CoinIcon className="schip-coin" />
      <span>{label ?? value}</span>
    </button>
  );
}
