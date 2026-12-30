import { describe, it, expect } from "vitest";
import * as D from "../src/draft.js";
import * as O from "../src/odds.js";

describe("draft config", () => {
  it("falls back to default rewards when the admin config is empty or partial (no NaN coins)", () => {
    D.applyDraftConfig({});
    D.REWARDS.forEach(r => expect(Number.isFinite(r.coins)).toBe(true));
    D.applyDraftConfig({ rewards: [1, 2] });
    expect(D.REWARDS.map(r => r.coins).every(Number.isFinite)).toBe(true);
    expect(D.REWARDS[0].coins).toBe(1);
    expect(D.REWARDS[4].coins).toBe(D.DRAFT_DEFAULTS.rewards[4]);
    D.applyDraftConfig(D.DRAFT_DEFAULTS);
  });
  it("win chance is a probability and rises with team rating", () => {
    const lo = D.winChance(80, 20, 0), hi = D.winChance(92, 33, 0);
    expect(lo).toBeGreaterThanOrEqual(0); expect(hi).toBeLessThanOrEqual(1);
    expect(hi).toBeGreaterThan(lo);
  });
  it("simulateMatch never yields a draw", () => {
    for (let i = 0; i < 300; i++) { const r = D.simulateMatch(85, 25, 1); expect(typeof r.win).toBe("boolean"); if (!r.pens) expect(r.us).not.toBe(r.them); }
  });
  it("momentChance stays inside 10–90%", () => {
    for (const e of [-100, 0, 100]) for (const o of [...D.ATTACK_OPTS, ...D.DEFENSE_OPTS]) { const p = D.momentChance(o, e, true); expect(p).toBeGreaterThanOrEqual(0.1); expect(p).toBeLessThanOrEqual(0.9); }
  });
  it("pickScorer never returns undefined", () => {
    expect(D.pickScorer([{ pos: "GK" }, { pos: "GK" }])).toBeTruthy();
  });
});

describe("pack odds", () => {
  const ids = Object.keys(O.SLOTS);
  it("every slot's weights are positive and sum to 100", () => {
    for (const id of ids) O.SLOTS[id].forEach((s, i) => {
      const t = Object.values(s).reduce((a, b) => a + b, 0);
      expect(t, `${id}[${i}]`).toBeCloseTo(100, 6);
      Object.values(s).forEach(w => expect(w).toBeGreaterThan(0));
    });
  });
  it("every pack opens real cards with unique ids inside the pack", () => {
    for (const id of ids) for (let n = 0; n < 15; n++) {
      const cards = O.openPack(id);
      expect(cards.length, id).toBe(O.SLOTS[id].length);
      cards.forEach(c => { expect(c, id).toBeTruthy(); expect(c.rating).toBeGreaterThan(0); expect(c.uid).toBeTruthy(); });
      expect(new Set(cards.map(c => c.pid)).size, id).toBe(cards.length);
    }
  });
  it("packOdds percentages are within 0..100 and fmtPct renders them", () => {
    for (const id of ids) O.packOdds(id).forEach(([, v]) => { expect(v).toBeGreaterThan(0); expect(v).toBeLessThanOrEqual(100 + 1e-9); expect(O.fmtPct(v)).toMatch(/^\d+(\.\d+)?%$/); });
  });
  it("sellValue is positive, finite and monotonic in rating within a tier", () => {
    const pool = O.poolNow();
    pool.forEach(p => { const v = O.sellValue(p); expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThan(0); });
    const g = pool.filter(p => p.tier === "gold" && !p.rare).sort((a, b) => a.rating - b.rating);
    for (let i = 1; i < g.length; i++) expect(O.sellValue(g[i])).toBeGreaterThanOrEqual(O.sellValue(g[i - 1]));
  });
  it("weekly featured stays stable within a week", () => {
    const t = Date.UTC(2026, 5, 3, 12);
    expect(O.weeklyFeatured(t).map(p => p.pid)).toEqual(O.weeklyFeatured(t + 3600e3).map(p => p.pid));
    expect(O.weekEndsAt(t)).toBeGreaterThan(t);
  });
});
