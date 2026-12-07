// Pack contents as weighted slots. Each slot draws one category by weight (in %),
// then one player from that category. Odds shown in the store are computed from these tables.
import DB from "./db/players.json";

// The card pool packs draw from. Starts as the local database; App swaps in real players from
// playerApiService when they load. A slot with no match in the pool uses the local database.
let POOL = DB;
export const setPool = players => { POOL = players?.length ? players : DB; featWeek = -1; };
// The live real-player pool, or null while still on the local fictional database.
export const livePool = () => (POOL !== DB ? POOL : null);

// Stars of the Week: 4 Season Star cards from the local database, chosen by the week
// number (weeks start Monday 00:00 UTC). The Matchday Stars pack's guaranteed slot draws
// from exactly these four, so the store banner shows what really drops.
const WEEK = 7 * 864e5, MONDAY0 = Date.UTC(2024, 0, 1);
export const weekIndex = (t = Date.now()) => Math.floor((t - MONDAY0) / WEEK);
export const weekEndsAt = (t = Date.now()) => MONDAY0 + (weekIndex(t) + 1) * WEEK;
// The Admin panel can pin its own four cards (any card from the database).
let PINNED = null;
export function weeklyFeatured(t = Date.now()) {
  if (PINNED?.length) { const pinned = PINNED.map(id => DB.find(p => p.pid === id)).filter(Boolean); if (pinned.length) return pinned.sort((a, b) => b.rating - a.rating); }
  const live = POOL !== DB ? POOL : null;
  const source = live || DB;
  let stars = source.filter(p => p.tier === "star");
  // Once real players have loaded, never drop back to the fictional database, even if
  // (briefly, before the full roster is in) no real player has exactly the "star" tier.
  if (live && !stars.length) stars = [...live].sort((a, b) => b.rating - a.rating).slice(0, 8);
  const w = weekIndex(t), out = [];
  // stable per-week shuffle: order by a hash of (pid, week)
  const h = str => { let x = 2166136261 ^ w; for (let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619); return x >>> 0; };
  out.push(...[...stars].sort((a, b) => h(a.pid) - h(b.pid)).slice(0, 4));
  return out.sort((a, b) => b.rating - a.rating);
}
let featWeek = -1, featIds = new Set();
const featuredIds = () => { const w = weekIndex(); if (w !== featWeek) { featWeek = w; featIds = new Set(weeklyFeatured().map(p => p.pid)); } return featIds; };
// Called by live.js after the database or the pinned cards change.
export const refreshPool = pinned => { PINNED = pinned || null; featWeek = -1; };
// Cards made in the Admin panel (pid c_…) also drop when real players fill the pool.
const poolNow = () => (POOL === DB ? DB : POOL.concat(DB.filter(p => p.custom)));
export const poolSource = () => (POOL === DB ? "local" : "api");
import { makePlayer } from "./players.js";

export const CATEGORIES = {
  legend:     { label: "Legend", note: "Rated 91–96", color: "#fde68a", pool: p => p.tier === "legend" },
  star:       { label: "Season Star (promo)", note: "Rated 86–93", color: "#22d3ee", pool: p => p.tier === "star" },
  gold84:     { label: "Rare Gold 84+", color: "#fcd34d", pool: p => p.tier === "gold" && p.rare && p.rating >= 84 },
  gold81:     { label: "Rare Gold 81+", color: "#fcd34d", pool: p => p.tier === "gold" && p.rare && p.rating >= 81 },
  gold86:     { label: "Rare Gold 86+", color: "#fde047", pool: p => p.tier === "gold" && p.rare && p.rating >= 86 },
  featured:   { label: "Star of the Week", note: "This week's 4 featured cards", color: "#19f5a6", pool: p => featuredIds().has(p.pid) },
  gold85:     { label: "Rare Gold 85+", color: "#fde047", pool: p => p.tier === "gold" && p.rare && p.rating >= 85 },
  goldRare:   { label: "Rare Gold 79–83", color: "#fbbf24", pool: p => p.tier === "gold" && p.rare && p.rating < 84 },
  gold:       { label: "Gold 75–80", color: "#e5b62c", pool: p => p.tier === "gold" && !p.rare },
  silverRare: { label: "Rare Silver", color: "#e2e8f0", pool: p => p.tier === "silver" && p.rare, make: () => makePlayer("silver", 68, 74, { rare: true }) },
  silver:     { label: "Silver 65–74", color: "#94a3b8", pool: p => p.tier === "silver" && !p.rare, make: () => makePlayer("silver", 65, 74) },
  bronzeRare: { label: "Rare Bronze", color: "#fb923c", pool: p => p.tier === "bronze" && p.rare, make: () => makePlayer("bronze", 58, 64, { rare: true }) },
  bronze:     { label: "Bronze", color: "#c06a33", pool: p => p.tier === "bronze" && !p.rare, make: () => makePlayer("bronze", 50, 64) },
};

