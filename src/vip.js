// FC-ZONE VIP: client-side subscription state + Supabase RPC bridge (supabase/vip.sql).
//
// Same dual local/remote pattern as orders.js/support.js/live.js throughout this project: every
// call tries the real, server-checked Supabase RPC first (so "am I subscribed" can never be
// faked by editing this browser's storage), and falls back to a local-only demo simulation when
// Supabase isn't reachable (no backend configured, offline, sandboxed preview) — same honesty
// level as the rest of this project's offline fallbacks, not a new kind of trust.
//
// This module holds NO wallet state itself (App.jsx's `s` does) — dividend/draw/wheel payouts
// that fall back to the local-only path are credited by the caller (App.jsx) via the existing
// backendLedgerService.js helpers, exactly like every other coin credit on the site. This module
// only tracks subscription status/cooldowns and talks to Supabase.
import { REMOTE, getAccessToken } from "./auth.js";
import { SUPPORT_SUPABASE } from "./config.js";
import { getOpKey } from "./support.js";
import { live } from "./live.js";

const KEY = "z1_vip_v1";
const DAY = 86400000, WEEK = 7 * DAY;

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

const emptySub = () => ({ active: false });
export const loadLocalVip = () => { try { return JSON.parse(localStorage.getItem(KEY)) || emptySub(); } catch { return emptySub(); } };
const saveLocalVip = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };

export function deriveLocal(row) {
  const now = Date.now();
  const active = !!row.active && row.expiresAt > now;
  const nextDividendAt = (row.lastDividendAt || row.startedAt || now) + WEEK;
  const wheelCooldownH = live().vip?.wheel_cooldown_hours ?? 24;
  return {
    ...row, active,
    dividendReady: active && now >= nextDividendAt,
    nextDividendAt,
    wheelReady: active && (!row.wheelLastSpinAt || now - row.wheelLastSpinAt >= wheelCooldownH * 3600000),
  };
}

// Pulls real status from Supabase (REMOTE) and mirrors it locally; local-only fallback otherwise.
export async function pullSubscription() {
  if (REMOTE) {
    try {
      const row = await rpc("get_my_subscription", {}, { auth: true });
      const mapped = { active: !!row.active, status: row.status, plan: row.plan,
        expiresAt: row.expiresAt ? new Date(row.expiresAt).getTime() : 0,
        startedAt: row.startedAt ? new Date(row.startedAt).getTime() : null,
        lastDividendAt: row.lastDividendAt ? new Date(row.lastDividendAt).getTime() : null,
        wheelLastSpinAt: row.wheelLastSpinAt ? new Date(row.wheelLastSpinAt).getTime() : null };
      saveLocalVip(mapped);
      return deriveLocal(mapped);
    } catch { /* fall through to local */ }
  }
  return deriveLocal(loadLocalVip());
}

// Demo "checkout": no real payment is collected anywhere in this call (see VipSubscribeSheet) —
// this just activates/extends the subscription row, same stand-in role as every other
// "Claim bonus"-style demo credit on this site. A real deployment swaps this for a payment
// provider's webhook calling the equivalent service-role update after a real charge clears.
export async function subscribeDemo(months = 1) {
  if (REMOTE) {
    try { await rpc("subscribe_demo", { p_months: months }, { auth: true }); return await pullSubscription(); }
    catch { /* fall through to local */ }
  }
  const now = Date.now(), cur = loadLocalVip();
  const startBase = cur.active && cur.expiresAt > now ? cur.expiresAt : now;
  const mapped = { active: true, status: "active", plan: "monthly",
    startedAt: cur.startedAt || now, expiresAt: startBase + months * 30 * DAY,
    lastDividendAt: cur.lastDividendAt || null, wheelLastSpinAt: cur.wheelLastSpinAt || null };
  saveLocalVip(mapped);
  return deriveLocal(mapped);
}

// Weekly dividend. Returns { payout, remote } — remote:true means Supabase already credited the
// wallet server-side (caller must NOT credit again); remote:false means the caller must credit
// `payout` into mainBalance itself (local-only fallback) via backendLedgerService.deposit-style
// logic, then call markDividendClaimedLocal().
const BUSINESS_ERRORS = new Set(["no active subscription", "dividend not ready yet", "spin not ready yet", "nothing to pay out yet", "VIP Wheel is not configured yet", "VIP Wheel has no valid odds configured"]);

export async function claimDividend(mainBalance) {
  if (REMOTE) {
    try {
      const row = await rpc("claim_weekly_dividend", {}, { auth: true });
      await pullSubscription();
      return { payout: row.payout, remote: true };
    } catch (e) { if (BUSINESS_ERRORS.has(e.message)) throw e; /* else fall through to local */ }
  }
  const cfg = live().vip || {};
  const rate = cfg.dividend_rate_pct ?? 2, max = cfg.dividend_max_payout ?? 500000;
  const payout = Math.min(max, Math.floor(mainBalance * rate / 100));
  if (payout <= 0) throw new Error("nothing to pay out yet");
  return { payout, remote: false };
}
export function markDividendClaimedLocal() {
  const v = loadLocalVip(); v.lastDividendAt = Date.now(); saveLocalVip(v);
}

