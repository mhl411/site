// LiveOps config: everything the Admin panel changes. Stored in localStorage "z1_liveops_v1",
// applied in place to the site's data modules (packs, odds, players, challenges, wheel, arcade),
// and broadcast to every open tab, so a change shows on the site at once without a reload.
// Demo only: the role check runs in the browser. A real deployment must check roles on a server.
import { localizePacks } from "./i18n.js";
import { useEffect, useState } from "react";
import { PACKS, packById } from "./data.js";
import { SLOTS, refreshPool } from "./odds.js";
import DB from "./db/players.json";
import { CHALLENGES, challengeById, makeChallenge } from "./sbc.js";
import { PRIZES } from "./components/BonusWheel.jsx";
import { LOOKS } from "./packLooks.js";
import { applyArcade } from "./arcadeEconomy.js";
import { stats as statLine } from "./players.js";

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
  rtp: { penalty: 90, crossbar: 61.2, plinko: 90.2, evolution: 90 },
  antiDrain: { from: 500000, cut: 5 },
  wheel: null,               // [{ label, sub, coins, pct, weight }] x8, null = built-in sectors
  packs: {},                 // { [packId]: { coins, points, blurb, perAccount, odds: { gold, weekly, star, legend } | null } }
  customPacks: [],           // packs made in the panel
  weekly: null,              // [pid x4] Stars of the Week, null = weekly rotation
  players: [],               // custom cards
  sbcs: [],                  // custom squad challenges
  promos: [],                // { code, type: discount|coins|draft|spin, value, limit, used, expires, active, createdAt }
};

let cfg = null;
const subs = new Set();
const clone = v => JSON.parse(JSON.stringify(v));
function read() {
  try { const v = JSON.parse(localStorage.getItem(KEY)); return v ? { ...clone(DEFAULTS), ...v, rtp: { ...DEFAULTS.rtp, ...(v.rtp || {}) }, rates: { ...DEFAULT_RATES, ...(v.rates || {}) }, antiDrain: { ...DEFAULTS.antiDrain, ...(v.antiDrain || {}) } } : clone(DEFAULTS); }
  catch { return clone(DEFAULTS); }
}
export const live = () => cfg || (cfg = read());

export function setLive(patch) {
  const next = typeof patch === "function" ? patch(live()) : { ...live(), ...patch };
  cfg = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
  applyLive(next);
  subs.forEach(f => f(next));
}
export const resetLive = () => setLive(clone(DEFAULTS));

// Re-render hook: returns the config and changes whenever the panel (this or another tab) saves.
export function useLive() {
  const [, setV] = useState(0);
  useEffect(() => {
    const f = () => setV(v => v + 1);
    const st = e => { if (e.key === KEY) { cfg = read(); applyLive(cfg); subs.forEach(g => g(cfg)); } };
    subs.add(f); window.addEventListener("storage", st);
    return () => { subs.delete(f); window.removeEventListener("storage", st); };
  }, []);
  return live();
}

// ---- applying the config to the data modules ----
const BASE = {
  packs: Object.fromEntries(PACKS.map(p => [p.id, { coins: p.coins, points: p.points, blurb: p.blurb, perAccount: p.perAccount, guarantee: p.guarantee }])),
  slots: clone(SLOTS),
  prizes: clone(PRIZES),
  dbLen: DB.length,
  sbcLen: CHALLENGES.length,
  packLen: PACKS.length,
};

// Rarity sliders of a pack: per-card chance in % of each rare group; the rest of every slot
// keeps its normal gold / rare gold filler. The store's odds modal reads the same tables.
export function slotsFromOdds(id, odds, items) {
  const L = +odds.legend || 0, S = +odds.star || 0, W = +odds.weekly || 0, G = +odds.gold || 0;
  const rest = Math.max(0, 100 - L - S - W - G);
  const slot = { ...(L ? { legend: L } : {}), ...(S ? { star: S } : {}), ...(W ? { featured: W } : {}), ...(G ? { gold84: G } : {}), ...(rest ? { goldRare: rest * 0.35, gold: rest * 0.65 } : {}) };
  return Array.from({ length: items || (BASE.slots[id] || []).length || 6 }, () => ({ ...slot }));
}
// Average per-card chance of each group in the built-in tables (shown as the slider start).
export function oddsOf(id) {
  const slots = SLOTS[id] || [], n = slots.length || 1, sum = k => slots.reduce((a, s) => a + (s[k] || 0), 0) / n;
  return { gold: +(sum("gold84") + sum("gold85") + sum("gold86") + sum("gold81")).toFixed(1), weekly: +sum("featured").toFixed(1), star: +sum("star").toFixed(1), legend: +sum("legend").toFixed(1) };
}

export const THEMES = {
  gold: { label: "Gold", look: "gold-rare", theme: { a: "#fcd34d", b: "#f59e0b" } },
  neon: { label: "Neon", look: "season-stars", theme: { a: "#22d3ee", b: "#a855f7" } },
  marble: { label: "Legend marble", look: "legend-guarantee", theme: { a: "#fde68a", b: "#f472b6" } },
};

function applyLive(c) {
  // packs: built-in edits
  PACKS.length = BASE.packLen;
  for (const p of PACKS) {
    const b = BASE.packs[p.id], o = c.packs?.[p.id] || {};
    p.coins = o.coins ?? b.coins; p.points = o.points ?? b.points; p.blurb = o.blurb ?? b.blurb;
    p.perAccount = o.perAccount === "" || o.perAccount == null ? b.perAccount : o.perAccount || undefined;
    SLOTS[p.id] = o.odds ? slotsFromOdds(p.id, o.odds) : clone(BASE.slots[p.id] || []);
  }
  for (const k of Object.keys(packById)) if (!BASE.packs[k]) delete packById[k];
  // packs: made in the panel
  for (const cp of c.customPacks || []) {
    const t = THEMES[cp.theme] || THEMES.gold, words = cp.name.trim().split(/\s+/);
    const pack = {
      id: cp.id, tab: cp.tab || "promo", name: cp.name, short: words[0], tier: "Z1 Special", custom: true,
      items: cp.items, rare: Math.min(cp.items, 3), guarantee: cp.guarantee || `${cp.items} players`, min: cp.min || "75+",
      blurb: cp.blurb || "A special pack from the Z1-FUT team.", coins: cp.coins, points: cp.points, perAccount: cp.perAccount || undefined,
      theme: t.theme,
    };
    PACKS.push(pack); packById[pack.id] = pack;
    SLOTS[pack.id] = slotsFromOdds(pack.id, cp.odds, cp.items);
    LOOKS[pack.id] = { ...LOOKS[t.look], kicker: "Z1 Special", title: words.length > 1 ? [words.slice(0, -1).join(" "), words[words.length - 1]] : [words[0]], badge: `${cp.items} items` };
  }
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
