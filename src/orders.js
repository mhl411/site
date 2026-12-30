// Simulated order pipeline for the Coin Shop. Status is derived from the time since creation,
// so orders keep progressing across reloads.
//
// Orders are mirrored to Supabase (supabase/orders.sql) so the Admin panel on one browser/device
// can see an order placed on another — the one piece of this project's demo economy that needs to
// be shared across devices for the admin workflow to make sense at all. Every write below still
// updates the local localStorage mirror first (instant UI, works offline), then tries the matching
// Supabase call in the background; a failure (not yet migrated, no network, no operator key) is
// swallowed and the local mirror stays authoritative — the site never breaks over this, same as
// the order-issue email feature below.
import { SUPPORT_SUPABASE } from "./config.js";
import { getAccessToken, REMOTE } from "./auth.js";
import { getOpKey } from "./support.js";

export const STAGES = [
  { id: "created", label: "Order created", note: "Points reserved from your wallet" },
  { id: "processing", label: "Processing", note: "Checking the order details" },
  { id: "delivering", label: "Delivering", note: "Coins on their way to your wallet" },
  { id: "completed", label: "Completed", note: "Coins credited" },
];
const OFFSETS = { instant: [0, 600, 1300, 2100], boost: [0, 1500, 3200, 5000] };

export const newOrderId = () => `#ORD-${Math.floor(10000 + Math.random() * 90000)}`;
// Admin statuses. An order with a status is moved by hand (Admin panel); without one it follows
// the timer above. "cancelled" refunds the points and never credits coins. "error" is a hold:
// the operator flagged something wrong with the order and left a message for the player; it
// does not refund (the order isn't rejected, just paused for a fix) and doesn't auto-progress.
export const ADMIN_STATUS = [
  { id: "pending", label: "Pending", stage: 0 },
  { id: "processing", label: "In progress", stage: 2 },
  { id: "completed", label: "Completed ✓", stage: 3 },
  { id: "error", label: "Needs a fix", stage: 1 },
  { id: "cancelled", label: "Cancelled", stage: 0 },
];
export const isCancelled = o => o.status === "cancelled";
export const hasIssue = o => o.status === "error" && !!o.issue;

// Orders live in their own, account-independent localStorage key — never inside a per-user
// wallet blob — so the Admin panel always sees every order from every account, and a player's
// own order history survives signing out/in or switching accounts in the same browser. Each
// order carries its own `userId`; callers filter this list by that field for a single player's
// view (see src/App.jsx's `orders`) and pass it through unfiltered for the Admin panel.
export const GLOBAL_ORDERS_KEY = "global_orders_db";
export const loadOrders = () => { try { return JSON.parse(localStorage.getItem(GLOBAL_ORDERS_KEY)) || []; } catch { return []; } };
export const saveOrders = list => { try { localStorage.setItem(GLOBAL_ORDERS_KEY, JSON.stringify(list)); } catch {} };
const upsertLocal = o => saveOrders([o, ...loadOrders().filter(x => x.id !== o.id)].slice(0, 500));
// Merges a batch of remote rows into the local mirror, keeping whichever side of each order is
// NEWER by its own `_syncedAt` stamp (supabase/orders.sql stamps one on every write) rather than
// letting remote always win — a remote row fetched just before its own write finished would
// otherwise silently revert a change the admin/player just made locally a moment earlier.
const mergeRemote = rows => {
  const local = loadOrders(), byId = new Map(local.map(o => [o.id, o]));
  rows.forEach(o => { const cur = byId.get(o.id); if (!cur || (o._syncedAt || 0) >= (cur._syncedAt || 0)) byId.set(o.id, o); });
  saveOrders([...byId.values()].sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 500));
};

// Raw call into supabase/orders.sql's RPC functions. `auth: true` sends the signed-in player's own
// Supabase token (RLS: auth.uid()); otherwise the request carries no token (the admin-side
// functions check their own operator-key argument instead, same as Live Support).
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

// Creates an order for the signed-in player. Always writes the local mirror first (so the UI
// never waits on the network), then tries Supabase in the background; a failure just leaves the
// order as local-only — the Admin panel simply won't see it on another browser until it syncs.
export function syncCreateOrder(order) {
  upsertLocal(order);
  if (REMOTE) rpc("create_order", { p_id: order.id, p_data: order }, { auth: true }).then(d => d && upsertLocal(d)).catch(() => {});
}

