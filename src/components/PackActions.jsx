import { Eye, Check, Lock, Zap, Gift, Users, ShieldCheck, Star, Crown } from "lucide-react";
import BuyButtons from "./BuyButtons.jsx";
import Timer from "./Timer.jsx";
import { Button, Badge } from "../ui/index.js";
import { CoinIcon, PointsIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { leftFor, refreshAt, lightningState, canPreview, previewOf, previewReadyAt } from "../store.js";

// Everything a pack card says about availability, plus its buy area. Shared by the store
// cards and the promo carousel so both follow the same rules.

// Labels on the pack stage: tier, "Recommended", "Club only".
export function PackBadges({ pack, compact = false }) {
  const t = pack.theme;
  if (compact) {
    return (
      <div className="flex flex-col items-start gap-1">
        <span className="inline-flex h-4 items-center rounded px-1.5 text-[9px] font-semibold uppercase tracking-wider ring-1 ring-inset"
          style={{ background: `${t.a}1f`, color: t.a, "--tw-ring-color": `${t.a}55` }}>{pack.tier}</span>
        {pack.recommended && <span className="inline-flex h-4 items-center gap-0.5 rounded bg-brand/15 px-1.5 text-[9px] font-semibold uppercase tracking-wider text-brand"><Star className="h-2.5 w-2.5" /></span>}
        {pack.clubOnly && <span className="inline-flex h-4 items-center gap-0.5 rounded bg-white/[.06] px-1.5 text-[9px] font-semibold uppercase tracking-wider text-fg-3"><ShieldCheck className="h-2.5 w-2.5" /></span>}
        {(pack.vipOnly || (pack.earlyAccessUntil && Date.now() < new Date(pack.earlyAccessUntil).getTime())) &&
          <span className="inline-flex h-4 items-center gap-0.5 rounded bg-gold/15 px-1.5 text-[9px] font-semibold uppercase tracking-wider text-gold"><Crown className="h-2.5 w-2.5" /></span>}
      </div>
    );
  }
  const earlyActive = pack.earlyAccessUntil && Date.now() < new Date(pack.earlyAccessUntil).getTime();
  return (
    <div className="flex flex-col items-start gap-1.5">
      <span className="inline-flex h-6 items-center rounded-md px-2 text-label font-semibold uppercase tracking-label ring-1 ring-inset"
        style={{ background: `${t.a}1f`, color: t.a, "--tw-ring-color": `${t.a}55` }}>{pack.tier}</span>
      {pack.recommended && <Badge tone="brand" variant="solid" size="sm" icon={<Star />}>Recommended</Badge>}
      {pack.clubOnly && <Badge tone="neutral" size="sm" icon={<ShieldCheck />}>Club only</Badge>}
      {pack.vipOnly ? <Badge tone="gold" size="sm" icon={<Crown />}>FC-ZONE VIP only</Badge>
        : earlyActive ? <Badge tone="gold" size="sm" icon={<Crown />}>VIP early access</Badge> : null}
    </div>
  );
}

// "12 items · 3 rare · Guarantee 86+" with the item type. Compact: just "12 · 3★ · 86+".
export function PackContents({ pack, className = "", compact = false }) {
  if (compact) {
    return (
      <div className={`flex items-center gap-1 text-[10.5px] font-semibold text-fg-2 ${className}`}>
        <span className="inline-flex items-center gap-0.5"><Users className="h-2.5 w-2.5 text-fg-3" aria-hidden="true" /><span className="num text-fg-1">{pack.items}</span></span>
        <span aria-hidden="true" className="text-fg-3">·</span>
        <span className="num text-fg-1">{pack.rare}★</span>
        <span aria-hidden="true" className="text-fg-3">·</span>
        <span className="num" style={{ color: pack.theme.a }}>{pack.min}</span>
      </div>
    );
  }
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-fg-2 ${className}`}>
      <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-fg-3" aria-hidden="true" /><b className="num font-semibold text-fg-1">{pack.items}</b> {pack.items === 1 ? "player" : "players"}</span>
      <span aria-hidden="true" className="text-fg-3">·</span>
      <span><b className="num font-semibold text-fg-1">{pack.rare}</b> rare</span>
      <span aria-hidden="true" className="text-fg-3">·</span>
      <span>Guarantee <b className="num font-semibold" style={{ color: pack.theme.a }}>{pack.min}</b></span>
    </div>
  );
}

// Timer for the top-right corner of a card: promo end, limit refresh or next lightning round.
export function PackTimer({ pack, buys, now, className = "", compact = false }) {
  const ls = lightningState(pack, buys, now);
  const cls = compact
    ? `h-4 rounded px-1.5 text-[9px] font-semibold ring-1 ring-inset ${className}`
    : `h-6 rounded-md bg-bg-0/60 px-2 text-small font-semibold ring-1 ring-inset ${className}`;
  if (ls) return <Timer to={ls.nextAt} prefix={compact ? "" : (ls.soldOut ? "Next round" : "Round ends")} className={`${cls} ${compact ? "bg-bg-0/70" : ""} text-gold ring-gold/30`} />;
  if (pack.endsInH) return <Timer to={PROMO_START + pack.endsInH * 3600e3} className={`${cls} ${compact ? "bg-bg-0/70" : ""} text-[rgb(253_186_116)] ring-[rgb(253_186_116/.3)]`} />;
  return null;
}
// Promo end times count from page load (the demo has no server clock).
const PROMO_START = Date.now();

// Limit, stock, preview and the buy buttons.
export default function PackActions({ pack, coins, points, buys, previews, now, onBuy, onTopUp, onPreview, big = false, compact = false }) {
  const left = leftFor(pack, buys, now);
  const capped = Number.isFinite(left);
  const out = capped && left === 0;
  const ls = lightningState(pack, buys, now);
  const pv = previewOf(pack, previews), pvOpen = pv && !pv.bought && now - pv.at < 24 * 3600e3;
  const pvReady = canPreview(pack, previews, now);
  const soldOut = ls?.soldOut;
  const txt = compact ? "text-[10.5px]" : "text-small";

  return (
    <div className={compact ? "space-y-1.5" : "space-y-2.5"}>
      {/* limit and refresh */}
      {(capped || pack.refreshH) && !compact && (
        <div className={`flex flex-wrap items-center justify-between gap-2 ${txt}`}>
          {capped && (
            <span className={`inline-flex items-center gap-1.5 font-semibold ${out ? "text-fg-3" : "text-fg-1"}`}>
              {out ? <Check className="h-4 w-4 text-emerald" /> : <Lock className="h-3.5 w-3.5 text-fg-3" />}
              {out ? "Limit reached" : <>Left: <span className="num">{left} of {pack.perAccount}</span></>}
            </span>
          )}
          {pack.refreshH && <Timer to={refreshAt(pack, now)} prefix="Refreshes in" className="text-fg-3" urgentClass="!text-[rgb(253_186_116)]" />}
        </div>
      )}
      {(capped || pack.refreshH) && compact && (
        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px] font-semibold text-fg-3">
          {capped && <span className={out ? "text-fg-3" : "text-fg-1"}>{out ? "Limit reached" : `${left}/${pack.perAccount} left`}</span>}
          {pack.refreshH && <Timer to={refreshAt(pack, now)} className="text-fg-3" urgentClass="!text-[rgb(253_186_116)]" />}
        </div>
      )}

      {/* lightning stock (simulated, labelled) */}
      {ls && (
        <div>
          <div className={`flex items-baseline justify-between gap-2 ${txt}`}>
            <span className={`inline-flex items-center gap-1.5 font-semibold text-fg-1`}><Zap className={compact ? "h-3 w-3 text-gold" : "h-4 w-4 text-gold"} />{soldOut ? (compact ? "Sold out" : "Sold out this round") : <><span className="num">{fmt(ls.left)}</span>{!compact && <> of <span className="num">{fmt(ls.total)}</span></>}</>}</span>
            {!compact && <span className="text-[11px] text-fg-3">Simulated stock (demo)</span>}
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[.07]">
            <div className="h-full origin-left rounded-full bg-[linear-gradient(90deg,rgb(var(--danger)),rgb(var(--gold)))] transition-transform duration-page ease-out" style={{ transform: `scaleX(${ls.left / ls.total})` }} />
          </div>
        </div>
      )}

      {/* preview */}
      {pack.preview && !compact && (
        pvOpen ? (
          <div className="flex items-center justify-between gap-2 rounded-field border border-brand/30 bg-brand/[.06] px-3 py-2 text-small">
            <span className="min-w-0 truncate text-fg-2">Your preview: <b className="text-fg-1">{pv.players[0].rating} {pv.players[0].pos} {pv.players[0].name}</b></span>
            <Timer to={pv.at + 24 * 3600e3} className="shrink-0 text-[12px] text-fg-3" />
          </div>
        ) : pvReady ? (
          <Button variant="outline" size="sm" block icon={<Eye />} onClick={() => onPreview(pack)} disabled={out || soldOut}>Preview pack · free</Button>
        ) : (
          <div className="flex items-center justify-between gap-2 text-small text-fg-3">
            <span className="inline-flex items-center gap-1.5"><Eye className="h-4 w-4" />Next free preview</span>
            <Timer to={previewReadyAt(pack, previews)} />
          </div>
        )
      )}
      {pack.preview && compact && pvReady && !pvOpen && (
        <Button variant="outline" size="sm" block className="!h-7 !text-[10.5px]" icon={<Eye className="h-3 w-3" />} onClick={() => onPreview(pack)} disabled={out || soldOut}>Free preview</Button>
      )}

      {/* was-price for one-time offers */}
      {pack.was && !out && !compact && (
        <div className="flex items-center gap-3 text-[12px] text-fg-3">
          <span className="inline-flex items-center gap-1 line-through"><CoinIcon className="h-3.5 w-3.5" />{fmt(pack.was.coins)}</span>
          <span className="inline-flex items-center gap-1 line-through"><PointsIcon className="h-3.5 w-3.5" />{fmt(pack.was.points)}</span>
          <Badge tone="brand" size="sm">One-time −50%</Badge>
        </div>
      )}

      {/* buy area */}
      {out ? (
        <Button variant="outline" size="md" block disabled icon={<Check />} className={compact ? "!h-9 !text-[11px]" : ""}>{pack.refreshH ? "Claimed for now" : "Purchased"}</Button>
      ) : soldOut ? (
        <Button variant="outline" size="md" block disabled icon={<Zap />} className={compact ? "!h-9 !text-[11px]" : ""}>{compact ? "Sold out" : "Sold out · next round soon"}</Button>
      ) : pack.free ? (
        <Button variant="primary" size={big ? "lg" : "md"} block magnetic sheen icon={<Gift />} onClick={() => onBuy(pack, "free")} className={`uppercase tracking-[.08em] ${compact ? "!h-9 !text-[11px]" : ""}`}>{compact ? "Claim free" : "Claim free pack"}</Button>
      ) : pvOpen ? (
        <div className="space-y-1.5">
          {!compact && <div className="text-[12px] font-semibold uppercase tracking-label text-brand">Buy the pack you previewed</div>}
          <BuyButtons pack={pack} coins={coins} points={points} onBuy={onBuy} onTopUp={onTopUp} big={big} compact={compact} />
        </div>
      ) : (
        <BuyButtons pack={pack} coins={coins} points={points} onBuy={onBuy} onTopUp={onTopUp} big={big} compact={compact} />
      )}
    </div>
  );
}
