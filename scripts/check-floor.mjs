import { setPool, openPack, minRatingOf, setMinRatings, packEV, SLOTS } from "../src/odds.js";
import { PACKS } from "../src/data.js";

setPool(null);
setMinRatings(Object.fromEntries(PACKS.filter(p => p.floor).map(p => [p.id, p.floor])));

const TARGET = 0.90;
for (const p of PACKS.filter(x => !x.hidden)) {
  const floor = minRatingOf(p.id);
  let minSeen = 999, bad = 0, trials = 300;
  for (let i = 0; i < trials; i++) {
    const cards = openPack(p.id);
    for (const c of cards) { if (c.rating < minSeen) minSeen = c.rating; if (floor && c.rating < floor) bad++; }
  }
  const ev = packEV(SLOTS[p.id], { pick: !!p.pick, minRating: floor, trials: 8000 });
  const rtp = (100 * ev / p.coins).toFixed(1);
  const fair = Math.round(ev / TARGET);
  console.log(p.id.padEnd(18), "floor=" + String(floor).padEnd(3), "minSeen=" + minSeen, "violations=" + bad,
    "| ev=" + ev, "price=" + p.coins, "rtp=" + rtp + "%", "fairPrice=" + fair);
}
