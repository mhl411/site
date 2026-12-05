// Squad Challenges: build a squad from your club to the stated requirements, hand the
// cards in and get a reward. Also the shared squad maths (formations, team rating,
// chemistry) used by the pitch.
import { makePlayer, stats, NATIONS, CLUBS } from "./players.js";

// ---- formations -------------------------------------------------------------------
// x / y in % of the pitch (portrait, 3:4). `pos` is the natural position the slot wants.
export const FORMATIONS = {
  "4-3-3": {
    label: "4-3-3",
    slots: [
      { id: "LW", pos: "LW", x: 17, y: 17 }, { id: "ST", pos: "ST", x: 50, y: 12 }, { id: "RW", pos: "RW", x: 83, y: 17 },
      { id: "LCM", pos: "CM", x: 24, y: 44 }, { id: "CM", pos: "CM", x: 50, y: 49 }, { id: "RCM", pos: "CM", x: 76, y: 44 },
      { id: "LB", pos: "LB", x: 12, y: 70 }, { id: "LCB", pos: "CB", x: 37, y: 73 }, { id: "RCB", pos: "CB", x: 63, y: 73 }, { id: "RB", pos: "RB", x: 88, y: 70 },
      { id: "GK", pos: "GK", x: 50, y: 90 },
    ],
    links: [["GK", "LCB"], ["GK", "RCB"], ["LB", "LCB"], ["LCB", "RCB"], ["RCB", "RB"], ["LB", "LCM"], ["LB", "LW"], ["RB", "RCM"], ["RB", "RW"],
      ["LCB", "LCM"], ["RCB", "RCM"], ["LCM", "CM"], ["CM", "RCM"], ["LCM", "LW"], ["RCM", "RW"], ["CM", "ST"], ["LW", "ST"], ["RW", "ST"]],
  },
  "five": {
    label: "Five-a-side",
    slots: [
      { id: "ST", pos: "ST", x: 50, y: 16 },
      { id: "LCM", pos: "CM", x: 25, y: 42 }, { id: "RCM", pos: "CM", x: 75, y: 42 },
      { id: "CB", pos: "CB", x: 50, y: 66 }, { id: "GK", pos: "GK", x: 50, y: 89 },
    ],
    links: [["GK", "CB"], ["CB", "LCM"], ["CB", "RCM"], ["LCM", "RCM"], ["LCM", "ST"], ["RCM", "ST"]],
  },
};

// Natural positions a slot accepts without losing chemistry.
const FITS = { GK: ["GK"], LB: ["LB"], RB: ["RB"], CB: ["CB"], CM: ["CM", "CDM", "CAM"], LW: ["LW"], RW: ["RW"], ST: ["ST"] };
export const fits = (slotPos, p) => !!p && FITS[slotPos].includes(p.pos);

// Team rating: the average, plus a bonus for players above the average (each player's
// rating above the average is added once more), rounded down.
export function teamRating(players) {
  const r = players.filter(Boolean).map(p => p.rating);
  if (!r.length) return 0;
  const sum = r.reduce((a, b) => a + b, 0), avg = sum / r.length;
  const excess = r.reduce((a, x) => a + Math.max(0, x - avg), 0);
  return Math.floor((sum + excess) / r.length);
}

// Chemistry, 0–3 per player:
//   off position → 0; on position → 1, +1 for a linked neighbour from the same club,
//   +1 for a linked neighbour of the same nation, +1 more for two or more such links;
//   Legends add +1. Capped at 3. Team total is the sum (33 for a full 4-3-3).
export function chemistry(formation, squad) {
  const F = FORMATIONS[formation], per = {};
  const nb = id => F.links.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])).map(x => squad[x]).filter(Boolean);
  for (const s of F.slots) {
    const p = squad[s.id];
    if (!p || !fits(s.pos, p)) { per[s.id] = 0; continue; }
    const near = nb(s.id), club = near.filter(q => q.club === p.club).length, nation = near.filter(q => q.nation === p.nation).length;
    per[s.id] = Math.min(3, 1 + (club ? 1 : 0) + (nation ? 1 : 0) + (club + nation >= 3 ? 1 : 0) + (p.tier === "legend" ? 1 : 0));
  }
  return { per, total: Object.values(per).reduce((a, b) => a + b, 0), max: F.slots.length * 3 };
}

// Link colour between two neighbours: club or nation shared → strong.
export const linkStrength = (a, b) => (!a || !b ? 0 : a.club === b.club && a.nation === b.nation ? 3 : a.club === b.club || a.nation === b.nation ? 2 : 1);

