// Single source of truth for Arcade maths. Demo coins only: nothing here has real value.
// Target return to player (RTP) is ~90% over many rounds; the remaining ~10% is the house edge.
// All draws use Math.random() with the probabilities below, and the Payouts panels read the same
// numbers, so what a player sees is what the game does.
export const ARCADE_ECONOMY_CONFIG = {
  targetRtp: 0.9,

  // One shot per round. Zone comes from where the player aims; a shot outside the frame is a miss.
  penalty: {
    zones: {
      center: { label: "Centre", mult: 1.45, chance: 0.62 },
      low: { label: "Bottom corners", mult: 1.8, chance: 0.5 },
      top: { label: "Top corners", mult: 2.85, chance: 0.315, jackpot: true },
    },
    // goal-mouth split (u: 0 left post -> 1 right post, v: 0 bar -> 1 goal line)
    sideLane: 0.33, topBand: 0.45,
  },

  // Shares of the meter, bottom to top. They add up to 100.
  crossbar: {
    zones: {
      // share = % of each sweep's TIME the runner spends in the zone (= chance to stop there).
      // On screen the zones keep fixed heights (net 45%, crossbar 8.5%, over 46.5%); the runner's
      // speed in each zone makes up the difference. Default: the runner crosses the gold bar 3x
      // faster than elsewhere, which gives these time shares (return 61.2%).
      goal: { label: "Into the net", share: 47.703, mult: 1 },      // green zone returns the stake
      bar: { label: "Crossbar", share: 3.004, mult: 4.5, jackpot: true },
      over: { label: "Over the bar", share: 49.293, mult: 0 },
    },
  },

  // 8 rows, fair 50/50 bounce on every peg, 9 pockets edge -> centre -> edge.
  // The brief asked for [7.5, 2.8, 1.4, 0.5, 0.2, ...]; with a binomial drop that returns only 81.3%,
  // so the two pockets next to the centre are 0.7 instead of 0.5, which gives 90.1%.
  plinko: { rows: 8, mult: [7.5, 2.8, 1.4, 0.7, 0.2, 0.7, 1.4, 2.8, 7.5] },

  // Evolution Rush: the multiplier climbs until the referee's whistle (offside).
  // The whistle point is R / (1 - r) (R = RTP, 0.90 by default): the chance to still be running
  // at xM is exactly R / M, so locking in at any target returns R of stakes over many rounds.
  // Draws under x1 (a share of 1 - R) are whistled at once.
  evolution: { instant: 0.10, instantMax: 1.05, cap: 50, minAuto: 1.1, curve: { c: 0.195, T: 3 } }, // x1.05 at 1 s, x2 at ~5.5 s, x4.5 at 10 s

  // Session cooldown: once a session is well ahead, jackpot chances ease down by up to 5% (relative),
  // ramping in between `from` and `full` net profit. It is shown to the player while active.
  antiDrain: { from: 500_000, full: 1_000_000, cut: 0.05 },
};

const C = ARCADE_ECONOMY_CONFIG;

// 1 normally, down to 0.95 for a session that is 1M+ ahead.
export const jackpotFactor = net => {
  const { from, full, cut } = C.antiDrain;
  if (!(net > from)) return 1;
  return 1 - cut * Math.min(1, (net - from) / (full - from));
};

// ---- Penalty ----
export const penaltyZone = (u, v) => {
  const { sideLane, topBand } = C.penalty;
  const side = u < sideLane || u > 1 - sideLane;
  return !side ? "center" : v < topBand ? "top" : "low";
};
export const penaltyChance = (zone, f = 1) => {
  const z = C.penalty.zones[zone];
  return z.jackpot ? z.chance * f : z.chance;
};

// ---- Crossbar ----
// The bar shrinks with the factor; the freed share goes to "over".
export const crossbarZones = (f = 1) => {
  const z = C.crossbar.zones, g = z.goal.share, b = z.bar.share * f;
  return { goal: [0, g], bar: [g, g + b], over: [g + b, 100] };
};
export const crossbarMult = zone => C.crossbar.zones[zone].mult;

