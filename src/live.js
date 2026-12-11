// LiveOps config: everything the Admin panel changes. Stored in localStorage "z1_liveops_v1",
// applied in place to the site's data modules (packs, odds, players, challenges, wheel, arcade),
// and broadcast to every open tab, so a change shows on the site at once without a reload.
// Demo only: the role check runs in the browser. A real deployment must check roles on a server.
import { localizePacks } from "./i18n.js";
import { useEffect, useState } from "react";
import { PACKS, packById } from "./data.js";
import { SLOTS, refreshPool, DROP_BUCKETS, setSellOverrides, setMinRatings } from "./odds.js";
import DB from "./db/players.json";
import { CHALLENGES, challengeById, makeChallenge } from "./sbc.js";
import { PRIZES } from "./components/BonusWheel.jsx";
import { LOOKS } from "./packLooks.js";
import { applyArcade } from "./arcadeEconomy.js";
import { stats as statLine } from "./players.js";
import { applyDraftConfig, DRAFT_DEFAULTS } from "./draft.js";
import { SUPPORT_SUPABASE } from "./config.js";
import { getOpKey } from "./support.js";

const KEY = "z1_liveops_v1";
export const DEFAULT_RATES = { ps: 100, xbox: 104, pc: 118 };
export const BASE_PROMOS = { START: 5, LUCKY5: 5, SPIN10: 10, VIP20: 20, CUP10: 10 };

export const DEFAULTS = {
  happyHour: false,          // +20% coins on every Coin Shop order while on
  maintenance: false,        // visitors see the maintenance screen
  liveToasts: true,          // the visitor's own activity pop-ups
  autoOrders: true,          // orders move through the stages on their own; off = admin moves them
  rates: DEFAULT_RATES,      // points per 100K coins, by platform
  wheelMin: 1000,            // order size in K that unlocks a wheel spin
  rtp: { penalty: 90, crossbar: 90, plinko: 90.2, evolution: 90, upgrade: 90 },
  antiDrain: { from: 500000, cut: 5 },
  // Rank/Status ladder limits (supabase/ranks.sql's register_turnover): a per-call ceiling and a
  // minimum gap between one user's calls — admin_config.data->'ranks', read straight by that RPC.
  // The 6 rank tiers themselves (bronze..diamond, thresholds/rewards) are server-seeded via the
  // rank_tiers table's own upsert in ranks.sql, not here — see src/ranks.js's RANK_TIERS export.
  ranks: { max_turnover_per_call: 2000000, min_call_interval_s: 1 },
  draft: DRAFT_DEFAULTS,     // { cost, rewards: [5 coin values by wins 0-4], winMod: 70-110 }
  // Strict ledger / wallet-split rules (backendLedgerService.js): the registration bonus's
  // amount and which wallet it lands in, and how much turnover on bonus money is required
  // before a win converts to the withdrawable main balance.
  welcomeBonus: { amount: 50000, wallet: "bonus" },
  wagerMultiplier: 3,
  wheel: null,               // [{ label, sub, coins, pct, weight }] x8, null = built-in sectors
  packs: {},                 // { [packId]: { coins, points, blurb, perAccount,
                              //   dropRates: { silver, gold, rareGold, topStars, special, icon } | null,
                              //   boosts: [{ pid, pct }],
                              //   playerOdds: { [pid]: pct } | null,
                              //   minRating: number | null } } — a per-player matrix, when set,
                              //   replaces dropRates/boosts entirely for that pack. minRating
                              //   overrides the pack's built-in "Guaranteed min. rating" floor
                              //   (src/data.js PACKS[].floor), enforced for real by odds.js.
  customPacks: [],           // packs made in the panel
  sellOverrides: {},         // { [pid]: coins } — Pack Builder / Player Odds quick-sell edits
  weekly: null,              // [pid x4] Stars of the Week, null = weekly rotation
  players: [],               // custom cards
  sbcs: [],                  // custom squad challenges
  promos: [],                // { code, type: discount|coins|draft|spin, value, limit, used, expires, active, createdAt }
  // Season Carry-Over: what happens to a player's Season Vault deposit and Legacy Hall
  // discount when the current season ends and a new one begins (src/legacy.js, ClubHub's
  // "vip" tab, CoinShop's vault toggle). Demo only — no real season has run yet, so `rate`
  // and `vaultBonus` only drive the projection shown to players, nothing is actually
  // recalculated until a season actually ends.
  seasonCarryover: { rate: 0.35, vaultBonus: 25, legendDiscountStep: 1, legendDiscountMax: 15 },
  // FC-ZONE VIP subscription (src/vip.js, supabase/vip.sql). Demo-currency, no real billing —
  // price_usd_cents is display-only. See supabase/vip.sql's own footer comment for every field.
  vip: {
    price_usd_cents: 999,
    dividend_rate_pct: 2,
    dividend_max_payout: 500000,
    draw_pool_default: 2000000,
    supplier_discount_pct: 15,
    wheel_cooldown_hours: 24,
    vault_cap_base: 2000000,
    vault_cap_vip: 20000000,
    wheel_sectors: [
      { kind: "coins", amount: 25000, weight: 30 },
      { kind: "coins", amount: 75000, weight: 20 },
      { kind: "coins", amount: 200000, weight: 10 },
      { kind: "cardTier", tier: "gold", weight: 20 },
      { kind: "cardTier", tier: "eliteGold", weight: 12 },
      { kind: "cardTier", tier: "icon", weight: 3 },
      { kind: "coins", amount: 500000, weight: 4 },
      { kind: "pack", packId: "legend-guarantee", weight: 1 },
    ],
  },
};

