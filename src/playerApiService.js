// Player data service.
//
// loadPlayers() resolves to { source, players } and never throws:
//   - PLAYER_SOURCE "thesportsdb": fetches every REAL_ROSTER entry from TheSportsDB (player search,
//     then the club for its badge), turns them into Z1 cards and caches the result in
//     localStorage for PLAYER_CACHE_DAYS, so packs don't spend the rate limit.
//   - Anything fails (offline, blocked by an embedded preview, 429, bad JSON): the local database
//     is used instead, with no error on screen — still real players, just fetched offline.
// Requests are sequential and spaced to stay under the free key's 30 requests a minute.
import LOCAL from "./db/players.json";
import { PLAYER_SOURCE, THESPORTSDB_KEY, PLAYER_CACHE_DAYS, REAL_ROSTER, ICON_ROSTER } from "./config.js";
import { stats, tierOf } from "./players.js";

// v2: bumped once (2026-12-07) to force every visitor's browser to drop a stale cache that could
// still hold a player fetched before the soccer-only filter existed, or a roster entry since
// removed from REAL_ROSTER/ICON_ROSTER (seen in practice: a baseball player's photo, cached under
// a name no longer in the roster, kept reappearing in packs and as a pack's "best player" icon).
const CACHE_KEY = "pp_player_api_v2";
const BASE = `https://www.thesportsdb.com/api/v1/json/${THESPORTSDB_KEY}`;
const GAP_MS = 2100;                       // ~28 requests a minute
const TIMEOUT_MS = 6000;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const local = () => ({ source: "local", players: LOCAL });

async function getJson(url) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: ctl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

function readCache() {
  try {
    const c = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (!c || c.source !== PLAYER_SOURCE || !Array.isArray(c.players) || !c.players.length) return null;
    if (Date.now() - c.at > PLAYER_CACHE_DAYS * 864e5) return null;
    return c;
  } catch { return null; }
}
const writeCache = players => { try { localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), source: PLAYER_SOURCE, players })); } catch {} };

// TheSportsDB player + team -> Z1 card shape (the same fields as src/db/players.json).
function toCard(entry, pl, team, isIcon) {
  const parts = (pl.strPlayer || entry.q.replace(/_/g, " ")).split(" ");
  const name = parts.length > 1 ? parts.slice(1).join(" ") : parts[0], first = parts.length > 1 ? parts[0] : "";
  const nationName = pl.strNationality || "";
  return {
    pid: `tsdb-${pl.idPlayer}`,
    first, name,
    rating: entry.rating, pos: entry.pos,
    tier: tierOf(entry.rating, isIcon),
    rare: entry.rating >= 84,
    nation: `n:${nationName.toLowerCase()}`, nationName,
    club: `t:${pl.idTeam || pl.strTeam || "free"}`, clubName: team?.strTeam || pl.strTeam || "",
    badge: team?.strBadge || null,
    cutout: pl.strCutout || pl.strRender || pl.strThumb || null,
    stats: stats(entry.pos, entry.rating),
    real: true,
    icon: !!isIcon,
  };
}

async function fromRoster(list, isIcon, onProgress, out, teams) {
  for (const entry of list) {
    // One player's request failing (timeout, a single rate-limited call, bad data) must not
    // abort the whole roster — skip just that player and keep going, so a shared free API key
    // having an off moment still leaves most of the roster fetched live instead of falling back
    // to the offline database entirely.
    try {
      const data = await getJson(`${BASE}/searchplayers.php?p=${encodeURIComponent(entry.q)}`);
      // Only ever accept a Soccer result. TheSportsDB's search is a name match across every sport
      // it covers, so a name with no footballer of that name (common for youth/fringe players) can
      // otherwise return some unrelated athlete from another sport entirely (seen in practice: a
      // baseball player's photo on a football card) — better to skip the player than show that.
      const pl = (data?.player || []).find(x => /soccer/i.test(x.strSport || ""));
      if (!pl) { await sleep(GAP_MS); continue; }
      let calls = 1;
      if (pl?.idTeam && !teams.has(pl.idTeam)) {
        await sleep(GAP_MS / 2);
        try { const t = await getJson(`${BASE}/lookupteam.php?id=${pl.idTeam}`); teams.set(pl.idTeam, t?.teams?.[0] || null); } catch { teams.set(pl.idTeam, null); }
        calls = 2;
      }
      out.push(toCard(entry, pl, teams.get(pl.idTeam) || null, isIcon));
      onProgress?.([...out]);              // packs can use the first real players right away
      await sleep(GAP_MS * calls - (calls === 2 ? GAP_MS / 2 : 0));
    } catch (e) {
      if (import.meta.env?.DEV) console.warn("[players] skipped", entry.q, e);
      await sleep(GAP_MS);
    }
  }
}

async function fromTheSportsDB(onProgress) {
  const out = [], teams = new Map();
  await fromRoster(REAL_ROSTER, false, onProgress, out, teams);
  await fromRoster(ICON_ROSTER, true, onProgress, out, teams);
  return out;
}

export function cachedPlayers() {
  const c = PLAYER_SOURCE === "local" ? null : readCache();
  return c ? { source: c.source, players: c.players } : null;
}

// onProgress(players) is called after every player fetched, so the first cards show within seconds.
export async function loadPlayers(onProgress) {
  if (PLAYER_SOURCE === "local") return local();
  const c = cachedPlayers();
  if (c) return c;
  if (PLAYER_SOURCE === "thesportsdb") {
    const players = await fromTheSportsDB(onProgress).catch(() => []);
    if (!players.length) return local();
    // Only cache a reasonably complete roster; a thin one (heavy rate-limiting) should retry
    // on the next visit instead of being stuck for a week.
    if (players.length >= (REAL_ROSTER.length + ICON_ROSTER.length) * 0.5) writeCache(players);
    return { source: "thesportsdb", players };
  }
  return local();
}
