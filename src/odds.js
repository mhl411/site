// Pack contents as weighted slots. Each slot draws one category by weight (in %),
// then one player from that category. Odds shown in the store are computed from these tables.
import DB from "./db/players.json";
import { PACK_ICON } from "./data.js";

// The card pool packs draw from. Starts as the local database; App swaps in real players from
// playerApiService when they load. A slot with no match in the pool uses the local database.
//
// Only a card with a real photo (TheSportsDB's cutout/render/thumb) ever enters the live pool —
// a roster entry the API couldn't find a photo for is dropped rather than drawn with the
// illustrated stand-in face. The one unavoidable exception is the fully offline local database
// (src/db/players.json), which has no photos at all because it is built with no network call;
// it is used only when the live fetch itself has nothing yet (startup) or fails outright.
export const hasFace = p => !!p.cutout;
let POOL = DB;
export const setPool = players => {
  const live = (players || []).filter(hasFace);
  POOL = live.length ? live : (players?.length ? players : DB);
  featWeek = -1;
};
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
export const poolNow = () => (POOL === DB ? DB : POOL.concat(DB.filter(p => p.custom)));
export const poolSource = () => (POOL === DB ? "local" : "api");

// The six drop-rate buckets the Admin panel's Drop Rate Matrix configures (and the store's
// own "Pack probabilities" modal reads back) — every bucket's boundary lines up with a real
// rating band and tier, so a shown percentage always matches what the generator can draw.
export const CATEGORIES = {
  icon:       { label: "Icon", note: "Legends of the game, 91–98", color: "#eab308", pool: p => p.icon === true },
  legend:     { label: "Legend", note: "True Icons, 91–98", color: "#fde68a", pool: p => p.tier === "legend" },
  special:    { label: "Special (Star of the Week / Promo)", note: "Rated 86–88", color: "#22d3ee", pool: p => p.tier === "star" || p.tier === "weekly" },
  featured:   { label: "Star of the Week", note: "This week's 4 featured cards", color: "#19f5a6", pool: p => featuredIds().has(p.pid) },
  topStars:   { label: "Top Stars", note: "Elite Gold, 90–92", color: "#ffd84d", pool: p => p.tier === "eliteGold" },
  rareGold:   { label: "Rare Gold", note: "Rated 84–85", color: "#fde047", pool: p => p.tier === "gold" && p.rating >= 84 },
  gold:       { label: "Gold", note: "Rated 80–83", color: "#fcd34d", pool: p => p.tier === "gold" && p.rating < 84 },
  silverRare: { label: "Rare Silver", color: "#e2e8f0", pool: p => p.tier === "silver" && p.rare },
  silver:     { label: "Silver", note: "Rated 65–79", color: "#94a3b8", pool: p => p.tier === "silver" && !p.rare },
  bronzeRare: { label: "Rare Bronze", color: "#fb923c", pool: p => p.tier === "bronze" && p.rare },
  bronze:     { label: "Bronze", note: "Below 65", color: "#c06a33", pool: p => p.tier === "bronze" && !p.rare },
};
// The matrix the Admin panel edits per pack: 6 rating/tier buckets, in the order shown there.
export const DROP_BUCKETS = ["silver", "gold", "rareGold", "topStars", "special", "icon"];

