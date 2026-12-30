// Football Draft: pay the entry, pick a formation, a captain, then 1 of 5 cards for each
// slot, and play a 4-match knockout. Everything is demo coins; odds below are the real
// ones the simulation uses.
import { realLike } from "./odds.js";
import { FORMATIONS, FITS_FOR, teamRating, chemistry } from "./sbc.js";

// Mutable (Admin panel's Draft Control tab can change these in place — see applyDraftConfig).
export let DRAFT_COST = 150000;
const BASE_COST = 150000;
export const DRAFT_FORMATIONS = ["4-3-3", "4-2-3-1", "4-1-2-1-2", "4-4-2", "3-5-2"];
export const ROUNDS = [
  { id: "r16", label: "Round of 16", short: "R16", opp: 83 },
  { id: "qf", label: "Quarter-final", short: "QF", opp: 86 },
  { id: "sf", label: "Semi-final", short: "SF", opp: 88 },
  { id: "f", label: "Final", short: "Final", opp: 90 },
];
// Rewards by number of wins (0–4). Packs go to the club as unopened packs.
export const REWARDS = [
  { coins: 30000, packs: ["gold-rare"], label: "Consolation Gold Pack" },
  { coins: 80000, packs: ["premium-gold"], label: "Premium Gold Pack" },
  { coins: 160000, packs: ["sbc-mega"], label: "Mega Pack" },
  { coins: 250000, packs: ["sbc-rarepack", "sbc-mega"], label: "Rare Players Pack + Mega Pack" },
  { coins: 400000, packs: ["season-stars", "season-stars"], label: "2x Ultimate Season Stars", trophy: true },
];
const BASE_REWARD_COINS = REWARDS.map(r => r.coins);
// 0.7–1.1: scales effective team strength before it's compared to the round's opponent
// rating, so it reads as a difficulty / win-probability dial rather than a hidden coin flip.
let WIN_MOD = 1;
// Admin panel's Draft Control tab (live.js's applyLive calls this on every save).
export function applyDraftConfig(cfg = {}) {
  const num = (v, d) => { const n = v == null || v === "" ? NaN : +v; return Number.isFinite(n) ? Math.max(0, n) : d; };
  DRAFT_COST = num(cfg.cost, BASE_COST);
  REWARDS.forEach((r, i) => { r.coins = num(cfg.rewards?.[i], BASE_REWARD_COINS[i]); });
  WIN_MOD = Math.min(1.1, Math.max(0.7, (+cfg.winMod || 100) / 100));
}
export const DRAFT_DEFAULTS = { cost: BASE_COST, rewards: BASE_REWARD_COINS, winMod: 100 };

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const card = (tier, min, max, poss, extra = {}) => realLike(min, max, poss, { ...extra, tier });

export const formationChoices = () => shuffle(DRAFT_FORMATIONS);

// Five captains, 94–97, Legends and Season Stars, on positions the formation uses.
// Nobody is offered twice, in this list or against players already drafted elsewhere.
export function captainChoices(formation, exclude = new Set()) {
  const poss = [...new Set(FORMATIONS[formation].slots.map(s => FITS_FOR(s.pos)).flat())];
  const seen = new Set(exclude), out = [];
  for (let i = 0; i < 5; i++) { const p = card(i % 2 ? "star" : "legend", 94, 97, poss, { rare: true, exclude: seen }); out.push(p); if (p.pid) seen.add(p.pid); }
  return out;
}
// Captain goes into the first free slot that fits him.
export const captainSlot = (formation, p) => FORMATIONS[formation].slots.find(s => FITS_FOR(s.pos).includes(p.pos))?.id;

