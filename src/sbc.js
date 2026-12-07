// Squad Challenges: build a squad from your club to the stated requirements, hand the
// cards in and get a reward. Also the shared squad maths (formations, team rating,
// chemistry, bricks), the demo market, the auto-fill assistant and ready-made solutions.
import { stats, NATIONS, CLUBS, leagueOf } from "./players.js";
import { livePool, realLike, cardKey } from "./odds.js";
import DB from "./db/players.json";
const DB_CARDS = () => DB;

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
  "4-2-3-1": {
    label: "4-2-3-1",
    slots: [
      { id: "ST", pos: "ST", x: 50, y: 11 },
      { id: "LM", pos: "LW", x: 17, y: 30 }, { id: "CAM", pos: "CM", x: 50, y: 32 }, { id: "RM", pos: "RW", x: 83, y: 30 },
      { id: "LDM", pos: "CM", x: 35, y: 53 }, { id: "RDM", pos: "CM", x: 65, y: 53 },
      { id: "LB", pos: "LB", x: 12, y: 71 }, { id: "LCB", pos: "CB", x: 37, y: 74 }, { id: "RCB", pos: "CB", x: 63, y: 74 }, { id: "RB", pos: "RB", x: 88, y: 71 },
      { id: "GK", pos: "GK", x: 50, y: 90 },
    ],
    links: [["GK", "LCB"], ["GK", "RCB"], ["LB", "LCB"], ["LCB", "RCB"], ["RCB", "RB"], ["LB", "LM"], ["RB", "RM"], ["LCB", "LDM"], ["RCB", "RDM"],
      ["LDM", "RDM"], ["LDM", "CAM"], ["RDM", "CAM"], ["LM", "CAM"], ["RM", "CAM"], ["CAM", "ST"], ["LM", "ST"], ["RM", "ST"]],
  },
  "4-1-2-1-2": {
    label: "4-1-2-1-2",
    slots: [
      { id: "LS", pos: "ST", x: 36, y: 12 }, { id: "RS", pos: "ST", x: 64, y: 12 },
      { id: "CAM", pos: "CM", x: 50, y: 29 },
      { id: "LCM", pos: "CM", x: 25, y: 44 }, { id: "RCM", pos: "CM", x: 75, y: 44 },
      { id: "CDM", pos: "CM", x: 50, y: 56 },
      { id: "LB", pos: "LB", x: 12, y: 71 }, { id: "LCB", pos: "CB", x: 37, y: 75 }, { id: "RCB", pos: "CB", x: 63, y: 75 }, { id: "RB", pos: "RB", x: 88, y: 71 },
      { id: "GK", pos: "GK", x: 50, y: 90 },
    ],
    links: [["GK", "LCB"], ["GK", "RCB"], ["LB", "LCB"], ["LCB", "RCB"], ["RCB", "RB"], ["LB", "LCM"], ["RB", "RCM"], ["LCB", "CDM"], ["RCB", "CDM"],
      ["CDM", "LCM"], ["CDM", "RCM"], ["LCM", "CAM"], ["RCM", "CAM"], ["CAM", "LS"], ["CAM", "RS"], ["LS", "RS"], ["LCM", "LS"], ["RCM", "RS"]],
  },
  "4-4-2": {
    label: "4-4-2",
    slots: [
      { id: "LS", pos: "ST", x: 36, y: 13 }, { id: "RS", pos: "ST", x: 64, y: 13 },
      { id: "LM", pos: "LW", x: 13, y: 40 }, { id: "LCM", pos: "CM", x: 37, y: 46 }, { id: "RCM", pos: "CM", x: 63, y: 46 }, { id: "RM", pos: "RW", x: 87, y: 40 },
      { id: "LB", pos: "LB", x: 12, y: 71 }, { id: "LCB", pos: "CB", x: 37, y: 74 }, { id: "RCB", pos: "CB", x: 63, y: 74 }, { id: "RB", pos: "RB", x: 88, y: 71 },
      { id: "GK", pos: "GK", x: 50, y: 90 },
    ],
    links: [["GK", "LCB"], ["GK", "RCB"], ["LB", "LCB"], ["LCB", "RCB"], ["RCB", "RB"], ["LB", "LM"], ["RB", "RM"], ["LCB", "LCM"], ["RCB", "RCM"],
      ["LM", "LCM"], ["LCM", "RCM"], ["RCM", "RM"], ["LM", "LS"], ["RM", "RS"], ["LCM", "LS"], ["RCM", "RS"], ["LS", "RS"]],
  },
  "3-5-2": {
    label: "3-5-2",
    slots: [
      { id: "LS", pos: "ST", x: 36, y: 12 }, { id: "RS", pos: "ST", x: 64, y: 12 },
      { id: "CAM", pos: "CM", x: 50, y: 30 },
      { id: "LM", pos: "LW", x: 12, y: 44 }, { id: "LCM", pos: "CM", x: 34, y: 50 }, { id: "RCM", pos: "CM", x: 66, y: 50 }, { id: "RM", pos: "RW", x: 88, y: 44 },
      { id: "LCB", pos: "CB", x: 25, y: 73 }, { id: "CB", pos: "CB", x: 50, y: 76 }, { id: "RCB", pos: "CB", x: 75, y: 73 },
      { id: "GK", pos: "GK", x: 50, y: 90 },
    ],
    links: [["GK", "LCB"], ["GK", "CB"], ["GK", "RCB"], ["LCB", "CB"], ["CB", "RCB"], ["LCB", "LM"], ["RCB", "RM"], ["LCB", "LCM"], ["RCB", "RCM"],
      ["LM", "LCM"], ["RM", "RCM"], ["LCM", "CAM"], ["RCM", "CAM"], ["CAM", "LS"], ["CAM", "RS"], ["LS", "RS"], ["LM", "LS"], ["RM", "RS"]],
  },
  "pair": {
    label: "Two players",
    slots: [{ id: "L", pos: "CM", x: 30, y: 48 }, { id: "R", pos: "CM", x: 70, y: 48 }],
    links: [["L", "R"]],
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
export const neighbours = (formation, id) => FORMATIONS[formation].links.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : []));