const rep = (n, slot) => Array.from({ length: n }, () => slot);
// Weights tuned so the pack's expected quick-sell return sits at ~85-90% of its price (see
// packEV/packRTP below) — verified by Monte Carlo in scripts/tune-packs.mjs. A pack's price in
// data.js was raised to match whenever the old price no longer cleared even the cheapest
// card's new quick-sell floor.
// 2026-12-08: every store-purchasable pack now opens exactly one card (user's request — no
// pack ever drops more than one player, so "two identical players from one pack" can't happen
// either). Each pack keeps its single best/guaranteed slot from the old multi-slot table (the
// slot that gave the pack its name and promise), so a "Legend Guarantee" pack still always
// opens a Legend, a "Matchday Stars" pack still always opens this week's featured card, and so
// on — only the filler slots that used to pad out a 12-card pack are gone. Prices were rescaled
// (scripts/tune-single-card-packs.mjs) to keep each pack's RTP in the same 85-90% band it was
// already tuned to, now against a single card's value instead of the old card total.
export const SLOTS = {
  "season-stars":     [{ special: 80, topStars: 12, icon: 8 }],
  "legend-guarantee": [{ icon: 100 }],
  "matchday":         [{ featured: 100 }],
  // Bronze keeps its 1-card promise but adds a tiny, real "lottery ticket" tail: a 1% chance
  // of a Gold jackpot card, exactly as rare as it sounds (user's spec, 2026-12-08).
  "bronze":           [{ bronze: 94, silver: 5, gold: 1 }],
  "gold-rare":        [{ gold: 85, rareGold: 15 }],
  "pick-86":          rep(4, { special: 78, topStars: 17, icon: 5 }),
  "premium-gold":     [{ rareGold: 25, gold: 75 }],
  "silver":           [{ silver: 97, gold: 3 }],
  "daily-free":       [{ bronze: 45, silver: 35, gold: 17, rareGold: 3 }],
  "starter":          [{ rareGold: 50, topStars: 15, special: 10, gold: 25 }],
  "lightning-gold":   [{ rareGold: 55, topStars: 15, special: 10, gold: 20 }],
  "lightning-stars":  [{ special: 75, topStars: 22, icon: 3 }],
  "milestone":        [{ rareGold: 92, special: 8 }, ...rep(2, { rareGold: 100 })],
  "sbc-rare":         [{ rareGold: 90, special: 10 }],
  "sbc-reward":       [{ special: 100 }],
  "sbc-small":        rep(3, { gold: 80, rareGold: 20 }),
  "sbc-rarepack":     rep(5, { rareGold: 85, gold: 15 }),
  "sbc-mega":         [...rep(3, { rareGold: 95, special: 5 }), ...rep(9, { rareGold: 50, gold: 50 })],
  "sbc-81":           [{ gold: 70, rareGold: 27, special: 3 }],
  "sbc-85x3":         rep(3, { rareGold: 94, special: 6 }),
  // Not store-purchasable packs: synthetic single-slot tables so the VIP Wheel (src/vip.js,
  // supabase/vip.sql's spin_vip_wheel) can draw a real card of the server-decided tier using
  // this same, already-trusted openPack() path — see VipHub.jsx.
  "vip-wheel-gold":      [{ gold: 100 }],
  "vip-wheel-eliteGold": [{ topStars: 100 }],
  "vip-wheel-icon":      [{ icon: 100 }],
};

// Chance that one opened pack holds at least one item of each category — scans whichever
// keys the pack's own slots actually use, so an Admin-boosted player ("p:<pid>") shows too.
export function packOdds(id, slots = SLOTS[id]) {
  const res = {}, keys = new Set();
  slots.forEach(s => Object.keys(s).forEach(k => keys.add(k)));
  for (const k of keys) {
    const none = slots.reduce((acc, s) => acc * (1 - (s[k] || 0) / 100), 1);
    if (none < 1) res[k] = 100 * (1 - none);
  }
  return Object.entries(res).sort((a, b) => b[1] - a[1]);
}
// Display info for a slot-table key: a built-in category, or an Admin "Featured Boost" player.
export function categoryInfo(k) {
  if (k.startsWith("p:")) {
    const pid = k.slice(2), p = poolNow().find(x => x.pid === pid) || DB.find(x => x.pid === pid);
    return p ? { label: `${p.first ? p.first + " " : ""}${p.name}`, note: `${p.rating} OVR · featured boost`, color: "#f472b6" } : { label: "Featured player", color: "#f472b6" };
  }
  return CATEGORIES[k] || { label: k, color: "#999" };
}
export const fmtPct = v => (v >= 99.995 ? "100" : (v >= 10 ? v.toFixed(1) : v.toFixed(2)).replace(/\.?0+$/, "")) + "%";