let cfg = null;
const subs = new Set();
const clone = v => JSON.parse(JSON.stringify(v));
function read() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v ? { ...clone(DEFAULTS), ...v, rtp: { ...DEFAULTS.rtp, ...(v.rtp || {}) }, rates: { ...DEFAULT_RATES, ...(v.rates || {}) }, antiDrain: { ...DEFAULTS.antiDrain, ...(v.antiDrain || {}) }, welcomeBonus: { ...DEFAULTS.welcomeBonus, ...(v.welcomeBonus || {}) }, draft: { ...DRAFT_DEFAULTS, ...(v.draft || {}), rewards: (v.draft?.rewards || DRAFT_DEFAULTS.rewards).slice() }, vip: { ...DEFAULTS.vip, ...(v.vip || {}) }, ranks: { ...DEFAULTS.ranks, ...(v.ranks || {}) } } : clone(DEFAULTS); }
  catch { return clone(DEFAULTS); }
}
export const live = () => cfg || (cfg = read());

export function setLive(patch) {
  const next = typeof patch === "function" ? patch(live()) : { ...live(), ...patch };
  cfg = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  applyLive(next);
  subs.forEach(f => f(next));
  pushConfigRemote(next); // admin-only call site (see its own comment below)
}
export const resetLive = () => setLive(clone(DEFAULTS));

// This config controls what every VISITOR sees and plays, not just the admin — so unlike the
// player-owned wallet/orders/club-data tables, it has to be readable by anyone, including a
// visitor with no account at all, and it is pulled on every tab (site and admin alike), not just
// once at sign-in. See supabase/admin_config.sql. Writing it (pushConfigRemote, called only from
// setLive above, which only admin.html ever calls) needs the Live Support operator key — a
// visitor's browser can pull but never push.
async function rpcPublic(path, { method = "GET", body } = {}) {
  if (!SUPPORT_SUPABASE.url || !SUPPORT_SUPABASE.anonKey) throw new Error("no backend configured");
  const r = await fetch(`${SUPPORT_SUPABASE.url}/rest/v1${path}`, {
    method, headers: { "Content-Type": "application/json", apikey: SUPPORT_SUPABASE.anonKey, Authorization: `Bearer ${SUPPORT_SUPABASE.anonKey}` },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && (j.message || j.msg)) || "request failed");
  return j;
}
function pushConfigRemote(data) {
  const key = getOpKey(); if (!key) return;
  rpcPublic("/rpc/admin_set_config", { method: "POST", body: { p_key: key, p_data: data } }).catch(() => {});
}
async function pullConfigRemote() {
  try {
    const rows = await rpcPublic("/admin_config?id=eq.1&select=data,updated_at");
    return (rows && rows[0]) || null;
  } catch { return null; }
}