// Natural positions a slot accepts without losing chemistry.
const FITS = { GK: ["GK"], LB: ["LB"], RB: ["RB"], CB: ["CB"], CM: ["CM", "CDM", "CAM"], LW: ["LW"], RW: ["RW"], ST: ["ST"] };
export const fits = (slotPos, p) => !!p && FITS[slotPos].includes(p.pos);

// Team rating, the ultimate-team way: sum the ratings, then every player above the
// average adds (his rating − average) once more; divide by the number of players and
// round down. Two 91s and nine 83s give 85, not the plain average of 84.
export function teamRating(players) {
  const r = players.filter(Boolean).map(p => p.rating);
  if (!r.length) return 0;
  const sum = r.reduce((a, b) => a + b, 0), avg = sum / r.length;
  const excess = r.reduce((a, x) => a + Math.max(0, x - avg), 0);
  return Math.floor((sum + excess) / r.length + 1e-9);
}

// Chemistry, 0–3 per player:
//   off position → 0. On position → 1, then +1 for each kind of link with a neighbour
//   (same club, same nation, same league), Legends +1. Capped at 3.
// Bricks (locked ghost players) give links to their neighbours but have no chemistry
// of their own and don't count towards the team total.
export function chemistry(formation, squad, bricks = {}) {
  const F = FORMATIONS[formation], per = {}, full = { ...squad, ...bricks };
  for (const s of F.slots) {
    if (bricks[s.id]) continue;
    const p = squad[s.id];
    if (!p || !fits(s.pos, p)) { per[s.id] = 0; continue; }
    const near = neighbours(formation, s.id).map(x => full[x]).filter(Boolean);
    const myLeague = leagueOf(p.club);
    const club = near.some(q => q.club === p.club), nation = near.some(q => q.nation === p.nation), league = !!myLeague && near.some(q => leagueOf(q.club) === myLeague);
    per[s.id] = Math.min(3, 1 + club + nation + league + (p.tier === "legend" ? 1 : 0));
  }
  // Icons have maximum tie to any club/league by design, so each one also gives +1 nation
  // chemistry to every other correctly-placed player sharing their nation — squad-wide,
  // not just adjacent links. Never lifts a player who is off-position (chemistry still 0).
  for (const s of F.slots) {
    const icon = squad[s.id];
    if (!icon?.icon || bricks[s.id] || !fits(s.pos, icon)) continue;
    for (const s2 of F.slots) {
      if (s2.id === s.id || bricks[s2.id] || !per[s2.id]) continue;
      if (squad[s2.id]?.nation === icon.nation) per[s2.id] = Math.min(3, per[s2.id] + 1);
    }
  }
  const open = F.slots.filter(s => !bricks[s.id]).length;
  return { per, total: Object.values(per).reduce((a, b) => a + b, 0), max: open * 3 };
}

