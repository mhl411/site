// Weekly Arcade Cup: a single-player season against computer-controlled rivals.
// Seasons run Monday 00:00 to Monday 00:00 in the visitor's local time.

export const CUP_PRIZES = [
  { coins: 2000000, extra: "VIP status: 15% off every Coin Shop order, forever", vip: true },
  { coins: 1000000, extra: "Promo code CUP10: 10% off a Coin Shop order", code: "CUP10" },
  { coins: 500000, extra: "3 free Bonus Wheel spins", spins: 3 },
  ...Array.from({ length: 7 }, () => ({ coins: 150000 })),
];

// XP for one arcade round: 1 per 10K staked, +3 for a winning round and +1 per 20K of profit.
export function roundXp({ stake, payout }) {
  const profit = payout - stake;
  return Math.max(1, Math.round(stake / 10000)) + (profit > 0 ? 3 + Math.floor(profit / 20000) : 0);
}

export function seasonOf(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));   // back to Monday
  const start = d.getTime(), end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7).getTime();
  const id = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { id, start, end };
}
export function seasonById(id) {
  const [y, m, d] = id.split("-").map(Number);
  return seasonOf(new Date(y, m - 1, d, 12).getTime());
}

// Rival roster: final weekly XP targets, spread so the top 10 is reachable with steady play.
const NAMES = ["NutmegNinja", "TopBins_Tomas", "VolleyQueen", "Rabona_Rui", "PanenkaPete", "SweeperKeeperX", "CurlerCarla", "BicycleKick88",
  "FalseNine_Femi", "TikiTakaTariq", "Overlap_Oskar", "ScorpionSofia", "LongBallLiam", "GegenPressGabi", "CornerFlagCam", "OffsideTrapOla"];
const COLORS = ["#f43f5e", "#f59e0b", "#22d3ee", "#a855f7", "#10b981", "#3b82f6", "#ec4899", "#84cc16"];
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

export function rivals(season, t = Date.now()) {
  const frac = Math.min(1, Math.max(0, (t - season.start) / (season.end - season.start)));
  return NAMES.map((name, i) => {
    const r = hash(season.id + name);
    const final = Math.round(3000 * Math.pow(.83, i) * (.9 + r * .2));          // ~3000 for the leader, ~560 for 10th
    // each rival plays in bursts; progress follows the week with a personal rhythm
    const pace = Math.pow(frac, .85 + r * .3), wobble = Math.sin((t / 3.6e6) * (1 + r) + r * 10) * .015;
    const xp = Math.max(0, Math.round(final * Math.min(1, pace + wobble * frac)));
    return { id: name, name, xp, color: COLORS[i % COLORS.length], cpu: true };
  });
}

export function standings(season, userXp, t = Date.now()) {
  const all = [...rivals(season, t), { id: "you", name: "You", xp: userXp, you: true }];
  all.sort((a, b) => b.xp - a.xp || (a.you ? -1 : b.you ? 1 : 0));
  return all.map((p, i) => ({ ...p, rank: i + 1 }));
}

export function fmtLeft(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return `${String(d).padStart(2, "0")}d ${String(h).padStart(2, "0")}h ${String(mm).padStart(2, "0")}m`;
}