const weighted = slot => { let x = Math.random() * 100; for (const [k, w] of Object.entries(slot)) { if ((x -= w) < 0) return k; } return Object.keys(slot)[0]; };
let u = 0;
const RANK = { legend: 5, eliteGold: 4, star: 3, weekly: 3, gold: 2, silver: 1, bronze: 0 };
// Big pull: earns its own walkout (and two of them make a double walkout).
export const isWalkout = p => p.tier === "legend" || p.tier === "eliteGold" || p.tier === "star" || p.rating >= 86;

// A fixed player for a pack's own icon (src/data.js PACK_ICON — a short list, not just one
// name), looked up by full name rather than pid: the local offline database and the live
// TheSportsDB pool mint different pid schemes for the same real player (`z1-<name>` vs
// `tsdb-<id>`), so name is the only identifier stable across both. Tries each name on the
// pack's own list in order, and only ever returns a match that actually has a photo
// (`p.cutout`) — a name match in the still-offline local database (no photos at all) does NOT
// count, or every pinned pack would show no face at all until the live pool loads, since
// `(pinnedFaceOf(id) || bestOfPack(id))?.cutout` would otherwise stop at a truthy-but-photoless
// match and never reach the bestOfPack fallback. Returns null once every name on the list has
// been tried and none has a photo yet (or the pack has no PACK_ICON entry) — the caller then
// falls back to bestOfPack. 2026-12-08: added after the user noticed pack icon faces kept
// changing, sometimes to the same face across different packs — this pins one player per pack
// that never changes without being edited here. Extended the same day to a per-pack list of
// backup names (never shared between packs) after the user saw several pinned packs collapse
// onto the same face again: TheSportsDB's free tier doesn't have a cutout for every one of the
// originally-pinned stars, so pinnedFaceOf was silently returning null for those packs and
// bestOfPack's own fallback (which picks from a small pool of near-ceiling candidates) was
// landing on the same one or two live players across several packs whose categories overlap.
export function pinnedFaceOf(id) {
  const names = PACK_ICON[id];
  if (!names?.length) return null;
  const pool = poolNow();
  for (const full of names) {
    const want = full.trim().toLowerCase();
    const p = pool.find(x => x.cutout && `${x.first} ${x.name}`.trim().toLowerCase() === want);
    if (p) return p;
  }
  return null;
}

// A near-best card a pack can produce right now — used to show a small preview face on the
// pack's own icon ("who might drop from here"). Many packs share the same top category (star,
// legend), which would otherwise show the single same highest-rated player everywhere; instead
// we pick, stably per pack id, among the small group of cards close to that pack's own ceiling,
// so each pack's icon shows a different face. Cached per pack id until the pool changes.
// Used only as a fallback for a pack with no PACK_ICON entry (e.g. a new admin-made custom pack).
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
// Roughly where each bucket sits on the OVR scale — used only to pick the closest real-photo
// substitute when a category has no photo of its own (see poolFor), so a cheap bucket with no
// photo still substitutes a cheap real card instead of a random expensive one, and a top bucket
// still reaches for the highest-rated real card it can find.
const BAND_MID = { bronze: 55, bronzeRare: 60, silver: 70, silverRare: 75, gold: 82, rareGold: 85, special: 87, featured: 88, topStars: 91, icon: 95, legend: 95 };
// The pool a slot key draws from: a built-in category (real-photo cards only — see setPool),
// or, for an Admin "Featured Boost" key ("p:<pid>"), that one exact player. `floor`, when given,
// is a hard minimum OVR this pack guarantees (src/data.js PACKS[].floor, admin-editable as
// "Guaranteed min. rating") — applied even to the category's own matches and to every fallback
// step below, so a guarantee can never be silently broken by a thin live pool substituting a
// lower-rated real card. Only if filtering by floor would leave nothing at all does it relax,
// so a pack always still produces a card rather than breaking.
function poolFor(key, floor = 0) {
  const live = poolNow();
  const atFloor = arr => (floor > 0 ? arr.filter(p => p.rating >= floor) : arr);
  if (key.startsWith("p:")) {
    const pid = key.slice(2), p = live.find(x => x.pid === pid) || DB.find(x => x.pid === pid);
    return p ? [p] : [];
  }
  const c = CATEGORIES[key];
  const matched = atFloor(c?.pool ? live.filter(c.pool) : []);
  if (matched.length) return matched;
  // No live (real-photo) card matches this exact category at the required floor. If the live
  // pool has anything at all, use the real-photo cards closest to this category's own OVR band
  // (never below the floor) — a real face in a nearby rating beats a cartoon face in the right
  // one, and keeps a cheap pack's economics from being wrecked by substituting a random
  // expensive star for a missing cheap filler. Only once the live pool itself is empty (fully
  // offline) does the local database apply.
  if (live !== DB && live.length) {
    const mid = BAND_MID[key] ?? 78;
    const atF = atFloor(live);
    const base = atF.length ? atF : live;
    const sorted = [...base].sort((a, b) => Math.abs(a.rating - mid) - Math.abs(b.rating - mid));
    return sorted.slice(0, Math.max(5, Math.ceil(base.length * 0.15)));
  }
  if (live !== DB && live.length) return live;
  const localMatch = atFloor(c?.pool ? DB.filter(c.pool) : []);
  if (localMatch.length) return localMatch;
  const localAtFloor = atFloor(DB);
  return localAtFloor.length ? localAtFloor : (c?.pool ? DB.filter(c.pool) : live.length ? live : DB);
}

