import { Button, useMedia } from "../ui/index.js";
import { CoinIcon, PointsIcon } from "./Icons.jsx";
import { fmt, fmtShort } from "../data.js";

// Two purchase buttons for a pack: demo coins (main action) and demo points.
//
//   <BuyButtons pack={pack} coins={s.coins} points={s.points} onBuy={buy} onTopUp={openTopUp} big />
//
// - The coins button is the one glowing action of the card (gold, magnetic on desktop).
// - Buying opens the pack right away (see App.buy).
// - Not enough coins: it turns into a quiet outline "Top up" button that opens the free top-up.
// - Not enough points: the points button is disabled and says how many are missing.
// - big: a slightly larger pair for the featured hero (from 640 px; phones get the compact size).
// Compact side padding keeps both prices on one row at 360 px.
export default function BuyButtons({ pack, coins, points, onBuy, onTopUp, big = false, compact = false }) {
  const canC = coins >= pack.coins, canP = points >= pack.points;
  const wide = useMedia("(min-width: 640px)");
  // Compact by default (44 px); the hero gets 52 px from 640 px up.
  const size = big && wide ? "lg" : "md";
  const pad = size === "md" ? "!px-3 font-display !text-[1.125rem] !font-bold tracking-[.02em]" : "!px-5";
  const cpad = "!h-9 !px-2 font-display !text-[11px] !font-bold tracking-[.01em]";
  const missingP = Math.max(0, pack.points - points);
  const num = compact ? fmtShort : fmt;

  return (
    <div className="flex w-full min-w-0 gap-1.5 sm:gap-2">
      {canC ? (
        <Button variant="gold" size={size} magnetic sheen className={`min-w-0 flex-[1.4] ${compact ? cpad : pad}`}
          icon={<CoinIcon />} onClick={() => onBuy(pack, "coins")} aria-label={`Buy ${pack.name} for ${fmt(pack.coins)} coins`}>
          {num(pack.coins)}
        </Button>
      ) : (
        <Button variant="outline" size={size} haptic className={`min-w-0 flex-[1.4] ${compact ? cpad : pad} border-dashed !border-gold/40 text-gold hover:!bg-gold/10`}
          icon={<CoinIcon />} onClick={() => onTopUp?.()} title="Not enough coins. Top up for free."
          aria-label={`Not enough coins for ${pack.name}. Top up your demo balance`}>
          {compact ? <span className="uppercase">Top up</span> : (
            <span className="flex flex-col items-start leading-none">
              <span className="font-sans text-[10px] font-semibold uppercase tracking-label text-gold/60">{fmt(pack.coins)}</span>
              <span className="text-[1rem] uppercase">Top up</span>
            </span>
          )}
        </Button>
      )}
      <Button variant="outline" size={size} disabled={!canP} className={`min-w-0 flex-1 ${compact ? cpad : pad} !border-info/35 text-[rgb(186_230_253)] hover:!bg-info/10`}
        icon={<PointsIcon />} onClick={() => onBuy(pack, "points")}
        title={canP ? "" : `${fmt(missingP)} more points needed`}
        aria-label={canP ? `Buy ${pack.name} for ${fmt(pack.points)} points` : `Not enough points for ${pack.name}`}>
        {num(pack.points)}
      </Button>
    </div>
  );
}