// Re-render hook: returns the config and changes whenever the panel (this tab, another tab, or
// — via the Supabase poll below — another admin's browser/device entirely) saves.
let lastRemoteAt = 0;
export function useLive() {
  const [, setV] = useState(0);
  useEffect(() => {
    const f = () => setV(v => v + 1);
    const st = e => { if (e.key === KEY) { cfg = read(); applyLive(cfg); subs.forEach(g => g(cfg)); } };
    subs.add(f); window.addEventListener("storage", st);
    // Pulls the shared config from Supabase every 45s (was 15s — this is the single heaviest
    // poll in the app, since EVERY visitor runs it, signed in or not; a live config change
    // reaching every open tab within 45s instead of 15s is an easy trade for a 3x cut in the
    // single biggest source of background load) and adopts it when it's newer than the last one
    // this browser applied — this is what lets an admin's change on a DIFFERENT browser/device
    // reach this one. Silent no-op if unreachable or not yet migrated: the site keeps running on
    // whatever this browser already has, same as before.
    let cancelled = false;
    const tick = () => pullConfigRemote().then(row => {
      if (cancelled || !row) return;
      const at = new Date(row.updated_at).getTime();
      if (at <= lastRemoteAt) return;
      lastRemoteAt = at;
      const next = { ...clone(DEFAULTS), ...row.data, rtp: { ...DEFAULTS.rtp, ...(row.data.rtp || {}) }, rates: { ...DEFAULT_RATES, ...(row.data.rates || {}) }, antiDrain: { ...DEFAULTS.antiDrain, ...(row.data.antiDrain || {}) }, welcomeBonus: { ...DEFAULTS.welcomeBonus, ...(row.data.welcomeBonus || {}) }, draft: { ...DRAFT_DEFAULTS, ...(row.data.draft || {}), rewards: (row.data.draft?.rewards || DRAFT_DEFAULTS.rewards).slice() }, vip: { ...DEFAULTS.vip, ...(row.data.vip || {}) }, ranks: { ...DEFAULTS.ranks, ...(row.data.ranks || {}) } };
      cfg = next;
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
      applyLive(next);
      subs.forEach(g => g(next));
    });
    tick(); const t = setInterval(tick, 45000);
    return () => { cancelled = true; clearInterval(t); subs.delete(f); window.removeEventListener("storage", st); };
  }, []);
  return live();
}

// ---- applying the config to the data modules ----
const BASE = {
  packs: Object.fromEntries(PACKS.map(p => [p.id, { coins: p.coins, points: p.points, blurb: p.blurb, perAccount: p.perAccount, guarantee: p.guarantee, floor: p.floor || 0, min: p.min }])),
  slots: clone(SLOTS),
  prizes: clone(PRIZES),
  dbLen: DB.length,
  sbcLen: CHALLENGES.length,
  packLen: PACKS.length,
};

