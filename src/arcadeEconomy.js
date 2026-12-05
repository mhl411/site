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
      goal: { label: "Into the net", share: 45, mult: 1 },          // green zone returns the stake
      bar: { label: "Crossbar", share: 8.5, mult: 4.5, jackpot: true },
      over: { label: "Over the bar", share: 46.5, mult: 0 },
    },
  },

  // 8 rows, fair 50/50 bounce on every peg, 9 pockets edge -> centre -> edge.
  // The brief asked for [7.5, 2.8, 1.4, 0.5, 0.2, ...]; with a binomial drop that returns only 81.3%,
  // so the two pockets next to the centre are 0.7 instead of 0.5, which gives 90.1%.
  plinko: { rows: 8, mult: [7.5, 2.8, 1.4, 0.7, 0.2, 0.7, 1.4, 2.8, 7.5] },

  // Evolution Rush: the multiplier climbs until the referee's whistle (offside).
  // 10% of rounds are whistled at once (x1.00-x1.05). The rest draw the whistle point from
  // 1 / (1 - r): the chance to still be running at xM is then 0.90 / M, so locking in at any
  // target returns 90% of stakes over many rounds. (0.90 / (1 - r) on top of the 10% instant
  // whistle would return only 81%, so the numerator is 1.)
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
export const plinkoChance = k => binom(C.plinko.rows, k);
export const PLINKO_RTP = C.plinko.mult.reduce((a, m, k) => a + m * plinkoChance(k), 0);


// ---- Evolution Rush ----
// The whistle point for one round, rounded down to 0.01.
export function drawWhistle() {
  const E = C.evolution;
  const m = Math.random() < E.instant ? 1 + Math.random() * (E.instantMax - 1) : Math.min(E.cap, Math.max(1.01, 1 / (1 - Math.random())));
  return Math.floor(m * 100) / 100;
}
// Chance that a round is still running at multiplier m (what a lock-in target at m wins).
export const evoReach = m => (m <= 1 ? 1 : m > C.evolution.cap ? 0 : (1 - C.evolution.instant) / Math.max(1, m) + (m < C.evolution.instantMax ? C.evolution.instant * (C.evolution.instantMax - m) / (C.evolution.instantMax - 1) : 0));
// Multiplier after t seconds of a round: a slow start (t^2) that turns into steady exponential growth.
export const evoAt = t => { const { c, T } = C.evolution.curve; return Math.exp(c * (t * t) / (t + T)); };