// ---- Plinko ----
const binom = (n, k) => { let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1); return c / 2 ** n; };
// Pocket chances. Fair 50/50 bounces by default; the Admin RTP setting reshapes them (shown in Payouts).
const FAIR = Array.from({ length: C.plinko.rows + 1 }, (_, k) => binom(C.plinko.rows, k));
let DIST = FAIR.slice();
export const plinkoChance = k => DIST[k];
const plinkoRtpOf = mult => mult.reduce((a, m, k) => a + m * plinkoChance(k), 0);
export let PLINKO_RTP = plinkoRtpOf(C.plinko.mult);
// One drop: draw the pocket from the chances above, then a random left/right path that ends there.
export function plinkoPath() {
  let x = Math.random(), k = 0; for (; k < DIST.length - 1; k++) { if ((x -= DIST[k]) < 0) break; }
  const path = Array.from({ length: C.plinko.rows }, (_, i) => (i < k ? 1 : 0));
  for (let i = path.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [path[i], path[j]] = [path[j], path[i]]; }
  return path;
}


// ---- Evolution Rush ----
// The whistle point for one round, rounded down to 0.01.
export function drawWhistle() {
  // R / (1 - r): the round is still running at xM with chance exactly R / M (R = RTP, set in the
  // Admin panel). Draws under x1 are whistled at once (x1.00), so they pay nothing.
  const R = C.evolution.rtp ?? 0.9;
  const m = Math.min(C.evolution.cap, R / (1 - Math.random()));
  return m < 1 ? 1 : Math.floor(m * 100) / 100;
}
// Chance that a round is still running at multiplier m (what a lock-in target at m wins).
export const evoReach = m => (m <= 1 ? 1 : m > C.evolution.cap ? 0 : Math.min(1, (C.evolution.rtp ?? 0.9) / m));
// Multiplier after t seconds of a round: a slow start (t^2) that turns into steady exponential growth.
export const evoAt = t => { const { c, T } = C.evolution.curve; return Math.exp(c * (t * t) / (t + T)); };

// ---- LiveOps (Admin panel) ----
// RTP sliders rescale the payouts and keep the shown chances unchanged, so every Payouts panel
// stays true: penalty and plinko multipliers scale by target / base; the crossbar keeps x1 for the
// green zone and moves the crossbar multiplier; Evolution Rush scales the whistle numerator.
const BASE = JSON.parse(JSON.stringify({ penalty: C.penalty.zones, crossbar: C.crossbar.zones, plinko: C.plinko.mult, antiDrain: C.antiDrain }));
const PEN_BASE = 0.9;
export function rtpOf(game) {
  if (game === "penalty") { const zs = Object.values(C.penalty.zones); return zs.reduce((a, z) => a + z.mult * z.chance, 0) / zs.length; }
  if (game === "crossbar") { const z = C.crossbar.zones; return (z.goal.share * z.goal.mult + z.bar.share * z.bar.mult) / 100; }
  if (game === "plinko") return PLINKO_RTP;
  if (game === "evolution") return C.evolution.rtp ?? 0.9;
  if (game === "upgrade") return C.targetRtp;
  return C.targetRtp;
}
// The multipliers (x) never change. RTP moves the chances, and every Payouts panel shows them:
//   penalty   scoring chance of each zone × target / 90%
//   crossbar  green and crossbar zones of the meter grow or shrink together, the rest is "over"
//   plinko    pocket chances: fair bounces mixed with the centre pocket (lower) or the edge
//             pockets (higher). The lowest pocket pays x0.2, so Plinko can't go under 20%.
//   evolution whistle point R / (1 − r)
export const PLINKO_MIN_RTP = Math.min(...C.plinko.mult) * 100;
// Adequate game range: the Admin panel's RTP sliders (test mode) never go outside this, so every
// reachable setting still reads as a fair, honestly-advertised game — no all-or-nothing extremes.
export const RTP_MIN = 75, RTP_MAX = 98;
const clampRtp = v => Math.min(RTP_MAX, Math.max(RTP_MIN, v));
export function applyArcade(rtp = {}, anti = {}) {
  const k = clampRtp(rtp.penalty ?? 90) / 100 / PEN_BASE;
  for (const [id, z] of Object.entries(C.penalty.zones)) { z.mult = BASE.penalty[id].mult; z.chance = Math.min(0.98, BASE.penalty[id].chance * k); }
  const cb = C.crossbar.zones, cbBase = BASE.crossbar.goal.share * BASE.crossbar.goal.mult + BASE.crossbar.bar.share * BASE.crossbar.bar.mult;
  const sc = clampRtp(rtp.crossbar ?? 90) / cbBase;
  cb.goal.mult = BASE.crossbar.goal.mult; cb.bar.mult = BASE.crossbar.bar.mult;
  cb.goal.share = BASE.crossbar.goal.share * sc; cb.bar.share = BASE.crossbar.bar.share * sc; cb.over.share = Math.max(0, 100 - cb.goal.share - cb.bar.share);
  BASE.plinko.forEach((m, i) => { C.plinko.mult[i] = m; });
  const R = clampRtp(rtp.plinko ?? 90.2) / 100, fairR = FAIR.reduce((a, q, i) => a + q * BASE.plinko[i], 0);
  const lo = BASE.plinko.indexOf(Math.min(...BASE.plinko)), hiM = Math.max(...BASE.plinko);
  if (Math.abs(R - fairR) < 0.002) DIST = FAIR.slice();
  else if (R < fairR) { const a = (R - BASE.plinko[lo]) / (fairR - BASE.plinko[lo]); DIST = FAIR.map((q, i) => a * q + (i === lo ? 1 - a : 0)); }
  else { const a = (hiM - R) / (hiM - fairR), edges = BASE.plinko.map(m => (m === hiM ? 1 : 0)), ne = edges.reduce((x, y) => x + y, 0); DIST = FAIR.map((q, i) => a * q + (1 - a) * edges[i] / ne); }
  PLINKO_RTP = plinkoRtpOf(C.plinko.mult);
  C.evolution.rtp = clampRtp(rtp.evolution ?? 90) / 100;
  C.targetRtp = clampRtp(rtp.upgrade ?? rtp.evolution ?? 90) / 100;
  C.antiDrain.from = +anti.from || BASE.antiDrain.from;
  C.antiDrain.full = Math.max(C.antiDrain.from * 2, BASE.antiDrain.full);
  C.antiDrain.cut = (anti.cut ?? 5) / 100;
}