// The Admin panel's Drop Rate Matrix: 6 rating/tier buckets (per-card chance, in %), plus up
// to 3 "Featured Boost" players with their own exact chance. Buckets are auto-normalized to
// the 100% left after the boosts, so the numbers shown always match what openPack draws —
// the store's own "Pack probabilities" modal reads this exact table (SLOTS[id]).
export function slotsFromBuckets(buckets, boosts, n) {
  n = Math.max(1, n || 1);
  const list = (boosts || []).filter(b => b.pid && +b.pct > 0);
  const boostPerSlot = list.reduce((a, b) => a + (+b.pct / n), 0);
  const room = Math.max(0, 100 - boostPerSlot);
  const total = DROP_BUCKETS.reduce((a, k) => a + (+buckets?.[k] || 0), 0) || 1;
  const scale = room / total;
  const base = {};
  for (const k of DROP_BUCKETS) { const v = (+buckets?.[k] || 0) * scale; if (v > 0) base[k] = v; }
  return Array.from({ length: n }, () => {
    const slot = { ...base };
    for (const b of list) slot[`p:${b.pid}`] = (slot[`p:${b.pid}`] || 0) + (+b.pct / n);
    return slot;
  });
}
// Average per-card chance of each bucket in the built-in tables (the slider start, and what
// "Reset to defaults" restores) — folds the finer built-in categories into their bucket.
export function bucketsOf(id) {
  const slots = SLOTS[id] || [], n = slots.length || 1;
  const sum = ks => +(slots.reduce((a, s) => a + ks.reduce((b, k) => b + (s[k] || 0), 0), 0) / n).toFixed(2);
  return {
    silver: sum(["silver", "silverRare", "bronze", "bronzeRare"]),
    gold: sum(["gold"]), rareGold: sum(["rareGold"]), topStars: sum(["topStars"]),
    special: sum(["special", "featured"]), icon: sum(["icon", "legend"]),
  };
}

// The Pack Builder / Player Odds matrix: one exact drop chance per database player, in %,
// for one specific pack. Every item slot of the pack draws from the same full distribution
// (so "this player's chance in this pack" is a single number, not one per item) — normalized
// to sum to exactly 100% regardless of what the admin's raw numbers add up to, the same way
// slotsFromBuckets normalizes bucket shares, so the store's own odds always match the draw.
export function slotsFromPlayerOdds(odds, n) {
  n = Math.max(1, n || 1);
  const entries = Object.entries(odds || {}).filter(([, v]) => +v > 0);
  const total = entries.reduce((a, [, v]) => a + +v, 0) || 1;
  const scale = 100 / total;
  const slot = {};
  for (const [pid, v] of entries) slot[`p:${pid}`] = +v * scale;
  return Array.from({ length: n }, () => ({ ...slot }));
}

export const THEMES = {
  gold: { label: "Gold", look: "gold-rare", theme: { a: "#fcd34d", b: "#f59e0b" } },
  neon: { label: "Neon", look: "season-stars", theme: { a: "#22d3ee", b: "#a855f7" } },
  marble: { label: "Legend marble", look: "legend-guarantee", theme: { a: "#fde68a", b: "#f472b6" } },
};