// Five cards for one slot: mostly gold 76–86 on the slot's positions, sometimes a Season
// Star 86–91 (1 in 3 picks) or a Legend 89–93 (1 in 12). Nobody is offered twice, in this
// list or against players already drafted into the captain/other slots/bench.
export function slotChoices(formation, slotId, exclude = new Set()) {
  const s = FORMATIONS[formation].slots.find(x => x.id === slotId), poss = FITS_FOR(s.pos);
  const seen = new Set(exclude);
  const draw = (tier, min, max) => { const p = card(tier, min, max, poss, { rare: Math.random() < 0.6 || tier !== "gold", exclude: seen }); if (p.pid) seen.add(p.pid); return p; };
  const out = Array.from({ length: 5 }, () => draw("gold", 76, 86));
  if (Math.random() < 1 / 3) out[Math.floor(Math.random() * 5)] = draw("star", 86, 91);
  if (Math.random() < 1 / 12) out[Math.floor(Math.random() * 5)] = draw("legend", 89, 93);
  return out.sort((a, b) => b.rating - a.rating);
}

export function squadStats(formation, squad) {
  const list = Object.values(squad).filter(Boolean), chem = chemistry(formation, squad);
  return { ovr: teamRating(list), chem: chem.total, per: chem.per, filled: list.length };
}

// Strength = team rating + up to 4 for full chemistry. Win chance against the round's
// opponent: logistic on the gap, kept between 12% and 85%.
export const strength = (ovr, chem) => ovr + (chem / 33) * 4;
// Pre-match estimate: 3000 simulated matches with the engine below, choosing the
// placed shot and the tackle at every key moment and making the half-time sub.
const cache = new Map();
export function winChance(ovr, chem, round) {
  const e = Math.round(edgeOf(ovr, chem, round) * 10) / 10;
  if (cache.has(e)) return cache.get(e);
  let w = 0;
  for (let n = 0; n < 3000; n++) {
    let us = 0, them = 0;
    for (let m = 1; m <= 90; m++) { if (Math.random() < goalRate(e, "us", m > 45)) us++; if (Math.random() < goalRate(e, "them")) them++; }
    const att = () => { if (Math.random() < momentChance(ATTACK_OPTS[0], e)) us++; else if (Math.random() < ATTACK_OPTS[0].counter) them++; };
    att();
    if (Math.random() >= momentChance(DEFENSE_OPTS[0], e)) them++;
    if (Math.random() < 0.5) att(); else if (Math.random() >= momentChance(DEFENSE_OPTS[0], e)) them++;
    if (us > them || (us === them && Math.random() < 0.617)) w++;
  }
  cache.set(e, w / 3000); return w / 3000;
}

// ---- bench -----------------------------------------------------------------------
export const BENCH = ["B1", "B2", "B3"];
const BENCH_POS = ["ST", "LW", "RW", "CAM", "CM", "CDM", "CB", "LB", "RB"];
export function benchChoices(exclude = new Set()) {
  const seen = new Set(exclude);
  const draw = (tier, min, max) => { const p = card(tier, min, max, BENCH_POS, { rare: Math.random() < 0.6 || tier !== "gold", exclude: seen }); if (p.pid) seen.add(p.pid); return p; };
  const out = Array.from({ length: 5 }, () => draw("gold", 78, 87));
  if (Math.random() < 1 / 3) out[Math.floor(Math.random() * 5)] = draw("star", 86, 90);
  return out.sort((a, b) => b.rating - a.rating);
}

