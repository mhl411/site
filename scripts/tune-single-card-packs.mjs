// One-off: after cutting every store pack down to a single card (2026-12-08), recompute a
// fair coin price for each so its RTP lands back in the existing 85-90% target band, now
// against one card's value instead of the old 12-card total. Run with vite-node (needs the
// app's module resolution for src/db/players.json etc.): `npx vite-node scripts/tune-single-card-packs.mjs`
import { SLOTS, packEV, setPool } from "../src/odds.js";
import { PACKS } from "../src/data.js";

setPool(null); // force the offline local DB (no network in this sandbox)

const TARGET = 0.875; // middle of the 85-90% band
for (const pack of PACKS) {
  if (pack.hidden || pack.id === "pick-86" || pack.id === "daily-free") continue;
  const slots = SLOTS[pack.id];
  if (!slots) continue;
  const ev = packEV(slots, { trials: 20000 });
  const fairCoins = Math.round(ev / TARGET);
  const points = Math.max(1, Math.round(fairCoins / 100 * 1.3)); // same coins->points ratio family as existing prices (~1.3x per 100 coins)
  const rtpAtOld = (ev / pack.coins * 100).toFixed(1);
  const rtpAtNew = (ev / fairCoins * 100).toFixed(1);
  console.log(`${pack.id.padEnd(18)} ev=${ev.toString().padStart(7)}  oldPrice=${pack.coins.toString().padStart(8)} (rtp ${rtpAtOld}%)  newPrice=${fairCoins.toString().padStart(8)} (rtp ${rtpAtNew}%)  points≈${points}`);
}
