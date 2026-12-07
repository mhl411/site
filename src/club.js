// My Club hub: club identity (name, crest, stadium, kit), the active squad (4-3-3 + 7 subs),
// the club record, trophies and quick-sell recovery. Everything is derived from the saved
// state `s` and stored under s.hub / s.record / s.recovery.
import { FORMATIONS, fits, teamRating, chemistry, marketPrice } from "./sbc.js";
import { cardKey, sellValue } from "./odds.js";

export const FORMATION = "4-3-3";
export const BENCH_SIZE = 7;
export const RECOVERY_PER_MONTH = 5;

export const SHAPES = [
  { id: "shield", label: "Shield" },
  { id: "round", label: "Round" },
  { id: "classic", label: "Classic" },
  { id: "hex", label: "Hexagon" },
];
export const SYMBOLS = [
  { id: "lion", label: "Lion" },
  { id: "crown", label: "Crown" },
  { id: "bolt", label: "Lightning" },
  { id: "star", label: "Star" },
  { id: "ball", label: "Ball" },
];
export const COLORS = ["#19f5a6", "#22d3ee", "#3b82f6", "#8b5cf6", "#ec4899", "#ef4444", "#f97316", "#facc15", "#f8fafc", "#0f172a", "#14532d", "#7f1d1d"];
export const STADIUMS = [
  { id: "neon", label: "Night neon", sky: ["#04060d", "#0b1030"], light: "#19f5a6", glow: "#22d3ee", turf: ["#06231a", "#0a3324"] },
  { id: "gold", label: "Golden final", sky: ["#120a02", "#3a2408"], light: "#fcd34d", glow: "#f59e0b", turf: ["#1d3010", "#2a4414"] },
  { id: "classic", label: "Classic grass", sky: ["#0a1a2e", "#3b6fa0"], light: "#f8fafc", glow: "#bae6fd", turf: ["#1b5e20", "#2e7d32"] },
];
export const KITS = [{ id: "home", label: "Home" }, { id: "away", label: "Away" }];

export const defaultHub = user => ({
  name: user ? `${user.nickname} FC`.toUpperCase().slice(0, 24) : "FC NEON UNITED",
  crest: { shape: "shield", c1: "#19f5a6", c2: "#0f172a", symbol: "lion" },
  est: new Date(user?.createdAt || Date.now()).getFullYear(),
  stadium: "neon", kit: "home", lineup: {}, bench: [],
});
export const hubOf = (s, user) => ({ ...defaultHub(user), ...(s.hub || {}) });

// Club record: W / D / L across Draft matches and Arcade rounds. Started from the saved
// arcade stats the first time (older rounds only knew win / not win).
export const recordOf = s => s.record || { w: s.arcadeStats?.wins || 0, d: 0, l: Math.max(0, (s.arcadeStats?.rounds || 0) - (s.arcadeStats?.wins || 0)) };
export const addResult = (s, res) => { const r = recordOf(s); return { ...r, [res]: r[res] + 1 }; };
export const arcadeResult = (stake, payout) => (payout > stake ? "w" : payout === stake ? "d" : "l");

// Market value of the whole club (every card, the same price the SBC market uses).
export const clubValue = players => players.reduce((a, p) => a + marketPrice(p), 0);

// Active squad from the saved uids; cards that left the club drop out.
export function squadOf(hub, players) {
  const by = Object.fromEntries(players.map(p => [p.uid, p]));
  const lineup = {};
  for (const sl of FORMATIONS[FORMATION].slots) { const p = by[hub.lineup?.[sl.id]]; if (p) lineup[sl.id] = p; }
  const used = new Set(Object.values(lineup).map(p => p.uid));
  const bench = Array.from({ length: BENCH_SIZE }, (_, i) => { const p = by[hub.bench?.[i]]; return p && !used.has(p.uid) ? p : null; });
  return { lineup, bench };
}
export const squadOvr = lineup => teamRating(Object.values(lineup));
export const squadChem = lineup => chemistry(FORMATION, lineup);