// Link strength between two neighbours: how many of club / nation / league they share.
export const linkStrength = (a, b) => { if (!a || !b) return -1; const lg = leagueOf(a.club); return (a.club === b.club) + (a.nation === b.nation) + (!!lg && lg === leagueOf(b.club)); };

// ---- market (demo coins) --------------------------------------------------------------
export function marketPrice(p) {
  if (p.mv) return p.mv; // market value set in the Admin panel
  const mult = p.tier === "legend" ? 20 : p.tier === "star" ? 5 : p.tier === "weekly" ? 3 : p.tier === "gold" ? (p.rare ? 1.6 : 1) : p.tier === "silver" ? (p.rare ? 0.5 : 0.35) : (p.rare ? 0.3 : 0.2);
  const v = 600 * Math.pow(1.32, Math.max(-8, p.rating - 75)) * mult;
  const step = v >= 1e6 ? 10000 : v >= 1e5 ? 1000 : 100;
  return Math.max(200, Math.round(v / step) * step);
}
export const BANDS = [
  { id: "bronze", label: "Bronze 55–64", tier: "bronze", min: 55, max: 64, rare: false },
  { id: "silver", label: "Silver 65–74", tier: "silver", min: 65, max: 74, rare: false },
  { id: "gold", label: "Gold 77–80", tier: "gold", min: 77, max: 80, rare: false },
  { id: "rare", label: "Rare 81–84", tier: "gold", min: 81, max: 84, rare: true },
  { id: "rare85", label: "Rare 85–88", tier: "gold", min: 85, max: 88, rare: true },
  { id: "star", label: "Season Star 86–90", tier: "star", min: 86, max: 90, rare: true },
];
// Market offers for one slot: six cards of the slot's position in the chosen band. The
// first ones share a club or nation with the slot's neighbours, so chemistry can be built.
export function marketOffers(formation, slotId, squad, bandId) {
  const F = FORMATIONS[formation], slot = F.slots.find(s => s.id === slotId), band = BANDS.find(b => b.id === bandId);
  const near = neighbours(formation, slotId).map(x => squad[x]).filter(Boolean);
  const poss = FITS_FOR(slot.pos);
  return Array.from({ length: 6 }, (_, i) => {
    const ref = near[i % Math.max(1, near.length)];
    // Offers 0/1 prefer a neighbour's nation, 0/2 a neighbour's club — real players keep their
    // own true nation/club always; this only biases which real card is picked, for chemistry.
    const prefer = ref && (i === 0 || i === 1) ? (c => c.nation === ref.nation) : ref && i === 2 ? (c => c.club === ref.club) : null;
    const p = realLike(band.min, band.max, poss, { rare: band.rare, tier: band.tier, prefer });
    const q = { ...p, pos: slot.pos, stats: stats(slot.pos, p.rating), bought: true, clubOnly: true };
    return { ...q, price: marketPrice(q) };
  }).sort((a, b) => a.price - b.price);
}

