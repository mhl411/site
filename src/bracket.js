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
// One fixed demo tournament: 4 groups of 4 real clubs each (factual grouping only, same
// already-established convention as src/players.js's REAL_CLUB_LEAGUES — no competition
// branding, crests or copied odds). Stages: predict each group's 1st and 2nd place (8 picks),
// then the 4 fixed-bracket quarterfinals, 2 semifinals and the final (7 more picks) — 15 total,
// start to final, matching the project spec's own reward ladder.
const GROUPS = [
  { id: "A", label: "Group A", teams: [{ id: "mci", name: "Manchester City" }, { id: "liv", name: "Liverpool" }, { id: "avl", name: "Aston Villa" }, { id: "new", name: "Newcastle United" }] },
  { id: "B", label: "Group B", teams: [{ id: "ars", name: "Arsenal" }, { id: "mun", name: "Manchester United" }, { id: "che", name: "Chelsea" }, { id: "tot", name: "Tottenham Hotspur" }] },
  { id: "C", label: "Group C", teams: [{ id: "rma", name: "Real Madrid" }, { id: "bar", name: "Barcelona" }, { id: "atm", name: "Atletico Madrid" }, { id: "bay", name: "Bayern Munich" }] },
  { id: "D", label: "Group D", teams: [{ id: "bvb", name: "Borussia Dortmund" }, { id: "psg", name: "Paris Saint-Germain" }, { id: "int", name: "Inter Milan" }, { id: "mil", name: "AC Milan" }] },
];
// id -> { label, round, slotA, slotB } — slots are either "<group>1"/"<group>2" (that group's
// predicted 1st/2nd place) or "<stageId>" (that stage's predicted winner), same shape the
// server-side bracket_stages_json carries so the client and the SQL migration agree on it.
const STAGES = [
  { id: "A1", label: "Group A · 1st place", round: "group", group: "A", place: 1 },
  { id: "A2", label: "Group A · 2nd place", round: "group", group: "A", place: 2 },
  { id: "B1", label: "Group B · 1st place", round: "group", group: "B", place: 1 },
  { id: "B2", label: "Group B · 2nd place", round: "group", group: "B", place: 2 },
  { id: "C1", label: "Group C · 1st place", round: "group", group: "C", place: 1 },
  { id: "C2", label: "Group C · 2nd place", round: "group", group: "C", place: 2 },
  { id: "D1", label: "Group D · 1st place", round: "group", group: "D", place: 1 },
  { id: "D2", label: "Group D · 2nd place", round: "group", group: "D", place: 2 },
  { id: "qf1", label: "Quarterfinal 1", round: "qf", slotA: "A1", slotB: "B2" },
  { id: "qf2", label: "Quarterfinal 2", round: "qf", slotA: "B1", slotB: "A2" },
  { id: "qf3", label: "Quarterfinal 3", round: "qf", slotA: "C1", slotB: "D2" },
  { id: "qf4", label: "Quarterfinal 4", round: "qf", slotA: "D1", slotB: "C2" },
  { id: "sf1", label: "Semifinal 1", round: "sf", slotA: "qf1", slotB: "qf2" },
  { id: "sf2", label: "Semifinal 2", round: "sf", slotA: "qf3", slotB: "qf4" },
  { id: "final", label: "Final", round: "final", slotA: "sf1", slotB: "sf2" },
];
const DEMO_TOURNAMENT = {
  id: "demo-bracket-1", title: "Z1 Bracket — Winter Cup", competitionLabel: "Z1 invitational, 16 clubs",
  groupSize: 4, groups: GROUPS, stages: STAGES, actualResults: null,
  lockAt: new Date(Date.now() + 5 * 86400000).toISOString(), status: "open",
};
export const REWARD_LADDER = { 0: 1000000, 1: 500000, "2to3": 100000, "4plus": 0 };
export function rewardFor(mistakes) {
  if (mistakes === 0) return REWARD_LADDER[0];
  if (mistakes === 1) return REWARD_LADDER[1];
  if (mistakes >= 2 && mistakes <= 3) return REWARD_LADDER["2to3"];
  return 0;
}
// Teams eligible for a given stage's picker, resolved from the fixed demo bracket graph so the
// UI can walk group picks into later rounds the same way the server's settle function compares
// node-by-node (it never re-derives the graph itself either — both sides just read picks_json).
export function optionsFor(stage, stages, groups, picks) {
  if (stage.round === "group") return groups.find(g => g.id === stage.group)?.teams || [];
  const resolve = slotId => {
    if (/^[A-D][12]$/.test(slotId)) { const pick = picks[slotId]; const g = groups.find(x => x.id === slotId[0]); return g?.teams.find(t => t.id === pick) || null; }
    const pick = picks[slotId]; const prev = stages.find(s => s.id === slotId); if (!prev) return null;
    const opts = optionsFor(prev, stages, groups, picks); return opts.find(t => t.id === pick) || null;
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
    for (const g of GROUPS) { const shuffled = [...g.teams].sort(() => Math.random() - 0.5); actual[`${g.id}1`] = shuffled[0].id; actual[`${g.id}2`] = shuffled[1].id; }
    const winnerOf = stageId => { const s = STAGES.find(x => x.id === stageId); const opts = optionsFor(s, STAGES, GROUPS, actual); return opts[Math.floor(Math.random() * opts.length)]?.id; };
    for (const s of STAGES.filter(x => x.round !== "group")) actual[s.id] = winnerOf(s.id);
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