const rep = (n, slot) => Array.from({ length: n }, () => slot);
export const SLOTS = {
  "season-stars":     [{ star: 98.2, legend: 1.8 }, ...rep(2, { gold84: 100 }), ...rep(9, { gold: 70, goldRare: 28, star: 1.6, legend: .4 })],
  "legend-guarantee": [{ legend: 100 }, ...rep(2, { gold84: 88, star: 12 })],
  "matchday":         [{ featured: 100 }, { gold84: 60, goldRare: 40 }, ...rep(5, { gold: 80, goldRare: 19, star: 1 })],
  "bronze":           rep(12, { bronze: 92, bronzeRare: 8 }),
  "gold-rare":        rep(12, { goldRare: 75, gold84: 23.5, star: 1.5 }),
  "pick-86":          rep(4, { gold86: 88, star: 10, legend: 2 }),
  "premium-gold":     [{ goldRare: 90, gold84: 9, star: 1 }, ...rep(11, { gold: 97, goldRare: 3 })],
  "silver":           [{ silverRare: 100 }, ...rep(11, { silver: 90, silverRare: 10 })],
  "daily-free":       rep(3, { bronze: 45, silver: 35, gold: 17, goldRare: 3 }),
  "starter":          [{ gold84: 30, goldRare: 70 }, ...rep(3, { goldRare: 100 }), ...rep(6, { gold: 85, silver: 15 })],
  "lightning-gold":   [{ gold84: 100 }, ...rep(3, { goldRare: 100 }), ...rep(4, { gold: 75, goldRare: 22, star: 3 })],
  "lightning-stars":  [{ star: 97, legend: 3 }, ...rep(2, { gold84: 100 }), ...rep(2, { gold: 80, goldRare: 20 })],
  "milestone":        [{ gold84: 92, star: 8 }, ...rep(2, { goldRare: 100 })],
  "sbc-rare":         [{ gold84: 90, star: 10 }],
  "sbc-reward":       [{ star: 100 }],
  "sbc-small":        rep(3, { gold: 80, goldRare: 20 }),
  "sbc-rarepack":     rep(5, { goldRare: 85, gold84: 15 }),
  "sbc-mega":         [...rep(3, { gold84: 95, star: 5 }), ...rep(9, { goldRare: 50, gold: 50 })],
  "sbc-81":           [{ gold81: 97, star: 3 }],
  "sbc-85x3":         rep(3, { gold85: 94, star: 6 }),
};

// Chance that one opened pack holds at least one item of each category.
export function packOdds(id) {
  const slots = SLOTS[id], res = {};
  for (const k of Object.keys(CATEGORIES)) {
    const none = slots.reduce((acc, s) => acc * (1 - (s[k] || 0) / 100), 1);
    if (none < 1) res[k] = 100 * (1 - none);
  }
  return Object.entries(res).sort((a, b) => b[1] - a[1]);
}
export const fmtPct = v => (v >= 99.995 ? "100" : (v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, "")) + "%";

const weighted = slot => { let x = Math.random() * 100; for (const [k, w] of Object.entries(slot)) { if ((x -= w) < 0) return k; } return Object.keys(slot)[0]; };
let u = 0;
const RANK = { legend: 4, star: 3, gold: 2, silver: 1, bronze: 0 };
// Big pull: earns its own walkout (and two of them make a double walkout).
export const isWalkout = p => p.tier === "legend" || p.tier === "star" || p.rating >= 86;