// ---- rewards ------------------------------------------------------------------------
// hero/idol/hof are the three big guaranteed SBC rewards (ascending prestige): the
// next-highest-rated real player in the database (live real players once loaded, else the
// local database, which is itself real players — never an invented identity).
const REWARD_KINDS = ["hero", "idol", "hof"];
const REWARD_RANK = { hof: 0, idol: 1, hero: 2 };
let rc = 0;
const ruid = () => `r${Date.now().toString(36)}${(rc++).toString(36)}`;
function realReward(kind) {
  const pool = livePool() || DB_CARDS();
  const top = [...pool].sort((a, b) => b.rating - a.rating);
  return top[REWARD_RANK[kind]] || top[0] || null;
}
const customCard = pid => DB_CARDS().find(x => x.pid === pid);
export function rewardCard(kind) {
  if (REWARD_KINDS.includes(kind)) { const real = realReward(kind); return real && { ...real, uid: ruid(), clubOnly: true, sbc: true }; }
  const c = customCard(kind); return c && { ...c, uid: ruid(), clubOnly: true, sbc: true };
}
export const rewardPreview = kind => {
  if (REWARD_KINDS.includes(kind)) { const real = realReward(kind); return real && { ...real, uid: `preview-${kind}`, rare: true }; }
  const c = customCard(kind); return c && { ...c, uid: `preview-${kind}`, rare: true };
};

// ---- challenges -----------------------------------------------------------------------
// Repeat rules (shown as a badge):
//   once       perAccount 1, no refresh        → "Non-repeatable", COMPLETED stamp
//   unlimited  no perAccount                   → "Repeatable ∞"
//   cooldown   perAccount n, refreshH h        → "Repeatable n× / day", then a countdown
const all = sq => Object.values(sq).filter(Boolean);
const count = (sq, f) => all(sq).filter(f).length;
const topNation = sq => { const c = {}; for (const p of all(sq)) c[p.nation] = (c[p.nation] || 0) + 1; return Math.max(0, ...Object.values(c)); };
const R = {
  players: n => ({ id: "n", label: `Players in squad: ${n}`, test: sq => ({ v: count(sq, () => true), t: n }) }),
  ovr: n => ({ id: "ovr", label: `Team rating: min. ${n}`, test: (sq, x) => ({ v: x.ovr, t: n }) }),
  chem: n => ({ id: "chem", label: `Chemistry: min. ${n}`, test: (sq, x) => ({ v: x.chem, t: n }) }),
  rare: n => ({ id: "rare", label: `Rare cards: min. ${n}`, test: sq => ({ v: count(sq, p => p.rare), t: n }) }),
  rareGold: n => ({ id: "rareGold", label: `Rare gold cards: exactly ${n}`, test: sq => ({ v: count(sq, p => p.tier === "gold" && p.rare), t: n }) }),
  star: n => ({ id: "star", label: `Season Star cards: min. ${n}`, test: sq => ({ v: count(sq, p => p.tier === "star"), t: n }) }),
  promo: n => ({ id: "promo", label: `Season Star or Legend cards: min. ${n}`, test: sq => ({ v: count(sq, p => p.tier === "star" || p.tier === "legend"), t: n }) }),
  nation: n => ({ id: "nation", label: `Players from one nation: min. ${n}`, test: sq => ({ v: topNation(sq), t: n }) }),
  lowTier: () => ({ id: "low", label: "Bronze or silver cards only", test: sq => ({ v: count(sq, p => p.tier === "bronze" || p.tier === "silver"), t: Math.max(1, count(sq, () => true)) }) }),
  minEach: n => ({ id: "each", label: `Every player rated min. ${n}`, test: sq => ({ v: count(sq, p => p.rating >= n), t: Math.max(1, count(sq, () => true)) }) }),
};

// Bricks: locked ghost players placed by the challenge (not a named identity, just a filled
// slot the challenge requires — nation uses the real "n:<country>" id, so a real player who
// shares it still earns the nation-chemistry link).
const ghost = (pos, club, nation, rating = 84) => ({ uid: `brick-${pos}-${club || "x"}`, first: "", name: "Locked", rating, pos, club, nation, tier: "gold", rare: true, stats: stats(pos, rating), brick: true });

export const GROUPS = [
  {
    id: "hof", name: "Hall of Fame", accent: "#fde68a", final: "hof",
    blurb: "Four squads, four rewards, and a 90+ rated star of the game at the end of the road.",
  },
];

