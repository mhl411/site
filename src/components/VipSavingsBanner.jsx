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

  const cta = expiring ? "Renew FC-ZONE VIP" : "Subscribe & save";
  return (
    <div data-no-i18n id={id} role="note" className={`relative rounded-card border border-line bg-bg-1 py-2.5 ps-3 pe-10 sm:ps-4 ${numeric ? "" : "hidden sm:block"} ${className}`}>
      <button type="button" aria-label="Dismiss" onClick={() => setDismissed(true)}
        className="pressable absolute end-1 top-1 grid h-8 w-8 place-items-center rounded-[4px] text-fg-3 hover:bg-bg-3 hover:text-fg-1">
        <X className="h-3.5 w-3.5" />
      </button>
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <Crown className="mt-0.5 h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
          <div className="min-w-0 flex-1 text-[13px] leading-snug">
            {numeric ? (
              <>
                <span className="font-semibold text-fg-1">{headline || "Savings with VIP on this order"}: </span>
                <span className="num font-semibold text-emerald">−{fmt(saving)} {unitLabel} ({pct}%)</span>
                <span className="text-fg-3"> · <span className="line-through">{fmt(regularPrice)}</span> → <span className="text-fg-1">{fmt(vipPrice)} {unitLabel}</span></span>
                {note && <p className="mt-0.5 text-[12px] text-fg-3">{note}</p>}
              </>
            ) : (
              <>
                {headline && <span className="font-semibold text-fg-1">{headline}</span>}
                {compare?.length > 0 && (
                  <ul className="mt-0.5 space-y-0.5">
                    {compare.map((row, i) => (
                      <li key={i} className="flex flex-wrap items-center gap-x-2 text-[12px]">
                        <span className="text-fg-3">{row.without}</span>
                        <ArrowRight className="h-3 w-3 shrink-0 text-fg-3 rtl:rotate-180" aria-hidden="true" />
                        <span className="font-medium text-emerald">{row.withVip}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {note && <p className="mt-0.5 text-[12px] text-fg-3">{note}</p>}
              </>
            )}
          </div>
        </div>
        <button type="button" onClick={onOpenVip}
          className="pressable ms-6 inline-flex h-8 shrink-0 items-center gap-1 self-start rounded-field px-2 text-[12.5px] font-semibold text-gold hover:bg-gold/10 sm:ms-0 sm:self-auto">
          {cta}<ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
