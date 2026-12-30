import { describe, it, expect, beforeEach } from "vitest";
import "./setup.js";
import * as E from "../src/arcadeEconomy.js";
import * as bank from "../src/bank.js";
import { RANK_TIERS, registerTurnover, getRankProgress, claimRankRewards } from "../src/ranks.js";

describe("arcade economy", () => {
  it("RTPs after the app's startup config (initLive -> applyArcade) are close to the advertised ~90%", () => {
    E.applyArcade({ penalty: 90, crossbar: 90, plinko: 90.2, evolution: 90, upgrade: 90 });
    for (const g of ["penalty", "crossbar", "plinko", "evolution"]) {
      const r = E.rtpOf(g);
      expect(r, g).toBeGreaterThan(0.8);
      expect(r, g).toBeLessThan(0.95);
    }
  });
  it("plinko pocket chances form a probability distribution", () => {
    const sum = Array.from({ length: 9 }, (_, k) => E.plinkoChance(k)).reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 9);
  });
  it("crossbar zones cover exactly 0..100 at any factor", () => {
    for (const f of [0, 0.5, 1]) {
      const z = E.crossbarZones(f);
      expect(z.goal[0]).toBe(0);
      expect(z.bar[0]).toBe(z.goal[1]);
      expect(z.over[0]).toBe(z.bar[1]);
      expect(z.over[1]).toBe(100);
      expect(z.bar[1]).toBeLessThanOrEqual(100);
    }
  });
  it("penaltyZone maps goal-mouth coordinates", () => {
    expect(E.penaltyZone(0.5, 0.5)).toBe("center");
    expect(E.penaltyZone(0.05, 0.1)).toBe("top");
    expect(E.penaltyZone(0.95, 0.9)).toBe("low");
  });
  it("jackpotFactor eases from 1 down to 0.95 and never leaves that range", () => {
    expect(E.jackpotFactor(0)).toBe(1);
    expect(E.jackpotFactor(NaN)).toBe(1);
    expect(E.jackpotFactor(10_000_000)).toBeCloseTo(0.95, 9);
    expect(E.jackpotFactor(750_000)).toBeLessThan(1);
  });
  it("drawWhistle never returns below x1 or above the cap", () => {
    for (let i = 0; i < 5000; i++) { const w = E.drawWhistle(); expect(w).toBeGreaterThanOrEqual(1); expect(w).toBeLessThanOrEqual(50); }
  });
  it("applyArcade keeps every game inside the RTP slider range and shown chances valid", () => {
    for (const v of [0, 50, 75, 98, 200]) {
      E.applyArcade({ penalty: v, crossbar: v, plinko: v, evolution: v, upgrade: v });
      const sum = Array.from({ length: 9 }, (_, k) => E.plinkoChance(k)).reduce((a, b) => a + b, 0);
      expect(sum, `plinko sum @${v}`).toBeCloseTo(1, 6);
      for (let k = 0; k < 9; k++) expect(E.plinkoChance(k)).toBeGreaterThanOrEqual(-1e-12);
      const z = E.crossbarZones(1);
      expect(z.over[1] - z.over[0], `crossbar over @${v}`).toBeGreaterThanOrEqual(0);
      for (const g of ["penalty", "crossbar", "plinko", "evolution"]) {
        const r = E.rtpOf(g);
        expect(r, `${g}@${v}`).toBeGreaterThan(0.7);
        expect(r, `${g}@${v}`).toBeLessThan(1);
      }
    }
    E.applyArcade({});
  });
  it("simulated RTP matches the displayed RTP", () => {
    E.applyArcade({});
    for (const g of ["penalty", "crossbar", "plinko"]) expect(E.simulateRtp(g, 200000)).toBeCloseTo(E.rtpOf(g), 1);
  });
});

describe("prize pool bank", () => {
  beforeEach(() => localStorage.clear());
  it("maxStake keeps the pool above the reserve after a top win", () => {
    for (const g of ["penalty", "crossbar", "plinko"]) {
      const b = bank.readBank(), s = bank.maxStake(g, b);
      expect(s * (bank.topMult(g) - 1)).toBeLessThanOrEqual(bank.free(b));
    }
  });
  it("settle: a lost stake feeds the pool by rate, a win drains it", () => {
    const p0 = bank.readBank().pool;
    expect(bank.settle(1000, 0).pool).toBe(p0 + 850);
    expect(bank.settle(1000, 3000).pool).toBe(p0 + 850 - 2000);
  });
  it("evoCap stays within [1.01, cap] even with an empty pool or zero stake", () => {
    bank.setBank({ pool: 0 });
    expect(bank.evoCap(0)).toBeGreaterThanOrEqual(1.01);
    expect(bank.evoCap(100)).toBe(1.01);
  });
});

describe("rank ladder (local fallback)", () => {
  beforeEach(() => localStorage.clear());
  it("reward is 1% of threshold for every tier and tiers ascend", () => {
    RANK_TIERS.forEach((t, i) => { expect(t.reward).toBe(t.threshold / 100); if (i) expect(t.threshold).toBeGreaterThan(RANK_TIERS[i - 1].threshold); });
  });
  it("ignores bad amounts, ranks up and pays each tier exactly once", async () => {
    await registerTurnover("x", -5); await registerTurnover("x", NaN);
    expect((await getRankProgress()).turnover).toBe(0);
    await registerTurnover("shop", 5_000_000);
    const st = await getRankProgress();
    expect(st.currentRank).toBe("Silver");
    const first = await claimRankRewards();
    expect(first.totalPaid).toBe(60000);
    expect((await claimRankRewards()).totalPaid).toBe(0);
  });
});
