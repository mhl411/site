// Weekly Turnover Race: a single-player season against computer-controlled rivals.
// Seasons run Monday 00:00 to Monday 00:00 in the visitor's local time.
// Score = XP earned from the week's demo coin turnover in every section (see XP_RATES).

export const CUP_PRIZES = [
  { coins: 2000000, extra: "VIP status: 15% off every Coin Shop order, forever", vip: true },
  { coins: 1000000, extra: "Promo code CUP10: 10% off a Coin Shop order", code: "CUP10" },
  { coins: 500000, extra: "3 free Bonus Wheel spins", spins: 3 },
  ...Array.from({ length: 7 }, () => ({ coins: 150000 })),
];

// Race points (XP) from demo coin turnover, per 10,000 coins of each activity:
//   shop   Coin Shop orders (points → coins exchange), credited coins   x1.5
//   packs  coin packs and demo market buys                              x1.0
//   draft  Football Draft entry                                         x1.0
//   arcade every Arcade round's stake                                   x1.0
export const XP_RATES = { shop: 1.5, packs: 1, draft: 1, arcade: 1 };
export const XP_PER = 10000;
const byOf = c => c?.by || { arcade: c?.turnover || 0 };   // records saved before XP: all arcade
export const xpBy = c => Object.fromEntries(Object.keys(XP_RATES).map(k => [k, Math.floor(((byOf(c)[k] || 0) * XP_RATES[k]) / XP_PER)]));
export const xpOf = c => Math.floor(Object.keys(XP_RATES).reduce((a, k) => a + (byOf(c)[k] || 0) * XP_RATES[k], 0) / XP_PER);

// registerActivityTurnover: adds coins of one activity to the current season's record
// (starting a new record for a new week). XP is always derived from these totals.
export function registerActivityTurnover(cup, coinsAmount, sourceType, t = Date.now()) {
  const id = seasonOf(t).id;
  // A finished week waits for its prize to be paid out (App does that within a minute).
  if (cup && cup.season !== id) return cup;
  const c = cup || { season: id, turnover: 0, rounds: 0 };
  const n = Math.max(0, Math.round(coinsAmount)), by = { ...byOf(c) }, k = XP_RATES[sourceType] ? sourceType : "arcade";
  by[k] = (by[k] || 0) + n;
  return { ...c, by, turnover: (c.turnover || 0) + n, rounds: (c.rounds || 0) + 1 };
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

// Rival roster: final weekly turnover targets, spread so the top 10 is reachable with steady play.
const NAMES = ["NutmegNinja", "TopBins_Tomas", "VolleyQueen", "Rabona_Rui", "PanenkaPete", "SweeperKeeperX", "CurlerCarla", "BicycleKick88",
  "FalseNine_Femi", "TikiTakaTariq", "Overlap_Oskar", "ScorpionSofia", "LongBallLiam", "GegenPressGabi", "CornerFlagCam", "OffsideTrapOla"];
const COLORS = ["#f43f5e", "#f59e0b", "#22d3ee", "#a855f7", "#10b981", "#3b82f6", "#ec4899", "#84cc16"];
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

export function rivals(season, t = Date.now()) {
  const frac = Math.min(1, Math.max(0, (t - season.start) / (season.end - season.start)));
  return NAMES.map((name, i) => {
    const r = hash(season.id + name);
    const final = Math.round(25e6 * Math.pow(.83, i) * (.9 + r * .2) / XP_PER);   // XP: ~2,500 for the leader, ~470 for 10th
    // each rival plays in bursts; progress follows the week with a personal rhythm
    const pace = Math.pow(frac, .85 + r * .3), wobble = Math.sin((t / 3.6e6) * (1 + r) + r * 10) * .015;
    const score = Math.max(0, Math.round(final * Math.min(1, pace + wobble * frac)));
    return { id: name, name, score, color: COLORS[i % COLORS.length], cpu: true };
  });
}

export function standings(season, userScore, t = Date.now()) {
  const all = [...rivals(season, t), { id: "you", name: "You", score: userScore, you: true }];
  all.sort((a, b) => b.score - a.score || (a.you ? -1 : b.you ? 1 : 0));
  return all.map((p, i) => ({ ...p, rank: i + 1 }));
}

export function fmtLeft(ms) {
  const m = Math.max(0, Math.floor(ms / 60000)), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60;
  return `${String(d).padStart(2, "0")}d ${String(h).padStart(2, "0")}h ${String(mm).padStart(2, "0")}m`;
}