export const CHALLENGES = [
  // Hall of Fame group, four stages, each once.
  { id: "hof-1", group: "hof", stage: 1, name: "Rising Star", formation: "five", perAccount: 1, accent: "#cd7f32",
    blurb: "Bronze and silver only: clear the bottom of your club.",
    reward: { kind: "pack", pack: "sbc-small", label: "Small pack · 3 players" }, req: [R.players(5), R.lowTier()] },
  { id: "hof-2", group: "hof", stage: 2, name: "Mastery", formation: "4-3-3", perAccount: 1, accent: "#fbbf24",
    blurb: "A full squad rated 83.",
    reward: { kind: "pack", pack: "sbc-rarepack", label: "Rare players pack · 5 rares" }, req: [R.players(11), R.ovr(83)] },
  { id: "hof-3", group: "hof", stage: 3, name: "Top Class", formation: "4-3-3", perAccount: 1, accent: "#22d3ee",
    blurb: "86 rated with a Season Star in it.",
    reward: { kind: "pack", pack: "sbc-mega", label: "Mega pack · 12 items, 3 rated 84+" }, req: [R.players(11), R.ovr(86), R.star(1)] },
  { id: "hof-4", group: "hof", stage: 4, name: "Elite", formation: "4-3-3", perAccount: 1, accent: "#fde68a",
    blurb: "The last step: an 88 rated squad.",
    reward: { kind: "card", card: "hof", label: "A legend of the game" }, req: [R.players(11), R.ovr(88)] },

  // Upgrades
  { id: "up-81", section: "upgrades", name: "81+ Upgrade", formation: "pair", accent: "#fbbf24",
    blurb: "Two rare golds in, one rare 81+ player out. Repeat as often as you like.",
    reward: { kind: "pack", pack: "sbc-81", label: "1 rare player 81+" }, req: [R.players(2), R.rareGold(2)] },
  { id: "up-85x3", section: "upgrades", name: "85+ ×3 Upgrade", formation: "4-3-3", perAccount: 3, refreshH: 24, accent: "#f97316",
    blurb: "An 83 rated squad for three players rated 85+. Three times a day.",
    reward: { kind: "pack", pack: "sbc-85x3", label: "3 players 85+" }, req: [R.players(11), R.ovr(83)] },

  // Challenges
  { id: "gold-start", section: "challenges", level: "Starter", name: "Gold Start", formation: "five", perAccount: 1, refreshH: 24, accent: "#fbbf24",
    blurb: "A quick five-player squad for new managers.",
    reward: { kind: "pack", pack: "sbc-rare", coins: 50000, label: "Rare 84+ Player Pack + 50K coins" }, req: [R.players(5), R.ovr(81), R.rare(1)] },
  { id: "matchday-hero", section: "challenges", level: "Advanced", name: "Matchday Hero", formation: "4-3-3", perAccount: 1, refreshH: 72, accent: "#22d3ee",
    blurb: "Build around the locked Harbour City striker: real chemistry, two promo cards.",
    bricks: { ST: ghost("ST", null, "n:germany", 86) },
    reward: { kind: "card", card: "hero", label: "A top-rated star" }, req: [R.players(10), R.ovr(84), R.star(2), R.chem(24)] },
  { id: "nation-idol", section: "challenges", level: "Elite", name: "Pride of the Nation", formation: "4-3-3", perAccount: 1, accent: "#f472b6",
    blurb: "Top rating, promo cards and a national core. Two slots are locked.",
    bricks: { LW: ghost("LW", null, "n:spain", 85), RW: ghost("RW", null, "n:spain", 85) },
    reward: { kind: "card", card: "idol", vipBadge: true, label: "A legend of the game + profile badge" }, req: [R.players(9), R.ovr(87), R.promo(3), R.nation(3), R.chem(22)] },
];
// Squad challenges made in the Admin panel: an 11-player squad with a minimum team rating and
// chemistry; the reward is demo coins or one card from the database (90+ in the panel).
export function makeChallenge(s) {
  const reward = s.reward.kind === "coins"
    ? { kind: "coins", coins: +s.reward.coins, label: `${fmtK(+s.reward.coins)} coins` }
    : { kind: "card", card: s.reward.card, label: s.reward.label || "Exclusive card" };
  return { id: s.id, section: "challenges", level: s.level || "Special", name: s.name, formation: s.formation || "4-3-3", perAccount: s.repeat ? undefined : 1, accent: s.accent || "#19f5a6", custom: true,
    blurb: s.blurb || `Team rating ${s.ovr}+${s.chem ? `, chemistry ${s.chem}+` : ""}.`, reward,
    req: [R.players(FORMATIONS[s.formation || "4-3-3"].slots.length), R.ovr(+s.ovr), ...(+s.chem ? [R.chem(+s.chem)] : [])] };
}
const fmtK = n => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : `${Math.round(n / 1000)}K`);
export const challengeById = Object.fromEntries(CHALLENGES.map(c => [c.id, c]));
export const repeatOf = c => (!c.perAccount ? { kind: "unlimited", label: "Repeatable ∞" }
  : !c.refreshH ? { kind: "once", label: "Non-repeatable" }
    : { kind: "cooldown", label: c.perAccount > 1 ? `Repeatable ${c.perAccount}× / ${c.refreshH === 24 ? "day" : `${c.refreshH / 24} days`}` : `Once every ${c.refreshH === 24 ? "day" : `${c.refreshH / 24} days`}` });

