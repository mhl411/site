// Contextual "you'd save/get more with VIP" banner — shown next to a purchase/open action to
// non-subscribers (or subscribers whose VIP is about to expire). Two modes:
//  - numeric: an exact, derived saving (regularPrice vs vipPrice) — used only where the codebase
//    already computes both numbers (currently: Coin Shop, from the live supplier_discount_pct).
//    No number here is invented: it's the same math `personalPct`/`vipSubPct` in App.jsx use.
//  - compare: a without-VIP / with-VIP comparison list, for mechanics with no fixed coin price
//    (packs, Wheel, Race, Vault, Arcade/SBC/Draft) — per the spec's own fallback for those.
// Never blocks the underlying action; always collapsible; no backdrop-blur (project rule for
// cards in lists).
import { Crown, ArrowRight, X } from "lucide-react";
import { useState } from "react";
import { fmt } from "../data.js";

const DAY = 86400000;

function vipStatus(vipSub) {
  const active = !!vipSub?.active;
  const daysLeft = active && vipSub.expiresAt ? (vipSub.expiresAt - Date.now()) / DAY : Infinity;
  const expiring = active && daysLeft <= 3;
  return { show: !active || expiring, expiring };
}

export default function VipSavingsBanner({
  vipSub, onOpenVip, id, className = "",
  headline, note,
  regularPrice, vipPrice, unitLabel = "",
  compare, // [{ without, withVip }]
}) {
  const [dismissed, setDismissed] = useState(false);
  const { show, expiring } = vipStatus(vipSub);
  if (!show || dismissed) return null;

  const numeric = regularPrice != null && vipPrice != null && vipPrice < regularPrice;
  const saving = numeric ? Math.round(regularPrice - vipPrice) : 0;
  const pct = numeric && regularPrice > 0 ? Math.round((saving / regularPrice) * 100) : 0;

  return (
    <div id={id} role="note" className={`relative overflow-hidden rounded-card border border-gold/40 bg-bg-1 p-3 sm:p-3.5 ${className}`}>
      <button type="button" aria-label="Dismiss" onClick={() => setDismissed(true)}
        className="pressable absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-[4px] text-fg-3 hover:bg-bg-3 hover:text-fg-1">
        <X className="h-3.5 w-3.5" />
      </button>
      <div className="relative flex items-start gap-2.5 pr-7">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-[4px] border border-gold/40 text-gold"><Crown className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <div className="text-[11px] font-bold uppercase tracking-[.06em] text-gold">{expiring ? "VIP expiring soon" : "FC-ZONE VIP"}</div>

          {numeric ? (
            <>
              <div className="mt-0.5 text-[13.5px] font-semibold leading-snug text-fg-1">
                {headline || "Savings with VIP on this order"}:{" "}
                <span className="num text-emerald">−{fmt(saving)} {unitLabel} ({pct}%)</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-fg-3">
                <span className="line-through">{fmt(regularPrice)} {unitLabel}</span>
                <span className="text-fg-1">→ {fmt(vipPrice)} {unitLabel} with VIP</span>
              </div>
              {note && <p className="mt-1 text-[11.5px] leading-snug text-fg-3">{note}</p>}
            </>
          ) : (
            <>
              {headline && <div className="mt-0.5 text-[13.5px] font-semibold leading-snug text-fg-1">{headline}</div>}
              {compare?.length > 0 && (
                <div className="mt-1.5 space-y-1">
                  {compare.map((row, i) => (
                    <div key={i} className="flex items-center gap-2 text-[12px] leading-snug">
                      <span className="min-w-0 flex-1 truncate text-fg-3">{row.without}</span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-fg-3" />
                      <span className="min-w-0 flex-1 truncate font-semibold text-emerald">{row.withVip}</span>
                    </div>
                  ))}
                </div>
              )}
              {note && <p className="mt-1.5 text-[11.5px] leading-snug text-fg-3">{note}</p>}
            </>
          )}

          <button type="button" onClick={onOpenVip}
            className="pressable mt-2 inline-flex items-center gap-1.5 rounded-field bg-gold px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-wide text-[#1F1500] hover:bg-gold-light">
            <Crown className="h-3.5 w-3.5" />{expiring ? "Renew FC-ZONE VIP" : "Subscribe & save"}
          </button>
        </div>
      </div>
    </div>
  );
}
