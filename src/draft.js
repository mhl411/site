// Football Draft: pay the entry, pick a formation, a captain, then 1 of 5 cards for each
// slot, and play a 4-match knockout. Everything is demo coins; odds below are the real
// ones the simulation uses.
import { makePlayer, stats } from "./players.js";
import { FORMATIONS, FITS_FOR, teamRating, chemistry } from "./sbc.js";

export const DRAFT_COST = 150000;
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

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const card = (tier, min, max, pos, extra = {}) => { const p = makePlayer(tier, min, max, extra); p.pos = pos; p.stats = stats(pos, p.rating); return p; };

export const formationChoices = () => shuffle(DRAFT_FORMATIONS);

// Five captains, 91–96, Legends and Season Stars, on positions the formation uses.
export function captainChoices(formation) {
  const poss = [...new Set(FORMATIONS[formation].slots.map(s => pick(FITS_FOR(s.pos))))];
  return Array.from({ length: 5 }, (_, i) => card(i % 2 ? "star" : "legend", 91, 96, pick(poss), { rare: true }));
}
// Captain goes into the first free slot that fits him.
export const captainSlot = (formation, p) => FORMATIONS[formation].slots.find(s => FITS_FOR(s.pos).includes(p.pos))?.id;

// Five cards for one slot: mostly gold 76–86 on the slot's positions, sometimes a Season
// Star 86–91 (1 in 3 picks) or a Legend 89–93 (1 in 12).
export function slotChoices(formation, slotId) {
  const s = FORMATIONS[formation].slots.find(x => x.id === slotId), poss = FITS_FOR(s.pos);
  const out = Array.from({ length: 5 }, () => card("gold", 76, 86, pick(poss), { rare: Math.random() < 0.6 }));
  if (Math.random() < 1 / 3) out[Math.floor(Math.random() * 5)] = card("star", 86, 91, pick(poss), { rare: true });
  if (Math.random() < 1 / 12) out[Math.floor(Math.random() * 5)] = card("legend", 89, 93, pick(poss), { rare: true });
  return out.sort((a, b) => b.rating - a.rating);
}

export function squadStats(formation, squad) {
  const list = Object.values(squad).filter(Boolean), chem = chemistry(formation, squad);
  return { ovr: teamRating(list), chem: chem.total, per: chem.per, filled: list.length };
}

// Strength = team rating + up to 4 for full chemistry. Win chance against the round's
// opponent: logistic on the gap, kept between 12% and 85%.
export const strength = (ovr, chem) => ovr + (chem / 33) * 4;
export const winChance = (ovr, chem, round) => Math.min(0.85, Math.max(0.12, 1 / (1 + Math.exp(-(strength(ovr, chem) - ROUNDS[round].opp) / 2.5))));

const ATTACK = { ST: 6, LW: 4, RW: 4, CAM: 3, CM: 2, CDM: 1, LB: 0.5, RB: 0.5, CB: 0.4, GK: 0 };
const scorer = squad => { const ps = Object.values(squad), w = ps.map(p => ATTACK[p.pos] ?? 1), t = w.reduce((a, b) => a + b, 0); let r = Math.random() * t; for (let i = 0; i < ps.length; i++) { r -= w[i]; if (r <= 0) return ps[i]; } return ps[0]; };
const OPP_NAMES = ["Harbor City", "Northvale", "Costa Azul", "Atletico Lumen", "Union Sterling", "Dynamo Kestrel", "Sporting Ardea", "Olympia Rhein"];
export const opponentName = round => OPP_NAMES[(round * 3 + Math.floor(Math.random() * 2)) % OPP_NAMES.length];

// Plays one match: decides the winner first with winChance, then writes a timeline that
// matches it. A draw after 90' goes to penalties.
export function playMatch(squad, ovr, chem, round) {
  const win = Math.random() < winChance(ovr, chem, round);
  let us = Math.floor(Math.random() * 3), them = Math.floor(Math.random() * 3);
  const pens = Math.random() < 0.18;
  if (pens) them = us; else if (win && us <= them) us = them + 1; else if (!win && them <= us) them = us + 1;
  const goals = [...Array(us)].map(() => ({ side: "us" })).concat([...Array(them)].map(() => ({ side: "them" })));
  const minutes = shuffle([...Array(88)].map((_, i) => i + 2)).slice(0, goals.length + 5).sort((a, b) => a - b);
  const mixed = shuffle([...goals, ...Array(5).fill(null).map(() => ({ side: "chance" }))]);
  const events = mixed.map((g, i) => {
    const m = minutes[i];
    if (g.side === "us") { const p = scorer(squad); return { m, kind: "goal-us", text: `GOAL! ${p.first} ${p.name} scores` }; }
    if (g.side === "them") return { m, kind: "goal-them", text: "Goal for the opponent" };
    return { m, kind: "chance", text: pick(["Shot hits the post!", "Great save by the keeper", "Header just wide", "Free kick over the bar", "Last-ditch tackle", "Your keeper saves!"]) };
  });
  if (pens) events.push({ m: 90, kind: "pens", text: win ? "Penalties: you win the shootout!" : "Penalties: lost the shootout" });
  return { win, us, them, pens, events };
}