// A near-best card a pack can produce right now — used to show a small preview face on the
// pack's own icon ("who might drop from here"). Many packs share the same top category (star,
// legend), which would otherwise show the single same highest-rated player everywhere; instead
// we pick, stably per pack id, among the small group of cards close to that pack's own ceiling,
// so each pack's icon shows a different face. Cached per pack id until the pool changes.
const idHash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
let bestCacheSrc = null, bestCache = new Map();
export function bestOfPack(id) {
  if (bestCacheSrc !== POOL) { bestCache.clear(); bestCacheSrc = POOL; }
  if (bestCache.has(id)) return bestCache.get(id);
  const slots = SLOTS[id], cats = new Set();
  slots?.forEach(s => Object.keys(s).forEach(k => cats.add(k)));
  const live = livePool();
  let topRank = -1, candidates = [];
  for (const k of cats) {
    const c = CATEGORIES[k];
    if (!c?.pool) continue;
    // Once real players have loaded, never fall back to the fictional database — if this exact
    // category has no real match, a lower-ranked real card still beats an invented one.
    const src = live ? poolNow().filter(c.pool) : DB.filter(c.pool);
    for (const p of src) {
      const r = RANK[p.tier];
      if (r > topRank) { topRank = r; candidates = [p]; }
      else if (r === topRank) candidates.push(p);
    }
  }
  if (!candidates.length && live) candidates = [...poolNow()].sort((a, b) => RANK[b.tier] - RANK[a.tier] || b.rating - a.rating);
  const seen = new Set();
  candidates = candidates.filter(p => (seen.has(p.pid) ? false : (seen.add(p.pid), true))).sort((a, b) => b.rating - a.rating);
  const ceiling = candidates[0]?.rating ?? 0;
  const near = candidates.filter(p => p.rating >= ceiling - 4);
  const best = near.length ? near[idHash(id) % near.length] : candidates[0] || null;
  bestCache.set(id, best);
  return best;
}

const uid = () => `${Date.now().toString(36)}${(u++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
export function openPack(id) {
  const picked = new Set();
  const live = livePool();
  const out = SLOTS[id].map(slot => {
    const c = CATEGORIES[weighted(slot)];
    let pool;
    if (live) {
      // Real players have loaded: never invent a fictional card again, even if this exact
      // category has no match — fall back to any other real player before that.
      const real = c.pool ? poolNow().filter(c.pool) : [];
      pool = real.length ? real : poolNow();
    } else {
      // Nothing real has loaded yet (first seconds on the site, or a genuinely offline visit):
      // the local fictional database fills in so a pack is never empty.
      const localMatches = c.pool ? DB.filter(c.pool) : [];
      pool = localMatches.length ? localMatches : (c.make ? [c.make()] : DB);
    }
    if (!pool.length) return { ...c.make(), uid: uid() };
    const fresh = pool.filter(p => !picked.has(p.pid));
    const p = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh : pool).length)];
    picked.add(p.pid);
    return { ...p, uid: uid() };
  });
  return out.sort((a, b) => RANK[b.tier] - RANK[a.tier] || b.rating - a.rating || b.rare - a.rare);
}

// Quick-sell value in demo coins: by rarity, then 20% more (Legends 15%) per rating point.
// Anchors (user's spec, 2026-12-06): Gold 82 = 5K, Star of the Week 88 = 35K, Legend 94 = 150K.
const round = v => (v >= 10000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100);
export function sellValue(p) {
  const r = p.rating;
  if (p.tier === "legend") return round(150000 * 1.15 ** (r - 94));
  if (p.tier === "star") return round(50000 * 1.2 ** (r - 88));
  if (p.tier === "weekly") return round(35000 * 1.2 ** (r - 88));
  if (p.tier === "gold") return round((p.rare ? 5000 : 3000) * 1.2 ** (r - 82));
  if (p.tier === "silver") return p.rare ? 600 : 400;
  return p.rare ? 300 : 150;
}
// Same card = same database player, or for generated bronze the same name, rating and position.
export const cardKey = p => p.pid || `${p.name}-${p.rating}-${p.pos}-${p.tier}`;
export const DB_SIZE = DB.length;