// Draws one card for a slot's chosen category, never a player already in `picked` within this
// same pack — used by openPack/simulateOpenings so a multi-card pack (milestone, SBC rewards)
// can never repeat a player just because that category's own pool is thin. poolFor(key, floor)
// is tried first (the category's own real matches, or its nearby-OVR substitutes); if every
// candidate there is already picked, this widens to the WHOLE real/local catalogue (any
// category) at the same floor, ranked by closeness to the category's own rating band, so a
// pack still gets a real face near the right rarity instead of a flat duplicate. Only if every
// single player in the entire catalogue has already been picked (never happens in practice,
// with hundreds of real players and packs of a dozen cards at most) does it finally allow a
// repeat, so a pack can never come up completely empty.
function pickFresh(key, floor, picked) {
  const pool = poolFor(key, floor);
  const fresh = pool.filter(p => !picked.has(p.pid));
  if (fresh.length) return fresh[Math.floor(Math.random() * fresh.length)];
  const live = poolNow();
  const whole = (live !== DB && live.length ? live : DB);
  const atFloor = floor > 0 ? whole.filter(p => p.rating >= floor) : whole;
  const base = atFloor.length ? atFloor : whole;
  const mid = BAND_MID[key] ?? 78;
  const widerFresh = base.filter(p => !picked.has(p.pid)).sort((a, b) => Math.abs(a.rating - mid) - Math.abs(b.rating - mid));
  if (widerFresh.length) { const near = widerFresh.filter(p => Math.abs(p.rating - mid) <= Math.abs(widerFresh[0].rating - mid) + 2); return near[Math.floor(Math.random() * near.length)]; }
  return (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length ? fresh : pool).length)];
}
// Per-pack guaranteed minimum OVR (src/data.js PACKS[].floor by default; admin can override
// live — see live.js applyLive). Keyed by pack id, 0/undefined = no enforced floor.
let MIN_RATING = {};
export const setMinRatings = m => { MIN_RATING = m || {}; };
export const minRatingOf = id => MIN_RATING[id] || 0;
// Every card drawn is a real player, never invented: a category with no exact match just
// borrows the next closest real card from the whole pool instead of making one up.
export function openPack(id) {
  const picked = new Set(), floor = minRatingOf(id);
  const out = SLOTS[id].map(slot => {
    const key = weighted(slot);
    const p = key.startsWith("p:") ? (poolFor(key, floor)[0]) : pickFresh(key, floor, picked);
    picked.add(p.pid);
    return { ...p, uid: uid() };
  });
  return out.sort((a, b) => RANK[b.tier] - RANK[a.tier] || b.rating - a.rating || b.rare - a.rare);
}

