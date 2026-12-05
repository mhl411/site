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

  // Ball under one of n cups; a pure guess wins 1/n.
  shuffle: { modes: { 3: 2.7, 5: 4.5 } },

  // The meter overheats (ball into the stands) at a point drawn before each round.
  // Bands give the overheat power B: the ball still counts while power < B.
  power: {
    min: 50,                // under this the keeper holds the shot
    maxMult: 4.8,
    overheat: [
      { chance: 0.25, from: 65, to: 85 },
      { chance: 0.5, from: 86, to: 96 },
      { chance: 0.25, from: 98, to: 100, jackpot: true }, // meter reaches 97-99
    ],
  },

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

// ---- Power Shot ----
const bands = (f = 1) => {
  const [lo, mid, top] = C.power.overheat, lost = top.chance * (1 - f);
  return [lo, { ...mid, chance: mid.chance + lost }, { ...top, chance: top.chance - lost }];
};
// Draws the overheat point for a round.
export const drawOverheat = (f = 1) => {
  let r = Math.random();
  for (const b of bands(f)) {
    if (r < b.chance) return b.from + Math.floor(Math.random() * (b.to - b.from + 1));
    r -= b.chance;
  }
  return 100;
};
// Chance that the meter is still alive when the needle shows power p (i.e. overheat point > p).
export const powerSurvive = (p, f = 1) => bands(f).reduce((a, b) => {
  const n = b.to - b.from + 1, above = Math.max(0, Math.min(n, b.to - p));
  return a + b.chance * (above / n);
}, 0);
// Multiplier for a shot released at power p. From 65 it pays 90% / survival chance (capped at x4.80),
// so no target beats the 90% return; 50-64 ramps up from x0.5.
export const psMult = p => {
  const { min, maxMult } = C.power;
  if (p < min || p >= 100) return 0;
  if (p < 65) return +(0.5 + (0.4 * (p - min)) / 15).toFixed(2);
  return +Math.min(maxMult, C.targetRtp / powerSurvive(p)).toFixed(2);
};
