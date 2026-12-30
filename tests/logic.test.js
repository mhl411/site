import { describe, it, expect } from "vitest";
import { teamRating, chemistry, FORMATIONS, fits, marketPrice } from "../src/sbc.js";
import { autoSquad, FORMATION, BENCH_SIZE, arcadeResult, placeInSbc, addSold, spendRecovery, recoveryLeft } from "../src/club.js";
import { rewardFor } from "../src/bracket.js";
import * as Ord from "../src/orders.js";
import { registerActivityTurnover, xpOf, seasonOf } from "../src/cup.js";
import { poolNow } from "../src/odds.js";

const pool = () => poolNow().slice(0, 80).map((p, i) => ({ ...p, uid: "u" + i }));

describe("squad rating / chemistry", () => {
  it("teamRating handles empty and holes", () => {
    expect(teamRating([])).toBe(0);
    expect(teamRating([null, { rating: 80 }])).toBe(80);
  });
  it("chemistry per player is 0..3 and total <= max for every formation", () => {
    const players = pool();
    for (const f of Object.keys(FORMATIONS)) {
      const squad = Object.fromEntries(FORMATIONS[f].slots.map((s, i) => [s.id, players[i]]));
      const c = chemistry(f, squad);
      Object.values(c.per).forEach(v => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(3); });
      expect(c.total).toBeLessThanOrEqual(c.max);
    }
  });
  it("marketPrice is positive", () => pool().forEach(p => expect(marketPrice(p)).toBeGreaterThan(0)));
});

describe("club", () => {
  it("autoSquad fills 11 slots without duplicates and a bench of up to 7", () => {
    const { lineup, bench } = autoSquad(pool());
    const ids = [...Object.values(lineup), ...bench];
    expect(Object.keys(lineup).length).toBe(FORMATIONS[FORMATION].slots.length);
    expect(bench.length).toBe(BENCH_SIZE);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("autoSquad copes with a tiny club", () => {
    const { lineup, bench } = autoSquad(pool().slice(0, 3));
    expect(Object.keys(lineup).length).toBe(3); expect(bench.length).toBe(0);
  });
  it("arcadeResult", () => { expect(arcadeResult(10, 20)).toBe("w"); expect(arcadeResult(10, 10)).toBe("d"); expect(arcadeResult(10, 0)).toBe("l"); });
  it("placeInSbc never puts the same footballer in two slots", () => {
    const ps = pool(), ch = { formation: "4-3-3", bricks: {} };
    const dup = { ...ps[0], uid: "dup" };
    const r = placeInSbc(ch, {}, [ps[0], dup], [ps[0], dup]);
    expect(r.placed.length).toBe(1);
  });
  it("quick-sell recovery: 5 per month, spending reduces it", () => {
    const p = pool()[0];
    let s = { recovery: addSold({}, [p]) };
    expect(recoveryLeft(s)).toBe(5);
    s = { recovery: spendRecovery(s, p.uid) };
    expect(recoveryLeft(s)).toBe(4);
  });
});

describe("bracket rewards", () => {
  it("pays by mistake count", () => {
    expect([0, 1, 2, 3, 4, 15].map(rewardFor)).toEqual([1000000, 500000, 100000, 100000, 0, 0]);
  });
});

describe("orders", () => {
  const o = { created: 1000, mode: "instant" };
  it("timer progresses and completes", () => {
    expect(Ord.statusOf(o, 1000)).toBe("pending");
    expect(Ord.isDone(o, 1000 + 5000)).toBe(true);
    expect(Ord.progress(o, 1e12)).toBe(1);
  });
  it("admin status overrides the timer; cancelled is never done", () => {
    expect(Ord.isDone({ ...o, status: "cancelled" }, 1e12)).toBe(false);
    expect(Ord.statusOf({ ...o, status: "error" }, 1e12)).toBe("error");
    expect(Ord.progress({ ...o, status: "cancelled" })).toBe(0);
  });
  it("unknown mode falls back to instant", () => expect(Ord.isDone({ created: 0, mode: "weird" }, 1e6)).toBe(true));
  it("order ids look right", () => expect(Ord.newOrderId()).toMatch(/^#ORD-\d{5}$/));
});

describe("turnover race", () => {
  it("accumulates, rounds, ignores negatives, unknown source counts as arcade", () => {
    const c0 = registerActivityTurnover(null, 15000, "shop");
    expect(xpOf(c0)).toBe(2);
    const c1 = registerActivityTurnover(c0, -50, "bogus");
    expect(c1.turnover).toBe(15000);
    const c2 = registerActivityTurnover(c1, 10000.4, "bogus");
    expect(c2.by.arcade).toBe(10000);
  });
  it("a record from a finished week is left untouched", () => {
    const old = { season: "old", turnover: 5, by: {} };
    expect(registerActivityTurnover(old, 100, "shop")).toBe(old);
    expect(seasonOf().id).toBeTruthy();
  });
});