// Slots the player fills (bricks excluded).
export const openSlots = ch => FORMATIONS[ch.formation].slots.filter(s => !(ch.bricks || {})[s.id]);

// Evaluates a squad: rating, chemistry and every requirement.
export function evaluate(ch, squad) {
  const filled = all(squad);
  const chem = chemistry(ch.formation, squad, ch.bricks || {});
  const x = { ovr: teamRating(filled), chem: chem.total };
  const req = ch.req.map(r => { const { v, t } = r.test(squad, x); return { ...r, v, t, ok: v >= t && (r.id !== "rareGold" || v === t) }; });
  return { ...x, chemMax: chem.max, per: chem.per, req, ok: req.every(r => r.ok) };
}

// ---- auto-fill assistant ----------------------------------------------------------------
// Fills empty slots from the pool. Prefers position fits and the cheapest cards first
// (lowest rating), then upgrades the weakest card step by step until the rating target is
// met. Protected cards and, if asked, Season Stars / Legends are skipped. Storage first.
export function autoFill(ch, squad, pool, { order = "low", storageFirst = true, skipPromo = true } = {}) {
  const used = new Set(all(squad).map(p => p.uid)), keys = new Set(all(squad).map(cardKey)), next = { ...squad };
  // A player (by cardKey) fills at most one slot — auto-fill never fields two copies of
  // the same footballer even when the club owns duplicates.
  const allowed = p => !used.has(p.uid) && !keys.has(cardKey(p)) && !p.protected && !(skipPromo && (p.tier === "star" || p.tier === "legend"))
    && (!ch.req.some(r => r.id === "low") || p.tier === "bronze" || p.tier === "silver")
    && (!ch.req.some(r => r.id === "rareGold") || (p.tier === "gold" && p.rare));
  const rank = (a, b) => (storageFirst ? (b.fromStorage ? 1 : 0) - (a.fromStorage ? 1 : 0) : 0) || (order === "low" ? a.rating - b.rating : b.rating - a.rating);
  const empties = openSlots(ch).filter(s => !next[s.id]);
  for (const s of empties) {
    const c = pool.filter(p => allowed(p) && fits(s.pos, p)).sort(rank)[0] || pool.filter(allowed).sort(rank)[0];
    if (c) { next[s.id] = c; used.add(c.uid); keys.add(cardKey(c)); }
  }
  const target = ch.req.find(r => r.id === "ovr")?.test({}, { ovr: 0 }).t || 0;
  for (let k = 0; k < 40 && target; k++) {
    if (teamRating(all(next)) >= target) break;
    const mine = empties.filter(s => next[s.id]).sort((a, b) => next[a.id].rating - next[b.id].rating);
    let done = false;
    for (const s of mine) {
      const cur = next[s.id];
      const up = pool.filter(p => allowed(p) && p.rating > cur.rating && (fits(s.pos, p) || !fits(s.pos, cur))).sort((a, b) => a.rating - b.rating)[0];
      if (up) { used.delete(cur.uid); keys.delete(cardKey(cur)); used.add(up.uid); keys.add(cardKey(up)); next[s.id] = up; done = true; break; }
    }
    if (!done) break;
  }
  return next;
}