// Pulls the signed-in player's own orders from Supabase and merges them into the local mirror
// (so a different browser's orders for this same account show up here too). No-op, silently, if
// unreachable or not signed in remotely — the local mirror is still shown either way.
export async function pullMyOrders() {
  if (!REMOTE) return;
  try {
    const rows = await rpc("my_orders", {}, { auth: true });
    if (Array.isArray(rows) && rows.length) mergeRemote(rows);
  } catch {}
}

// Admin: pulls every order from Supabase (via the Live Support operator key) and merges into the
// local mirror. Silent no-op with no key saved, offline, or not yet migrated — admin.html keeps
// showing whatever it already has locally.
export async function pullAllOrdersAdmin() {
  const key = getOpKey(); if (!REMOTE || !key) return;
  try {
    const rows = await rpc("admin_orders_list", { p_key: key });
    if (Array.isArray(rows)) mergeRemote(rows);
  } catch {}
}

// Admin: applies a status/issue change on Supabase too (fire-and-forget — the local mirror,
// written by the caller, is what the admin UI actually shows right away).
export function syncAdminSetOrder(id, patch) {
  const key = getOpKey(); if (!REMOTE || !key) return;
  rpc("admin_set_order", { p_key: key, p_id: id, p_patch: patch }).catch(() => {});
}

// Player: applies a resubmit (fix & resend) on Supabase too, same fire-and-forget pattern.
export function syncResubmitOrder(id, fields) {
  if (!REMOTE) return;
  rpc("resubmit_order", { p_id: id, p_fields: fields }, { auth: true }).catch(() => {});
}

// Quick reasons the admin can pick for an order issue, worded around this site's own order
// (points → coins, no external account/marketplace involved) rather than any lot/gamertag flow.
// The admin console is Russian-only, so these are written in Russian directly.
export const ISSUE_TEMPLATES = [
  "Не удалось подтвердить оплату баллами по этому заказу.",
  "Данные заказа выглядят неверными — проверьте платформу и сумму и отправьте заявку заново.",
  "Обработка заказа заняла слишком много времени — пожалуйста, отправьте его снова.",
  "По этому аккаунту уже обрабатывается другая заявка — попробуйте чуть позже.",
];

// Calls the Supabase Edge Function (supabase/functions/send-order-issue-email) that actually
// emails the player via Resend — the same project and verified sending domain already used for
// this site's auth emails. Falls back to a local console-only stub (same shape, always resolves
// ok) when there's no email on file, the function isn't deployed yet, or the request fails for
// any reason (sandboxed preview, offline, CORS) — the admin UI never breaks on this call.
export function sendOrderIssueEmail({ userEmail, orderId, errorMessage }) {
  const stub = () => {
    console.info(`[email stub] Order issue notice → ${userEmail || "(no email on file)"} — ${orderId}: ${errorMessage}`);
    return { ok: true, to: userEmail || null, sent: false };
  };
  if (!userEmail || !SUPPORT_SUPABASE.url || !SUPPORT_SUPABASE.anonKey) return Promise.resolve(stub());
  return fetch(`${SUPPORT_SUPABASE.url}/functions/v1/send-order-issue-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPPORT_SUPABASE.anonKey, Authorization: `Bearer ${SUPPORT_SUPABASE.anonKey}` },
    body: JSON.stringify({ userEmail, orderId, errorMessage, adminKey: getOpKey() }),
  }).then(async r => {
    const data = await r.json().catch(() => null);
    if (!r.ok || !data?.ok) { console.warn("[email] send-order-issue-email failed, falling back to the local stub:", data?.error || r.status); return stub(); }
    return { ok: true, to: userEmail, sent: true };
  }).catch(e => { console.warn("[email] send-order-issue-email unreachable, falling back to the local stub:", e.message); return stub(); });
}
export const statusOf = (o, now = Date.now()) => o.status || ["pending", "processing", "processing", "completed"][stageIndex(o, now)];
export const stageIndex = (o, now = Date.now()) => {
  if (o.status) return ADMIN_STATUS.find(s => s.id === o.status)?.stage ?? 0;
  const off = OFFSETS[o.mode] || OFFSETS.instant, el = now - o.created;
  let i = 0; off.forEach((t, k) => { if (el >= t) i = k; }); return i;
};
export const progress = (o, now = Date.now()) => {
  if (o.status) return o.status === "cancelled" ? 0 : stageIndex(o, now) / (STAGES.length - 1);
  const off = OFFSETS[o.mode] || OFFSETS.instant; return Math.min(1, (now - o.created) / off[off.length - 1]);
};
export const isDone = (o, now = Date.now()) => !isCancelled(o) && stageIndex(o, now) === STAGES.length - 1;
export const stageTime = (o, i) => o.created + (OFFSETS[o.mode] || OFFSETS.instant)[i];