// Best XI by rating, each card on a slot of its own position; slots with no natural fit get
// the best remaining card (shown out of position). Duplicates are never picked twice.
// Bench: the next best seven, one per card.
export function autoSquad(players) {
  const pool = [...players].sort((a, b) => b.rating - a.rating);
  const taken = new Set(), keys = new Set(), lineup = {};
  const take = p => { taken.add(p.uid); keys.add(cardKey(p)); return p.uid; };
  const free = p => !taken.has(p.uid) && !keys.has(cardKey(p));
  const slots = [...FORMATIONS[FORMATION].slots].sort((a, b) => pool.filter(p => fits(a.pos, p)).length - pool.filter(p => fits(b.pos, p)).length);
  for (const sl of slots) { const p = pool.find(q => free(q) && fits(sl.pos, q)); if (p) lineup[sl.id] = take(p); }
  for (const sl of slots) { if (lineup[sl.id]) continue; const p = pool.find(free); if (p) lineup[sl.id] = take(p); }
  const bench = [];
  for (const p of pool) { if (bench.length >= BENCH_SIZE) break; if (free(p)) bench.push(take(p)); }
  return { lineup, bench };
}
export const inSquad = hub => new Set([...Object.values(hub.lineup || {}), ...(hub.bench || [])].filter(Boolean));

// Quick sell recovery: the last sold cards can be bought back for exactly what they sold
// for, 5 times per calendar month (UTC).
const month = (t = Date.now()) => { const d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const recoveryLeft = s => RECOVERY_PER_MONTH - (s.recovery?.month === month() ? s.recovery.used : 0);
export const addSold = (s, cards) => ({ ...(s.recovery || { month: month(), used: 0 }), list: [...cards.map(p => ({ ...p, soldFor: sellValue(p), soldAt: Date.now() })), ...(s.recovery?.list || [])].slice(0, 20) });
export const spendRecovery = (s, uid) => {
  const r = s.recovery || { list: [] }, used = r.month === month() ? r.used : 0;
  return { ...r, month: month(), used: used + 1, list: r.list.filter(p => p.uid !== uid) };
};

// Cards placed in any Squad Challenge draft (shown with the yellow SBC badge).
export const sbcUids = s => new Set(Object.values(s.sbcDraft || {}).flatMap(d => Object.values(d || {})).filter(Boolean));
// Puts cards into a challenge draft: each takes the first free slot of its position,
// otherwise the first free slot. Cards already in the draft stay where they are.
// A player (by cardKey, not just by exact card uid) can only occupy one slot at a time —
// two versions of the same footballer (e.g. a Gold and a Star of the Week) can't both play.
export function placeInSbc(ch, draft, cards, players) {
  const d = { ...(draft || {}) }, slots = FORMATIONS[ch.formation].slots.filter(x => !(ch.bricks || {})[x.id]);
  const by = Object.fromEntries((players || []).map(p => [p.uid, p]));
  const has = new Set(Object.values(d)), keys = new Set(Object.values(d).map(uid => by[uid] && cardKey(by[uid])).filter(Boolean));
  const placed = [], skippedDuplicate = [];
  for (const p of cards) {
    if (has.has(p.uid)) continue;
    if (keys.has(cardKey(p))) { skippedDuplicate.push(p); continue; }
    const sl = slots.find(x => !d[x.id] && fits(x.pos, p)) || slots.find(x => !d[x.id]);
    if (!sl) break;
    d[sl.id] = p.uid; has.add(p.uid); keys.add(cardKey(p)); placed.push(p.uid);
  }
  return { draft: d, placed, skippedDuplicate };
}
// When a card came into the club: saved at opening; older cards carry it in their id.
export const gotAt = p => p.got || (typeof p.uid === "string" && /^[0-9a-z]{8}/.test(p.uid) ? parseInt(p.uid.slice(0, 8), 36) : null);

// Trophy cabinet. `got` reads the saved state; locked ones show how to earn them.
export const TROPHIES = [
  { id: "draft", name: "Draft Champion Cup", how: "Win all 4 matches of a Football Draft.", shape: "cup", color: "#fcd34d", count: s => s.draftTrophies || 0 },
  { id: "race", name: "Arcade Week Winner", how: "Finish 1st in a weekly Turnover Race.", shape: "plate", color: "#22d3ee", count: s => s.raceWins || 0 },
  { id: "sbc", name: "SBC Master", how: "Complete 5 different Squad Challenges.", shape: "star", color: "#a855f7", count: s => (Object.keys(s.sbcDone || {}).length >= 5 ? 1 : 0) },
  { id: "legend", name: "Legend Collector", how: "Have a Legend card in your club.", shape: "medal", color: "#f472b6", count: s => (s.players.some(p => p.tier === "legend") ? 1 : 0) },
  { id: "value", name: "Ten Million Club", how: "Reach a club value of 10,000,000 coins.", shape: "cup", color: "#19f5a6", count: s => (clubValue(s.players) >= 1e7 ? 1 : 0) },
  { id: "ovr", name: "Elite XI", how: "Field a starting XI rated 85 or higher.", shape: "shield", color: "#f8fafc", count: (s, ovr) => (ovr >= 85 ? 1 : 0) },
];