// ---- ready-made solutions ---------------------------------------------------------------
// Presets made by Z1 (not by other users): each is a full squad of real market cards that
// meets the requirements. Cheapest rating mix first. Cards you already own with the same
// position, nation and at least the rating are reused instead of bought.
function cheapestMix(n, target, tier) {
  if (!target) return Array(n).fill(tier === "silver" ? 68 : 78);
  let best = null;
  for (let lo = target - 5; lo <= target; lo++) for (let c = 0; c <= Math.min(4, n); c++) for (let hi = lo; hi <= lo + 8; hi++) {
    const r = [...Array(c).fill(hi), ...Array(n - c).fill(lo)];
    if (teamRating(r.map(rating => ({ rating }))) < target) continue;
    const cost = r.reduce((a, rating) => a + marketPrice({ tier: "gold", rare: rating >= 81, rating }), 0);
    if (!best || cost < best.cost) best = { r, cost };
  }
  return best ? best.r : Array(n).fill(target);
}
export function solutions(ch) {
  const slots = openSlots(ch), n = slots.length, bricks = ch.bricks || {};
  const target = ch.req.find(r => r.id === "ovr")?.test({}, { ovr: 0 }).t || 0;
  const low = ch.req.some(r => r.id === "low"), stars = ch.req.find(r => r.id === "star" || r.id === "promo")?.test({}, {}).t || 0;
  const rareGold = ch.req.some(r => r.id === "rareGold");
  const presets = [
    { id: "budget", label: "Budget build", mix: "cheap" },
    { id: "chem", label: "Max chemistry build", mix: "flat" },
  ];
  return presets.map(pr => {
    const ratings = (pr.mix === "flat" ? Array(n).fill(target || (low ? 68 : 82)) : cheapestMix(n, target, low ? "silver" : "gold")).sort((a, b) => b - a);
    const squad = {}; let anchor = null;
    slots.forEach((s, i) => {
      let rating = ratings[i], tier = low ? "silver" : "gold", rare = !low && (rating >= 81 || rareGold);
      if (i < stars) { tier = "star"; rating = Math.max(rating, 86); rare = true; }
      if (rareGold) rating = Math.max(rating, 79);
      // The "chem" preset biases each pick toward sharing a nation or club with the first
      // player chosen, so the squad can actually show chemistry — never an invented identity.
      const prefer = pr.id === "chem" && anchor ? (c => c.nation === anchor.nation || c.club === anchor.club) : null;
      const base = realLike(rating - 1, rating + 2, FITS_FOR(s.pos), { tier, rare, prefer });
      if (pr.id === "chem" && !anchor) anchor = base;
      const p = { ...base, uid: `tpl-${ch.id}-${pr.id}-${s.id}`, rating: base.rating, stats: stats(s.pos, base.rating), bought: true, clubOnly: true };
      squad[s.id] = { ...p, price: marketPrice(p) };
    });
    const ev = evaluate(ch, squad);
    return { ...pr, squad, ev, cost: Object.values(squad).reduce((a, p) => a + p.price, 0) };
  }).filter(s => s.ev.ok).sort((a, b) => a.cost - b.cost).map((s, i) => ({ ...s, label: i === 0 ? "Budget build" : "Balanced build" }));
}
// What applying a preset needs: reuse matching owned cards, buy the rest.
export function planSolution(ch, sol, pool, keep = {}) {
  const used = new Set(Object.values(keep).filter(Boolean).map(p => p.uid)), keys = new Set(Object.values(keep).filter(Boolean).map(cardKey)), plan = {}, buy = [];
  for (const [slot, want] of Object.entries(sol.squad)) {
    const own = pool.find(p => !used.has(p.uid) && !keys.has(cardKey(p)) && !p.protected && p.pos === want.pos && p.nation === want.nation && p.rating >= want.rating && p.tier === want.tier);
    if (own) { plan[slot] = own; used.add(own.uid); keys.add(cardKey(own)); }
    else { const fresh = { ...want, uid: `${want.uid}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` }; plan[slot] = fresh; buy.push(fresh); keys.add(cardKey(fresh)); }
  }
  return { plan, buy, cost: buy.reduce((a, p) => a + p.price, 0) };
}
export { NATIONS, CLUBS };
export const FITS_FOR = slotPos => FITS[slotPos];
