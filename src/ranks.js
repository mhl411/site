// Z1 Rank/Status ladder (Bronze -> Diamond), by cumulative turnover — supabase/ranks.sql.
// Same dual local/remote pattern as vip.js/bracket.js: every call tries the real, server-checked
// Supabase RPC first (rank + reward amount can never be faked by editing this browser's storage,
// and the 2x VIP multiplier is always re-derived server-side from the caller's own subscription
// row — see ranks.sql's own trust-model note), and falls back to a local-only demo simulation
// when Supabase isn't reachable. This module holds no wallet state itself — a claimed reward is
// credited by the caller (App.jsx) via backendLedgerService, exactly like vip.js's dividend/draw/
// wheel local fallbacks.
import { REMOTE, getAccessToken } from "./auth.js";
import { SUPPORT_SUPABASE } from "./config.js";

const KEY = "z1_rank_turnover_v1";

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

// Mirrors supabase/ranks.sql's rank_tiers seed exactly — reward is always 1% of that tier's own
// threshold. If these two ever need to change, change both.
export const RANK_TIERS = [
  { key: "bronze", label: "Bronze", threshold: 1000000, reward: 10000 },
  { key: "silver", label: "Silver", threshold: 5000000, reward: 50000 },
  { key: "gold", label: "Gold", threshold: 15000000, reward: 150000 },
  { key: "platinum", label: "Platinum", threshold: 50000000, reward: 500000 },
  { key: "emerald", label: "Emerald", threshold: 150000000, reward: 1500000 },
  { key: "diamond", label: "Diamond", threshold: 500000000, reward: 5000000 },
];

const loadLocal = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { total: 0, claimed: [] }; } catch { return { total: 0, claimed: [] }; } };
const saveLocal = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

function deriveLocalState(local, isVip) {
  const total = local.total || 0, claimed = local.claimed || [];
  const tiers = RANK_TIERS.map(t => ({
    key: t.key, label: t.label, threshold: t.threshold, reward: t.reward,
    reached: total >= t.threshold, claimed: claimed.includes(t.key),
    claimable: total >= t.threshold && !claimed.includes(t.key),
  }));
  const current = [...tiers].reverse().find(t => t.reached);
  const next = tiers.find(t => !t.reached);
  return {
    turnover: total, isVip, currentRank: current?.label || "Unranked",
    nextRank: next ? { key: next.key, label: next.label, threshold: next.threshold, reward: next.reward } : null,
    remainingToNext: next ? next.threshold - total : 0,
    tiers, local: true,
  };
}

// Call once per real, completed activity — same shop/packs/draft/arcade categories the Turnover
// Race already uses (src/cup.js). `amount` is the REAL (non-doubled) coin amount; the 2x VIP rate
// is always applied by the server off the caller's own real subscription, never by this client.
export async function registerTurnover(source, amount) {
  if (!(amount > 0)) return;
  if (REMOTE) {
    try { await rpc("register_turnover", { p_source: source, p_amount: Math.round(amount) }, { auth: true }); return; }
    catch { /* fall through to local */ }
  }
  const v = loadLocal();
  // No server to ask for VIP status offline — the caller (App.jsx) already knows vipSub.active
  // locally, so it passes the already-doubled amount in that case (same honesty level as every
  // other local-only fallback in this project: a visible stand-in, not a hidden multiplier).
  v.total = (v.total || 0) + Math.round(amount);
  saveLocal(v);
}

export async function getRankProgress(isVipLocal) {
  if (REMOTE) {
    try { const row = await rpc("get_rank_progress_state", {}, { auth: true }); return { ...row, local: false }; }
    catch { /* fall through to local */ }
  }
  return deriveLocalState(loadLocal(), !!isVipLocal);
}

// Returns { claimed: [{key,label,reward}], totalPaid, remote }. remote:true means Supabase
// already credited the wallet server-side; remote:false means the caller must credit
// `totalPaid` into mainBalance itself (local-only fallback), same split as vip.js's claimDividend.
export async function claimRankRewards() {
  if (REMOTE) {
    try { const row = await rpc("claim_rank_rewards", {}, { auth: true }); return { ...row, remote: true }; }
    catch { /* offline, not signed in to Supabase, or not migrated yet — fall through to local */ }
  }
  const v = loadLocal(), claimed = v.claimed || [];
  const newly = RANK_TIERS.filter(t => (v.total || 0) >= t.threshold && !claimed.includes(t.key));
  if (!newly.length) return { claimed: [], totalPaid: 0, remote: false };
  v.claimed = [...claimed, ...newly.map(t => t.key)];
  saveLocal(v);
  return { claimed: newly.map(t => ({ key: t.key, label: t.label, reward: t.reward })),
    totalPaid: newly.reduce((a, t) => a + t.reward, 0), remote: false };
}
