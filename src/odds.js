// Pack contents as weighted slots. Each slot draws one category by weight (in %),
// then one player from that category. Odds shown in the store are computed from these tables.
import DB from "./db/players.json";

// The card pool packs draw from. Starts as the local database; App swaps in real players from
// playerApiService when they load. A slot with no match in the pool uses the local database.
let POOL = DB;
export const setPool = players => { POOL = players?.length ? players : DB; featWeek = -1; };
// The live real-player pool from TheSportsDB, or null while still on the offline real database.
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
  const source = poolNow();
  let stars = source.filter(p => p.tier === "star");
  if (!stars.length) stars = [...source].sort((a, b) => b.rating - a.rating).slice(0, 8);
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

export const CATEGORIES = {
  icon:       { label: "Icon", note: "Legends of the game, 91–98", color: "#eab308", pool: p => p.icon === true },
  legend:     { label: "Legend", note: "Rated 91–96", color: "#fde68a", pool: p => p.tier === "legend" && !p.icon },
  star:       { label: "Season Star (promo)", note: "Rated 86–93", color: "#22d3ee", pool: p => p.tier === "star" },
  gold84:     { label: "Rare Gold 84+", color: "#fcd34d", pool: p => p.tier === "gold" && p.rare && p.rating >= 84 },
  gold81:     { label: "Rare Gold 81+", color: "#fcd34d", pool: p => p.tier === "gold" && p.rare && p.rating >= 81 },
  gold86:     { label: "Rare Gold 86+", color: "#fde047", pool: p => p.tier === "gold" && p.rare && p.rating >= 86 },
  featured:   { label: "Star of the Week", note: "This week's 4 featured cards", color: "#19f5a6", pool: p => featuredIds().has(p.pid) },
  gold85:     { label: "Rare Gold 85+", color: "#fde047", pool: p => p.tier === "gold" && p.rare && p.rating >= 85 },
  goldRare:   { label: "Rare Gold 79–83", color: "#fbbf24", pool: p => p.tier === "gold" && p.rare && p.rating < 84 },
  gold:       { label: "Gold 75–80", color: "#e5b62c", pool: p => p.tier === "gold" && !p.rare },
  silverRare: { label: "Rare Silver", color: "#e2e8f0", pool: p => p.tier === "silver" && p.rare },
  silver:     { label: "Silver 65–74", color: "#94a3b8", pool: p => p.tier === "silver" && !p.rare },
  bronzeRare: { label: "Rare Bronze", color: "#fb923c", pool: p => p.tier === "bronze" && p.rare },
  bronze:     { label: "Bronze", color: "#c06a33", pool: p => p.tier === "bronze" && !p.rare },
};

const rep = (n, slot) => Array.from({ length: n }, () => slot);
export const SLOTS = {
  "season-stars":     [{ star: 98.2, legend: 1.8 }, ...rep(2, { gold84: 100 }), ...rep(9, { gold: 70, goldRare: 28, star: 1.6, legend: .4 })],
  "legend-guarantee": rep(3, { icon: 100 }),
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
  let topRank = -1, candidates = [];
  for (const k of cats) {
    const c = CATEGORIES[k];
    if (!c?.pool) continue;
    const src = poolNow().filter(c.pool);
    for (const p of src) {
      const r = p.icon ? RANK.legend + 1 : RANK[p.tier];
      if (r > topRank) { topRank = r; candidates = [p]; }
      else if (r === topRank) candidates.push(p);
    }
  }
  if (!candidates.length) candidates = [...poolNow()].sort((a, b) => RANK[b.tier] - RANK[a.tier] || b.rating - a.rating);
  const seen = new Set();
  candidates = candidates.filter(p => (seen.has(p.pid) ? false : (seen.add(p.pid), true))).sort((a, b) => b.rating - a.rating);
  const ceiling = candidates[0]?.rating ?? 0;
  const near = candidates.filter(p => p.rating >= ceiling - 4);
  const best = near.length ? near[idHash(id) % near.length] : candidates[0] || null;
  bestCache.set(id, best);
  return best;
}

const uid = () => `${Date.now().toString(36)}${(u++).toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
// Every card drawn is a real player, never invented: a category with no exact match just
// borrows the next closest real card from the whole pool instead of making one up.
export function openPack(id) {
  const picked = new Set();
  const out = SLOTS[id].map(slot => {
    const c = CATEGORIES[weighted(slot)];
    const matched = c.pool ? poolNow().filter(c.pool) : [];
    // If the live pool has no match for this category (e.g. a legend hasn't loaded from the
    // API yet), fall back to the same category in the local database before giving up and
    // picking any player — a Legend/Icon slot must never hand out an ordinary card.
    const localMatch = matched.length ? [] : (c.pool ? DB.filter(c.pool) : []);
    const pool = matched.length ? matched : (localMatch.length ? localMatch : poolNow());
    const fresh = pool.filter(p => !picked.has(p.pid));
    const p = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh : pool).length)];
    picked.add(p.pid);
    return { ...p, uid: uid() };
  });
  return out.sort((a, b) => RANK[b.tier] - RANK[a.tier] || b.rating - a.rating || b.rare - a.rare);
}

// Draws a real player close to a rating band — used wherever a mode needs to fill a slot
// (Draft offers, SBC market/ready-made squads) without ever inventing a new identity.
// `posOptions` is a position or list of acceptable positions (optional); `extra.prefer` is
// an optional predicate to bias the pick (e.g. "shares a nation with this neighbour") without
// ever overriding a real player's own true nation/club. `extra.tier`/`extra.rare` only relabel
// the card for this game mode's own rarity system, same as the rest of the site already does.
export function realLike(min, max, posOptions, extra = {}) {
  const base = poolNow();
  const posSet = posOptions ? new Set([].concat(posOptions)) : null;
  const inRange = p => p.rating >= min && p.rating <= max;
  let cands = base.filter(p => inRange(p) && (!posSet || posSet.has(p.pos)));
  if (!cands.length) cands = base.filter(inRange);
  if (!cands.length) cands = posSet ? base.filter(p => posSet.has(p.pos)) : base;
  if (!cands.length) cands = base;
  if (extra.prefer) { const pref = cands.filter(extra.prefer); if (pref.length) cands = pref; }
  const mid = (min + max) / 2;
  cands = [...cands].sort((a, b) => Math.abs(a.rating - mid) - Math.abs(b.rating - mid));
  const near = cands.filter(p => Math.abs(p.rating - cands[0].rating) <= 2);
  const p = (near.length ? near[Math.floor(Math.random() * near.length)] : cands[0]) || base[0];
  const out = { ...p, uid: uid() };
  if (extra.rare !== undefined) out.rare = extra.rare;
  if (extra.tier) out.tier = extra.tier;
  return out;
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