// Monte Carlo expected quick-sell value of a slot table, and its RTP against a price — the
// same math openPack draws from, so a number shown here (Admin's live indicator, or the
// store's "Pack probabilities" modal) is what the generator will actually pay out on average.
// `opts.pick` treats the slots as a "pick 1 of N" pack (the player keeps only the best card).
export function packEV(slots, opts = {}) {
  if (!slots?.length) return 0;
  const trials = opts.trials || 500, floor = opts.minRating || 0;
  let total = 0;
  for (let i = 0; i < trials; i++) {
    const vals = slots.map(slot => {
      const pool = poolFor(weighted(slot), floor);
      const p = pool.length ? pool[Math.floor(Math.random() * pool.length)] : poolNow()[0];
      return p ? sellValue(p) : 0;
    });
    total += opts.pick ? Math.max(...vals) : vals.reduce((a, b) => a + b, 0);
  }
  return Math.round(total / trials);
}
export const packRTP = (slots, price, opts) => (price > 0 ? +(100 * packEV(slots, opts) / price).toFixed(1) : null);

// Rarity bucket of an actual drawn card (not a slot key) — same bands PlayerDropMatrix.jsx's
// filter uses, kept here too so the Admin panel's 1,000-opening tester can report a breakdown
// without duplicating the classification logic in two places.
export const rarityBucketOf = p => (p.icon || p.tier === "legend" ? "icon" : p.tier === "weekly" ? "star" : p.tier);