// ---- market (demo coins) --------------------------------------------------------------
// Price of a card on the demo market: grows ~32% per rating point, more for rarer tiers.
export function marketPrice(p) {
  const mult = p.tier === "legend" ? 20 : p.tier === "star" ? 5 : p.tier === "gold" ? (p.rare ? 1.6 : 1) : p.tier === "silver" ? 0.3 : 0.15;
  const v = 600 * Math.pow(1.32, p.rating - 75) * mult;
  const step = v >= 1e6 ? 10000 : v >= 1e5 ? 1000 : 100;
  return Math.max(200, Math.round(v / step) * step);
}
export const BANDS = [
  { id: "gold", label: "Gold 77–80", tier: "gold", min: 77, max: 80, rare: false },
  { id: "rare", label: "Rare 81–84", tier: "gold", min: 81, max: 84, rare: true },
  { id: "rare85", label: "Rare 85–88", tier: "gold", min: 85, max: 88, rare: true },
  { id: "star", label: "Season Star 86–90", tier: "star", min: 86, max: 90, rare: true },
];
// Market offers for one slot: six cards of the slot's position in the chosen band. Two of
// them share a club or nation with the slot's neighbours, so chemistry can be built.
export function marketOffers(formation, slotId, squad, bandId, seed = 0) {
  const F = FORMATIONS[formation], slot = F.slots.find(s => s.id === slotId), band = BANDS.find(b => b.id === bandId);
  const near = F.links.flatMap(([a, b]) => (a === slotId ? [b] : b === slotId ? [a] : [])).map(x => squad[x]).filter(Boolean);
  const pos = slot.pos === "CM" ? "CM" : slot.pos;
  return Array.from({ length: 6 }, (_, i) => {
    const p = makePlayer(band.tier, band.min, band.max, { rare: band.rare });
    const ref = near[i % Math.max(1, near.length)];
    const nation = i === 0 && ref ? ref.nation : i === 1 && ref ? NATIONS.find(n => n.id === ref.nation)?.id : p.nation;
    const club = i === 0 && ref ? ref.club : i === 2 && ref ? ref.club : p.club;
    const q = { ...p, pos, nation: nation || p.nation, club: club || p.club, stats: stats(pos, p.rating), bought: true, clubOnly: true };
    return { ...q, price: marketPrice(q) };
  }).sort((a, b) => a.price - b.price);
}

// ---- challenges -----------------------------------------------------------------------
const count = (sq, f) => Object.values(sq).filter(Boolean).filter(f).length;
const topNation = sq => { const c = {}; for (const p of Object.values(sq).filter(Boolean)) c[p.nation] = (c[p.nation] || 0) + 1; return Math.max(0, ...Object.values(c)); };

export const CHALLENGES = [
  {
    id: "gold-start", level: "Starter", name: "Gold Start", formation: "five", perAccount: 1, refreshH: 24, accent: "#fbbf24",
    blurb: "A quick five-player squad for new managers.",
    reward: { kind: "pack", pack: "sbc-rare", coins: 50000, label: "Rare 84+ Player Pack + 50K coins" },
    req: [
      { id: "n", label: "Players in squad: 5", test: (sq) => ({ v: count(sq, () => true), t: 5 }) },
      { id: "ovr", label: "Team rating: min. 81", test: (sq, x) => ({ v: x.ovr, t: 81 }) },
      { id: "rare", label: "Rare cards: min. 1", test: (sq) => ({ v: count(sq, p => p.rare), t: 1 }) },
    ],
  },
  {
    id: "matchday-hero", level: "Advanced", name: "Matchday Hero", formation: "4-3-3", perAccount: 1, refreshH: 72, accent: "#22d3ee",
    blurb: "A full 4-3-3 with real chemistry and two promo cards.",
    reward: { kind: "card", card: "hero", label: "Exclusive Season Star · 90 OVR" },
    req: [
      { id: "n", label: "Players in squad: 11", test: (sq) => ({ v: count(sq, () => true), t: 11 }) },
      { id: "ovr", label: "Team rating: min. 84", test: (sq, x) => ({ v: x.ovr, t: 84 }) },
      { id: "star", label: "Season Star cards: min. 2", test: (sq) => ({ v: count(sq, p => p.tier === "star"), t: 2 }) },
      { id: "chem", label: "Chemistry: min. 24 / 33", test: (sq, x) => ({ v: x.chem, t: 24 }) },
    ],
  },
  {
    id: "nation-idol", level: "Elite", name: "Pride of the Nation", formation: "4-3-3", perAccount: 1, refreshH: 168, accent: "#f472b6",
    blurb: "The hardest one: top rating, promo cards and a national core.",
    reward: { kind: "card", card: "idol", vipBadge: true, label: "Legend · 94 OVR + profile badge" },
    req: [
      { id: "n", label: "Players in squad: 11", test: (sq) => ({ v: count(sq, () => true), t: 11 }) },
      { id: "ovr", label: "Team rating: min. 87", test: (sq, x) => ({ v: x.ovr, t: 87 }) },
      { id: "promo", label: "Season Star or Legend cards: min. 3", test: (sq) => ({ v: count(sq, p => p.tier === "star" || p.tier === "legend"), t: 3 }) },
      { id: "nation", label: "Players from one nation: min. 3", test: (sq) => ({ v: topNation(sq), t: 3 }) },
      { id: "chem", label: "Chemistry: min. 28 / 33", test: (sq, x) => ({ v: x.chem, t: 28 }) },
    ],
  },
];
export const challengeById = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));

// Fixed reward cards (fictional players).
export function rewardCard(kind) {
  const base = kind === "idol"
    ? { first: "Iker", name: "Solano", tier: "legend", rating: 94, pos: "CAM", nation: "ES", club: "cel" }
    : { first: "Dario", name: "Kessler", tier: "star", rating: 90, pos: "ST", nation: "DE", club: "hcf" };
  const p = makePlayer(base.tier, base.rating, base.rating, { rare: true });
  return { ...p, ...base, stats: stats(base.pos, base.rating), clubOnly: true, sbc: true };
}

// Evaluates a squad: rating, chemistry and every requirement.
export function evaluate(ch, squad) {
  const filled = Object.values(squad).filter(Boolean);
  const chem = chemistry(ch.formation, squad);
  const x = { ovr: teamRating(filled), chem: chem.total };
  const req = ch.req.map(r => { const { v, t } = r.test(squad, x); return { ...r, v, t, ok: v >= t }; });
  return { ...x, chemMax: chem.max, per: chem.per, req, ok: req.every(r => r.ok) };
}
export { CLUBS };