// ---- interactive match --------------------------------------------------------------
// The engine is a sum of small chances, all listed here:
// - background goals: each side scores about once per 90' on average, scaled by
//   exp(±edge/10) where edge = strength − opponent rating; a half-time sub multiplies
//   your second-half rate by 1.15 ("+15% attack");
// - key moments (1 attack, 1 defence, then one more of either, 50/50): your choice sets the chance below, shifted by
//   edge/30 (at most ±15 points); no answer in 6 s plays the safest option at −10;
// - a draw after 90' goes to one deciding penalty that you take yourself.
export const edgeOf = (ovr, chem, round) => strength(ovr, chem) * WIN_MOD - ROUNDS[round].opp;
const adj = e => Math.max(-0.15, Math.min(0.15, e / 30));
export const ATTACK_OPTS = [
  { id: "placed", label: "Placed shot into the corner", hint: "Best chance · a miss gives a 15% counter-attack goal", p: 0.45, counter: 0.15 },
  { id: "power", label: "Power shot into the top corner", hint: "Lower chance · a goal lifts your attack +10% for the rest of the match", p: 0.32, boost: 0.1 },
  { id: "pass", label: "Square it for an open goal", hint: "Middle chance · no risk", p: 0.4 },
];
export const DEFENSE_OPTS = [
  { id: "tackle", label: "Hard sliding tackle", hint: "Strong, but a miss leaves the goal open", p: 0.6 },
  { id: "keeper", label: "Keeper rushes out", hint: "Safer, depends on his reach", p: 0.55 },
];
export const momentChance = (opt, edge, late = false) => Math.max(0.1, Math.min(0.9, opt.p + adj(edge) - (late ? 0.1 : 0)));
export function matchPlan(round) {
  const a1 = 26 + Math.floor(Math.random() * 14), d1 = 52 + Math.floor(Math.random() * 18), x = 76 + Math.floor(Math.random() * 11);
  return [{ m: a1, kind: "attack" }, { m: d1, kind: "defense" }, { m: x, kind: Math.random() < 0.5 ? "attack" : "defense" }];
}
export const goalRate = (edge, side, sub, boost = 0) => (1 / 90) * Math.exp((side === "us" ? 1 : -1) * edge / 10) * (side === "us" ? (sub ? 1.15 : 1) * (1 + boost) : 1);
export const ATTACK_WEIGHT = { ST: 6, LW: 4, RW: 4, CAM: 3, CM: 2, CDM: 1, LB: 0.5, RB: 0.5, CB: 0.4, GK: 0 };
export function pickScorer(list) { const w = list.map(p => ATTACK_WEIGHT[p.pos] ?? 1), t = w.reduce((a, b) => a + b, 0); let r = Math.random() * t; for (let i = 0; i < list.length; i++) { r -= w[i]; if (r <= 0) return list[i]; } return list[0]; }
// Deciding penalty: the keeper picks a side at random. Guess wrong → 80% goal; right → 25%.
export const penaltyGoal = (zone, keeper) => Math.random() < (zone === keeper ? 0.25 : 0.8);
const OPP_NAMES = ["Harbor City", "Northvale", "Costa Azul", "Atletico Lumen", "Union Sterling", "Dynamo Kestrel", "Sporting Ardea", "Olympia Rhein"];
export const opponentName = round => OPP_NAMES[(round * 3 + Math.floor(Math.random() * 2)) % OPP_NAMES.length];

// Instant match result for players who'd rather skip the interactive knockout — same model
// as winChance's own internal simulation (same goal rates, same fixed key-moment picks:
// placed shot, hard tackle), so a simulated result stays consistent with the win% already
// shown before kickoff, it is just not played out move by move.
export function simulateMatch(ovr, chem, round) {
  const e = edgeOf(ovr, chem, round);
  let us = 0, them = 0;
  for (let m = 1; m <= 90; m++) { if (Math.random() < goalRate(e, "us", m > 45)) us++; if (Math.random() < goalRate(e, "them")) them++; }
  const att = () => { if (Math.random() < momentChance(ATTACK_OPTS[0], e)) us++; else if (Math.random() < ATTACK_OPTS[0].counter) them++; };
  att();
  if (Math.random() >= momentChance(DEFENSE_OPTS[0], e)) them++;
  if (Math.random() < 0.5) att(); else if (Math.random() >= momentChance(DEFENSE_OPTS[0], e)) them++;
  let pens = false, win;
  if (us === them) { pens = true; win = Math.random() < 0.617; if (win) us++; } else win = us > them;
  return { win, us, them, pens };
}