// Admin panel's "Run 1,000 openings" tester: actually draws `trials` packs with openPack's own
// logic (poolFor + weighted, real card picks, no duplicate within one pack) and tallies how many
// cards of each rarity came out, plus the measured RTP against a price — this is what truly
// happens when a visitor opens this pack, not just an averaged expected value.
export function simulateOpenings(slots, { pick = false, price = null, trials = 1000, minRating = 0 } = {}) {
  const counts = {};
  let totalValue = 0;
  let belowFloor = 0;
  for (let i = 0; i < trials; i++) {
    const picked = new Set();
    const cards = slots.map(slot => {
      const key = weighted(slot);
      const p = key.startsWith("p:") ? poolFor(key, minRating)[0] : pickFresh(key, minRating, picked);
      if (p) picked.add(p.pid);
      return p;
    }).filter(Boolean);
    const kept = pick ? [cards.reduce((a, b) => (sellValue(b) > sellValue(a) ? b : a), cards[0])] : cards;
    for (const p of kept) { const b = rarityBucketOf(p); counts[b] = (counts[b] || 0) + 1; totalValue += sellValue(p); if (minRating && p.rating < minRating) belowFloor++; }
  }
  const ev = totalValue / trials;
  return { trials, counts, ev: Math.round(ev), rtp: price > 0 ? +(100 * ev / price).toFixed(1) : null, belowFloor };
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
  // `exclude`: pids already drafted/offered elsewhere — the same footballer never appears
  // twice among the choices offered at once. Excluding comes first at every widening step
  // (position+rating, then rating only, then position only, then the whole pool), so a
  // thin position/rating band never falls back to repeating an already-offered player —
  // only once excluding would leave the *entire* database empty does a repeat happen.
  const notEx = p => !extra.exclude?.size || !extra.exclude.has(p.pid);
  let cands = base.filter(p => inRange(p) && (!posSet || posSet.has(p.pos)) && notEx(p));
  if (!cands.length) cands = base.filter(p => inRange(p) && notEx(p));
  if (!cands.length) cands = base.filter(p => (!posSet || posSet.has(p.pos)) && notEx(p));
  if (!cands.length) cands = base.filter(notEx);
  if (!cands.length) cands = base.filter(p => inRange(p) && (!posSet || posSet.has(p.pos)));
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

// Quick-sell value in demo coins: an exponential curve anchored to each tier's own OVR band
// (user's spec, 2026-12-07) — flat and cheap up to Gold, then a sharp step up from 88+ OVR:
//   Silver/Bronze <80: 2K-5K · Gold 80-89: 8K-35K · Elite Gold (today's top stars) 90-92: 120K-350K
//   Season Star/Promo 86-95: 150K-600K · Icon 91-98: 400K-1.5M.
const round = v => (v >= 10000 ? Math.round(v / 1000) * 1000 : Math.round(v / 100) * 100);
const band = (lo, hi, rMin, rMax, r) => lo * (hi / lo) ** ((Math.min(Math.max(r, rMin), rMax) - rMin) / Math.max(1, rMax - rMin));
// Admin per-player quick-sell overrides (Pack Builder / Player Odds), keyed by pid. Set by
// live.js's applyLive whenever the panel edits a player's quick-sell price.
let SELL_OVERRIDES = {};
export const setSellOverrides = m => { SELL_OVERRIDES = m || {}; };
export function sellValue(p) {
  if (p.pid && SELL_OVERRIDES[p.pid] != null) return SELL_OVERRIDES[p.pid];
  const r = p.rating;
  let v;
  if (p.tier === "legend") v = band(400000, 1500000, 91, 98, r);
  else if (p.tier === "eliteGold") v = band(120000, 350000, 90, 92, r);
  else if (p.tier === "star" || p.tier === "weekly") v = band(150000, 600000, 86, 95, r);
  else if (p.tier === "gold") v = band(8000, 35000, 80, 89, r) * (p.rare ? 1.15 : 1);
  else v = band(2000, 5000, 50, 79, r) * (p.rare ? 1.3 : 1);
  return round(v);
}
// Same card = same database player, or for generated bronze the same name, rating and position.
export const cardKey = p => p.pid || `${p.name}-${p.rating}-${p.pos}-${p.tier}`;
export const DB_SIZE = DB.length;

// ---- Per-pack Player Drop Matrix display grouping ----
// When every slot of a pack is built entirely from admin-set individual player chances
// ("p:<pid>" keys, no built-in bucket categories at all), the store's "Pack probabilities"
// modal groups the dozens of individual percentages back into 5 easy-to-read bands instead
// of listing every player by name — the real per-player numbers still drive the draw, this
// is display only.
export const MATRIX_GROUPS = {
  silver: { label: "Silver / Bronze", note: "Below 80 OVR", color: "#94a3b8" },
  gold: { label: "Gold", note: "80-87 OVR", color: "#fcd34d" },
  plus88: { label: "88+ Overall", note: "Elite-rated cards", color: "#ffd84d" },
  special: { label: "Star of the Week", note: "Weekly Star & Promo cards", color: "#22d3ee" },
  icon: { label: "Icon", note: "Legends of the game", color: "#eab308" },
};
function matrixCategory(p) {
  if (p.icon || p.tier === "legend") return "icon";
  if (p.tier === "star" || p.tier === "weekly") return "special";
  if (p.rating >= 88) return "plus88";
  if (p.tier === "gold" || p.rating >= 80) return "gold";
  return "silver";
}
export const isMatrixPack = id => { const s = SLOTS[id]; return !!s?.length && s.every(x => Object.keys(x).every(k => k.startsWith("p:"))); };
// Like packOdds, but groups a fully matrix-driven pack's per-player keys into the 5 bands above.
export function packOddsDisplay(id) {
  const raw = packOdds(id);
  if (!isMatrixPack(id)) return raw;
  const by = {};
  for (const [k, v] of raw) {
    const pid = k.slice(2), p = poolNow().find(x => x.pid === pid) || DB.find(x => x.pid === pid);
    const cat = p ? matrixCategory(p) : "gold";
    by[cat] = (by[cat] || 0) + v;
  }
  return Object.entries(by).sort((a, b) => b[1] - a[1]);
}
export const groupInfo = k => MATRIX_GROUPS[k] || categoryInfo(k);