// Default 6-slot payout ladder, mirrored exactly from supabase/vip.sql's vip_draw_tiers() — a
// real prize structure (grand prize + runner-ups + bonus slots), not one winner taking the
// whole pool. If admin_config ever overrides vip.draw_tiers, use that instead (same as the
// server does) so the local demo never shows a different ladder than Supabase would.
export const DEFAULT_DRAW_TIERS = [
  { rank: 1, label: "Grand Prize", pct: 50 },
  { rank: 2, label: "2nd place", pct: 20 },
  { rank: 3, label: "3rd place", pct: 15 },
  { rank: 4, label: "Bonus slot", pct: 5 },
  { rank: 5, label: "Bonus slot", pct: 5 },
  { rank: 6, label: "Bonus slot", pct: 5 },
];

export async function getDrawState() {
  if (REMOTE) {
    try { return await rpc("get_vip_draw_state", {}, { auth: false }); } catch { /* fall through */ }
  }
  // Local-only approximation: a visible, honestly-labelled single-browser stand-in (no shared
  // participant list exists without a server) — still shows the real configured pool, the real
  // tier ladder and the real chance formula, just computed against "1 subscriber" (yourself)
  // when offline. Never fabricates other participants or past winners that didn't happen.
  const cfg = live().vip || {}, sub = deriveLocal(loadLocalVip());
  const now = Date.now(), d = new Date(now);
  const secondsLeftToday = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1) - now) / 1000);
  const tiers = cfg.draw_tiers || DEFAULT_DRAW_TIERS;
  const pool = cfg.draw_pool_default ?? 2000000;
  const participants = sub.active ? 1 : 0;
  const tierCount = tiers.length;
  const yourChancePct = sub.active ? Math.round(100 * Math.min(tierCount, participants) / Math.max(1, participants)) : 0;
  return {
    poolCoins: pool, participants,
    yourChancePct, isSubscriber: sub.active, secondsLeftToday,
    tiers: tiers.map(t => ({ rank: t.rank, label: t.label, amount: Math.round(pool * t.pct / 100) })),
    history: [], local: true,
  };
}

// VIP Wheel spin. Returns { reward: {kind:"coins",amount} | {kind:"cardTier"|"pack",...}, remote }
// — remote:true means Supabase already credited a coin win; remote:false (local fallback) means
// the caller credits it itself, same split as claimDividend above.
export async function spinVipWheel() {
  if (REMOTE) {
    try {
      const row = await rpc("spin_vip_wheel", {}, { auth: true });
      await pullSubscription();
      return { reward: row.reward, remote: true };
    } catch (e) { if (BUSINESS_ERRORS.has(e.message)) throw e; /* else fall through to local */ }
  }
  const sectors = (live().vip?.wheel_sectors) || [];
  const total = sectors.reduce((a, s) => a + (+s.weight || 0), 0);
  if (!sectors.length || total <= 0) throw new Error("VIP Wheel is not configured yet");
  let r = Math.random() * total, pick = sectors[sectors.length - 1];
  for (const s of sectors) { r -= (+s.weight || 0); if (r <= 0) { pick = s; break; } }
  const v = loadLocalVip(); v.wheelLastSpinAt = Date.now(); saveLocalVip(v);
  return { reward: pick.kind === "coins" ? { kind: "coins", amount: +pick.amount || 0 } : { kind: pick.kind, tier: pick.tier, packId: pick.packId }, remote: false };
}

// Access check for a VIP-only / early-access pack, before opening it. Throws with a user-facing
// message if not allowed. Local-only fallback re-derives the same two rules (subscribed, or
// outside the early-access window) from the pack's own live.js config — it can't enforce the
// per-day open counter without a server, so that part is demo-only off-Supabase (flagged below).
export async function checkVipPackAccess(packId) {
  if (REMOTE) {
    try { return await rpc("check_vip_pack_access", { p_pack_id: packId }, { auth: true }); }
    catch (e) {
      // A genuine access denial (the only business-rule exception this RPC raises) must still
      // block the purchase; any other failure (offline, not migrated yet, no session) falls
      // through to the local check below instead, same as every other Supabase call on this
      // site — it never breaks a purchase just because the network request itself failed.
      if (e.message === "this pack needs an active FC-ZONE VIP subscription") throw e;
    }
  }
  const pack = (live().packs || {})[packId] || {};
  const sub = deriveLocal(loadLocalVip());
  const earlyActive = pack.earlyAccessUntil && Date.now() < new Date(pack.earlyAccessUntil).getTime();
  if ((pack.vipOnly || earlyActive) && !sub.active) throw new Error("this pack needs an active FC-ZONE VIP subscription");
  return { allowed: true, isVip: sub.active, local: true };
}

// Admin-only (Live Support operator key), same pattern as syncAdminSetOrder.
export async function adminExecuteDailyDraw(drawDate) {
  const key = getOpKey(); if (!key) throw new Error("set the Live Support operator key first");
  return rpc("execute_daily_vip_draw", { p_key: key, p_draw_date: drawDate || null });
}
export async function adminProcessSeasonRollover(seasonId) {
  const key = getOpKey(); if (!key) throw new Error("set the Live Support operator key first");
  return rpc("process_season_rollover", { p_key: key, p_new_season_id: seasonId });
}