function applyLive(c) {
  // packs: built-in edits
  PACKS.length = BASE.packLen;
  const minRatings = {};
  for (const p of PACKS) {
    const b = BASE.packs[p.id], o = c.packs?.[p.id] || {};
    p.coins = o.coins ?? b.coins; p.points = o.points ?? b.points; p.blurb = o.blurb ?? b.blurb;
    p.perAccount = o.perAccount === "" || o.perAccount == null ? b.perAccount : o.perAccount || undefined;
    const n = (BASE.slots[p.id] || []).length;
    SLOTS[p.id] = o.playerOdds && Object.keys(o.playerOdds).length ? slotsFromPlayerOdds(o.playerOdds, n)
      : o.dropRates ? slotsFromBuckets(o.dropRates, o.boosts, n) : clone(BASE.slots[p.id] || []);
    const floor = o.minRating === "" || o.minRating == null ? (b.floor || 0) : +o.minRating || 0;
    p.floor = floor; p.min = floor > 0 ? `${floor}+` : b.min;
    if (floor > 0) minRatings[p.id] = floor;
    // FC-ZONE VIP early access / VIP-only packs (spec section 7) — the real gate is
    // check_vip_pack_access (supabase/vip.sql, src/vip.js), reading these same fields straight
    // from admin_config; copied onto the PACKS entry too so the Store can show a lock badge.
    p.vipOnly = !!o.vipOnly; p.earlyAccessUntil = o.earlyAccessUntil || null; p.maxVipOpensPerDay = o.maxVipOpensPerDay || null;
  }
  for (const k of Object.keys(packById)) if (!BASE.packs[k]) delete packById[k];
  // packs: made in the panel
  for (const cp of c.customPacks || []) {
    const t = THEMES[cp.theme] || THEMES.gold, words = cp.name.trim().split(/\s+/);
    const pack = {
      id: cp.id, tab: cp.tab || "promo", name: cp.name, short: words[0], tier: "Z1 Special", custom: true,
      items: cp.items, rare: Math.min(cp.items, 3), guarantee: cp.guarantee || `${cp.items} players`, min: cp.min || "75+",
      blurb: cp.blurb || "A special pack from the Z1 team.", coins: cp.coins, points: cp.points, perAccount: cp.perAccount || undefined,
      theme: t.theme,
    };
    PACKS.push(pack); packById[pack.id] = pack;
    SLOTS[pack.id] = cp.playerOdds && Object.keys(cp.playerOdds).length ? slotsFromPlayerOdds(cp.playerOdds, cp.items) : slotsFromBuckets(cp.dropRates, cp.boosts, cp.items);
    LOOKS[pack.id] = { ...LOOKS[t.look], kicker: "Z1 Special", title: words.length > 1 ? [words.slice(0, -1).join(" "), words[words.length - 1]] : [words[0]], badge: `${cp.items} items` };
    if (cp.minRating) { pack.floor = +cp.minRating; minRatings[pack.id] = +cp.minRating; }
  }
  setMinRatings(minRatings);
  // custom cards join the local database (packs, Draft, Evolution Rush)
  DB.length = BASE.dbLen;
  for (const p of c.players || []) DB.push({ ...p, stats: p.stats || statLine(p.pos, p.rating) });
  refreshPool(c.weekly);
  // custom squad challenges
  CHALLENGES.length = BASE.sbcLen;
  for (const k of Object.keys(challengeById)) if (!CHALLENGES.some(x => x.id === k)) delete challengeById[k];
  for (const s of c.sbcs || []) { const ch = makeChallenge(s); CHALLENGES.push(ch); challengeById[ch.id] = ch; }
  // bonus wheel sectors (always 8, same colours)
  PRIZES.forEach((p, i) => {
    const b = BASE.prizes[i], o = c.wheel?.[i];
    Object.assign(p, b, o ? { label: o.label, sub: o.sub, weight: +o.weight || 0, ...(b.coins != null ? { coins: +o.coins || 0 } : {}) } : {});
  });
  // arcade maths
  // RTP from the panel is a test mode for admins only: visitors always play the default RTP,
  // so what they see in each game is what they get.
  applyArcade(adminView ? c.rtp : DEFAULTS.rtp, c.antiDrain);
  // The Draft's economy (entry cost, stage prizes, win modifier) always applies for everyone —
  // unlike arcade RTP, it isn't kept as an admin-only test mode.
  applyDraftConfig(c.draft || DRAFT_DEFAULTS);
  setSellOverrides(c.sellOverrides || {});
  localizePacks();
}

let adminView = false;
// Called by App whenever the signed-in account changes.
export function setAdminView(on) { if (on === adminView) return; adminView = on; applyLive(live()); subs.forEach(f => f(live())); }
export const isAdminView = () => adminView;

// Run once before the first render.
export function initLive() { applyLive(live()); }

// ---- promo codes ----
export function findPromo(code) {
  const c = (code || "").trim().toUpperCase(), p = (live().promos || []).find(x => x.code === c);
  if (!p) return null;
  const expired = p.expires && Date.now() > p.expires, full = p.limit && p.used >= p.limit;
  return { ...p, ok: p.active && !expired && !full, why: !p.active ? "This code is switched off." : expired ? "This code has expired." : full ? "This code has no activations left." : "" };
}
export const usePromo = code => setLive(c => ({ ...c, promos: c.promos.map(p => (p.code === code ? { ...p, used: (p.used || 0) + 1 } : p)) }));