// ---- Outcome-first round resolution ----
// Every mini-game asks this ONE function for its result before it animates anything: the number
// is decided first, from the exact same honest chances the Payouts panel shows, and the component
// only has to pick how to *show* that result. It's declared async on purpose — a real backend can
// later replace the body with a single `fetch('/api/game/play', ...)` call and nothing in the
// three games below has to change.
// gameId: "penalty" (params: { zone, factor }) | "crossbar" (params: { factor }) | "plinko" (params: {}).
export async function resolveGameRound(gameId, betAmount, params = {}) {
  const factor = params.factor ?? 1;
  if (gameId === "penalty") {
    const { zone } = params;
    const scored = Math.random() < penaltyChance(zone, factor);
    const mult = scored ? C.penalty.zones[zone].mult : 0;
    return { zone, scored, mult, payout: Math.round(betAmount * mult) };
  }
  if (gameId === "crossbar") {
    const Z = crossbarZones(factor), r = Math.random() * 100;
    const zone = r < Z.goal[1] ? "goal" : r < Z.bar[1] ? "bar" : "over";
    const mult = crossbarMult(zone);
    return { zone, mult, payout: Math.round(betAmount * mult) };
  }
  if (gameId === "plinko") {
    const path = plinkoPath(), pocket = path.reduce((a, b) => a + b, 0), mult = C.plinko.mult[pocket];
    return { pocket, path, mult, payout: Math.round(betAmount * mult) };
  }
  if (gameId === "upgrade") {
    const chance = Math.max(0, Math.min(1, params.chance ?? 0));
    const success = Math.random() < chance;
    return { success, chance };
  }
  throw new Error(`resolveGameRound: unknown game "${gameId}"`);
}

// Monte Carlo check for the Admin panel: plays n rounds with the same draws the games use
// (no anti-drain) and returns the measured return, stake 1 per round.
export function simulateRtp(game, n = 200000) {
  let paid = 0;
  if (game === "penalty") {
    const zs = Object.values(C.penalty.zones);
    for (let i = 0; i < n; i++) { const z = zs[i % zs.length]; if (Math.random() < z.chance) paid += z.mult; }
  } else if (game === "crossbar") {
    const Z = crossbarZones(1);
    for (let i = 0; i < n; i++) { const v = Math.random() * 100, zone = v < Z.goal[1] ? "goal" : v < Z.bar[1] ? "bar" : "over"; paid += crossbarMult(zone); }
  } else if (game === "plinko") {
    for (let i = 0; i < n; i++) { const k = plinkoPath().reduce((a, b) => a + b, 0); paid += C.plinko.mult[k]; }
  } else if (game === "evolution") {
    const targets = [1.2, 1.5, 2, 3, 5, 10];
    for (let i = 0; i < n; i++) { const t = targets[i % targets.length]; if (drawWhistle() >= t) paid += t; }
  }
  return paid / n;
}
