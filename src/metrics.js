// Admin metrics, counted from what really happens in this browser (demo coins only):
//   turnover  coins spent on packs, arcade stakes, Draft entries and Coin Shop orders
//   margin    what the site keeps: pack and Draft coin prices + arcade stakes − arcade payouts
//   modes     how often packs, arcade rounds and Draft runs are played
// Stored per day in localStorage "z1_metrics_v1" (last 30 days).
// Presence: every open tab of the site pings a BroadcastChannel, so the panel can count tabs that
// are open right now. There is no server, so other people's browsers are never counted.
const KEY = "z1_metrics_v1";
const day = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);
const blank = () => ({ turnover: 0, margin: 0, packs: 0, arcade: 0, draft: 0, orders: 0, orderCoins: 0 });

function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
function write(m) {
  const keep = Object.keys(m).sort().slice(-30), out = Object.fromEntries(keep.map(k => [k, m[k]]));
  try { localStorage.setItem(KEY, JSON.stringify(out)); } catch {}
  window.dispatchEvent(new Event("z1:metrics"));
}

export function track(kind, { turnover = 0, margin = 0, coins = 0 } = {}) {
  const m = read(), d = day(), r = { ...blank(), ...(m[d] || {}) };
  r.turnover += turnover; r.margin += margin;
  if (kind === "pack") r.packs++;
  if (kind === "arcade") r.arcade++;
  if (kind === "draft") r.draft++;
  if (kind === "order") { r.orders++; r.orderCoins += coins; }
  m[d] = r; write(m);
}

// Last n days, oldest first: [{ date, label, ...counters }]
export function lastDays(n = 7) {
  const m = read(), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const t = Date.now() - i * 864e5, d = day(t);
    out.push({ date: d, label: new Date(t).toLocaleDateString("en-US", { weekday: "short" }), ...blank(), ...(m[d] || {}) });
  }
  return out;
}
export const resetMetrics = () => write({});

// ---- presence ----
const TAB = Math.random().toString(36).slice(2, 10);
let chan = null;
const seen = new Map();
export function startPresence() {
  if (chan || typeof BroadcastChannel === "undefined") return;
  chan = new BroadcastChannel("z1-presence");
  chan.onmessage = e => { if (e.data?.tab) seen.set(e.data.tab, Date.now()); };
  const ping = () => { seen.set(TAB, Date.now()); chan.postMessage({ tab: TAB }); };
  ping(); setInterval(ping, 4000);
}
export const openTabs = () => { const t = Date.now(); for (const [k, v] of seen) if (t - v > 10000) seen.delete(k); return Math.max(1, seen.size); };

// ---- all-time ledger (Net Platform Profit) ----
// Demo coins only. arcade: stakes and payouts per game (for the real RTP); draft: entry fees and
// coin rewards; sbc: market value of cards handed in and coin rewards; packs: coin sales and
// quick-sell payouts.
const ALL = "z1_ledger_v1";
export const readLedger = () => { try { return JSON.parse(localStorage.getItem(ALL)) || {}; } catch { return {}; } };
export function ledger(path, amount) {
  if (!amount) return;
  const l = readLedger(); l[path] = (l[path] || 0) + amount; l.since = l.since || Date.now();
  try { localStorage.setItem(ALL, JSON.stringify(l)); } catch {}
  window.dispatchEvent(new Event("z1:metrics"));
}
export const resetLedger = () => { try { localStorage.removeItem(ALL); } catch {} window.dispatchEvent(new Event("z1:metrics")); };
