import { setPool, packEV, SLOTS, setMinRatings } from "../src/odds.js";
import { PACKS } from "../src/data.js";

setPool(null);
setMinRatings(Object.fromEntries(PACKS.filter(p => p.floor).map(p => [p.id, p.floor])));

const TARGET = 0.90;
for (const p of PACKS.filter(x => !x.hidden && !x.free)) {
  const ev = packEV(SLOTS[p.id], { pick: !!p.pick, minRating: p.floor || 0, trials: 30000 });
  const fairCoins = Math.round(ev / TARGET);
  const points = Math.max(1, Math.round(fairCoins / 100 * 1.3));
  const rtp = (100 * ev / fairCoins).toFixed(1);
  console.log(p.id.padEnd(18), "ev=" + ev, "oldCoins=" + p.coins, "newCoins=" + fairCoins, "newPoints=" + points, "rtp=" + rtp + "%");
}
