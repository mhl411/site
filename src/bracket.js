// Z1 "Bracket Predictions" — VIP-only, start-to-final tournament bracket game (supabase/bracket.sql).
//
// Same dual local/remote pattern as vip.js/orders.js/support.js/live.js: every call tries the
// real, server-checked Supabase RPC first (mistakes/reward can never be faked by editing this
// browser's storage, same as vip.js's subscription checks), and falls back to a local-only demo
// simulation when Supabase isn't reachable. Reward payouts that fall back to the local path are
// credited by the caller (App.jsx) via backendLedgerService.js, exactly like vip.js's dividend/
// draw/wheel local fallbacks — this module holds no wallet state itself.
import { REMOTE, getAccessToken } from "./auth.js";
import { SUPPORT_SUPABASE } from "./config.js";
import { getOpKey } from "./support.js";
import { loadLocalVip, deriveLocal } from "./vip.js";

const KEY = "z1_bracket_v1";

async function rpc(fn, args, { auth = false } = {}) {
  if (!SUPPORT_SUPABASE.url || !SUPPORT_SUPABASE.anonKey) throw new Error("no backend configured");
  const token = auth ? await getAccessToken() : null;
  if (auth && !token) throw new Error("sign in first");
  const r = await fetch(`${SUPPORT_SUPABASE.url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPPORT_SUPABASE.anonKey, Authorization: `Bearer ${token || SUPPORT_SUPABASE.anonKey}` },
    body: JSON.stringify(args || {}),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error((j && (j.message || j.msg)) || "request failed");
  return j;
}

// --- Local-only demo fixture --------------------------------------------------------------
// A plain single-elimination bracket, 16 real clubs (factual grouping only, same already-
// established convention as src/players.js's REAL_CLUB_LEAGUES — no competition branding,
// crests or copied odds), straight from the round of 16 to the champion: 8 fixed opening
// matchups (16 teams) -> 4 quarterfinals -> 2 semifinals -> 1 final = 15 stages total, matching
// the project spec's own reward ladder. No group stage.
const TEAMS = {
  mci: "Manchester City", liv: "Liverpool", avl: "Aston Villa", new: "Newcastle United",
  ars: "Arsenal", mun: "Manchester United", che: "Chelsea", tot: "Tottenham Hotspur",
  rma: "Real Madrid", bar: "Barcelona", atm: "Atletico Madrid", bay: "Bayern Munich",
  bvb: "Borussia Dortmund", psg: "Paris Saint-Germain", int: "Inter Milan", mil: "AC Milan",
};

// Club metadata for the badge: real, factual club colours (these are historical team colours,
// not logo artwork) and the club's home country (also factual, shown via that country's flag
// colours) — explicitly NOT a copy of any club's actual crest/logo, see TeamBadge in
// BracketPredictions.jsx for how this is used.
const CLUB_META = {
  mci: { c1: "#6CABDD", c2: "#1C2C5B", country: "England" },
  liv: { c1: "#C8102E", c2: "#00285E", country: "England" },
  avl: { c1: "#670E36", c2: "#95BFE5", country: "England" },
  new: { c1: "#241F20", c2: "#FFFFFF", country: "England" },
  ars: { c1: "#EF0107", c2: "#063672", country: "England" },
  mun: { c1: "#DA291C", c2: "#FBE122", country: "England" },
  che: { c1: "#034694", c2: "#FFFFFF", country: "England" },
  tot: { c1: "#132257", c2: "#FFFFFF", country: "England" },
  rma: { c1: "#FEBE10", c2: "#1B1B3A", country: "Spain" },
  bar: { c1: "#A50044", c2: "#004D98", country: "Spain" },
  atm: { c1: "#CB3524", c2: "#272E61", country: "Spain" },
  bay: { c1: "#DC052D", c2: "#0C0C0C", country: "Germany" },
  bvb: { c1: "#FDE100", c2: "#000000", country: "Germany" },
  psg: { c1: "#004170", c2: "#DA291C", country: "France" },
  int: { c1: "#0068A8", c2: "#000000", country: "Italy" },
  mil: { c1: "#FB090B", c2: "#000000", country: "Italy" },
};
export function clubMeta(id) { return CLUB_META[id] || { c1: "#6CABDD", c2: "#1B1B3A", country: "" }; }
export function clubIdFor(name) {
  const e = Object.entries(TEAMS).find(([, n]) => n === name);
  return e ? e[0] : null;
}
const team = id => ({ id, name: TEAMS[id] });
// id -> { label, round, teamA, teamB } for the fixed round-of-16 openers, or
// { label, round, slotA, slotB } (slots reference an earlier stage's predicted winner) for
// every later round — same shape the server-side bracket_stages_json carries so the client and
// the SQL migration agree on it.
const STAGES = [
  { id: "r16_1", label: "Round of 16 · 1", round: "r16", teamA: "mci", teamB: "liv" },
  { id: "r16_2", label: "Round of 16 · 2", round: "r16", teamA: "ars", teamB: "mun" },
  { id: "r16_3", label: "Round of 16 · 3", round: "r16", teamA: "rma", teamB: "bar" },
  { id: "r16_4", label: "Round of 16 · 4", round: "r16", teamA: "bvb", teamB: "psg" },
  { id: "r16_5", label: "Round of 16 · 5", round: "r16", teamA: "avl", teamB: "new" },
  { id: "r16_6", label: "Round of 16 · 6", round: "r16", teamA: "che", teamB: "tot" },
  { id: "r16_7", label: "Round of 16 · 7", round: "r16", teamA: "atm", teamB: "bay" },
  { id: "r16_8", label: "Round of 16 · 8", round: "r16", teamA: "int", teamB: "mil" },
  { id: "qf1", label: "Quarterfinal 1", round: "qf", slotA: "r16_1", slotB: "r16_2" },
  { id: "qf2", label: "Quarterfinal 2", round: "qf", slotA: "r16_3", slotB: "r16_4" },
  { id: "qf3", label: "Quarterfinal 3", round: "qf", slotA: "r16_5", slotB: "r16_6" },
  { id: "qf4", label: "Quarterfinal 4", round: "qf", slotA: "r16_7", slotB: "r16_8" },
  { id: "sf1", label: "Semifinal 1", round: "sf", slotA: "qf1", slotB: "qf2" },
  { id: "sf2", label: "Semifinal 2", round: "sf", slotA: "qf3", slotB: "qf4" },
  { id: "final", label: "Final", round: "final", slotA: "sf1", slotB: "sf2" },
];
const DEMO_TOURNAMENT = {
  id: "demo-bracket-1", title: "Z1 Bracket — Winter Cup", competitionLabel: "Z1 invitational, 16 clubs",
  stages: STAGES, actualResults: null,
  lockAt: new Date(Date.now() + 5 * 86400000).toISOString(), status: "open",
};
export const REWARD_LADDER = { 0: 1000000, 1: 500000, "2to3": 100000, "4plus": 0 };
export function rewardFor(mistakes) {
  if (mistakes === 0) return REWARD_LADDER[0];
  if (mistakes === 1) return REWARD_LADDER[1];
  if (mistakes >= 2 && mistakes <= 3) return REWARD_LADDER["2to3"];
  return 0;
}
// The (up to) two teams eligible for a given stage's picker, resolved from the fixed bracket
// graph so the UI can walk an early pick into later rounds the same way the server's settle
// function compares node-by-node (it never re-derives the graph itself either — both sides just
// read picks_json).
export function optionsFor(stage, stages, picks) {
  if (stage.round === "r16") return [team(stage.teamA), team(stage.teamB)];
  const resolve = slotId => {
    const pick = picks[slotId]; if (!pick) return null;
    const prev = stages.find(s => s.id === slotId); if (!prev) return null;
    const opts = optionsFor(prev, stages, picks); return opts.find(t => t.id === pick) || null;
  };
  return [resolve(stage.slotA), resolve(stage.slotB)].filter(Boolean);
}

const loadLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saveLocal = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

// Pulls the tournament + the caller's own prediction. Remote-first; local demo fixture otherwise.
export async function pullBracketState(tournamentId) {
  if (REMOTE) {
    try { return await rpc("get_bracket_tournament_state", { p_tournament_id: tournamentId || null }, { auth: false }); }
    catch { /* fall through to local */ }
  }
  const local = loadLocal();
  const sub = deriveLocal(loadLocalVip());
  const pred = local.prediction || null;
  const history = local.settled ? [{ tournamentId: DEMO_TOURNAMENT.id, title: DEMO_TOURNAMENT.title,
    mistakesCount: local.settled.mistakesCount, rewardAmount: local.settled.rewardAmount, settledAt: local.settled.settledAt }] : [];
  return {
    tournament: { ...DEMO_TOURNAMENT, actualResults: local.actualResults || null, status: local.settled ? "settled" : (local.locked ? "locked" : "open") },
    vipActive: sub.active,
    myPrediction: pred ? { picks: pred, mistakesCount: local.settled?.mistakesCount ?? null, rewardAmount: local.settled?.rewardAmount ?? 0, isSettled: !!local.settled, settledAt: local.settled?.settledAt || null } : null,
    rewardLadder: REWARD_LADDER, history, local: true,
  };
}

const BUSINESS_ERRORS = new Set(["FC-ZONE VIP subscription required", "predictions are closed for this tournament", "the deadline for this bracket has passed", "tournament not found"]);

export async function submitPrediction(tournamentId, picks) {
  if (REMOTE) {
    try { await rpc("submit_bracket_prediction", { p_tournament_id: tournamentId, p_picks: picks }, { auth: true }); return { ok: true, remote: true }; }
    catch (e) { if (BUSINESS_ERRORS.has(e.message) || /missing:/.test(e.message)) throw e; /* else fall through to local */ }
  }
  const sub = deriveLocal(loadLocalVip());
  if (!sub.active) throw new Error("FC-ZONE VIP subscription required");
  const local = loadLocal();
  if (local.locked || local.settled) throw new Error("predictions are closed for this tournament");
  const missing = STAGES.find(s => !picks[s.id]);
  if (missing) throw new Error(`fill in every stage before submitting (missing: ${missing.id})`);
  local.prediction = picks;
  saveLocal(local);
  return { ok: true, remote: false };
}

// Local-only demo settlement: draws a plausible random result set (if none exists yet) and scores
// the current browser's own stored prediction against it — the same "single-browser honest
// stand-in" pattern vip.js's getDrawState() already uses offline. Returns the reward so the
// caller (App.jsx) credits it via backendLedgerService, same split as claimDividend()/spinVipWheel().
export function settleLocalDemo() {
  const local = loadLocal();
  if (!local.prediction) throw new Error("submit a prediction first");
  if (local.settled) return local.settled;
  let actual = local.actualResults;
  if (!actual) {
    actual = {};
    const winnerOf = stageId => { const s = STAGES.find(x => x.id === stageId); const opts = optionsFor(s, STAGES, actual); return opts[Math.floor(Math.random() * opts.length)]?.id; };
    for (const s of STAGES) actual[s.id] = winnerOf(s.id);
    local.actualResults = actual;
  }
  const mistakes = STAGES.filter(s => local.prediction[s.id] !== actual[s.id]).length;
  const reward = rewardFor(mistakes);
  local.settled = { mistakesCount: mistakes, rewardAmount: reward, settledAt: Date.now() };
  saveLocal(local);
  return local.settled;
}

// Admin-only (Live Support operator key), same pattern as adminExecuteDailyDraw in vip.js.
export async function adminSettleTournament(tournamentId) {
  const key = getOpKey(); if (!key) throw new Error("set the Live Support operator key first");
  return rpc("settle_bracket_tournament", { p_key: key, p_tournament_id: tournamentId });
}
export async function adminLockTournament(tournamentId) {
  const key = getOpKey(); if (!key) throw new Error("set the Live Support operator key first");
  return rpc("lock_bracket_tournament", { p_key: key, p_tournament_id: tournamentId });
}
