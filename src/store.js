// Store rules: per-account limits with refresh windows, lightning-round stock, previews,
// the daily free pack and the milestone counter. Pure functions over the saved state, so
// every number on a card can be recomputed from `now` after a reload.
import { MILESTONE_GOAL } from "./data.js";

const H = 3600e3;
export const PREVIEW_COOLDOWN = 24 * H;

// Refresh windows are aligned to the epoch, so they are the same after a reload.
export const windowIndex = (pack, now = Date.now()) => (pack.refreshH ? Math.floor(now / (pack.refreshH * H)) : 0);
export const refreshAt = (pack, now = Date.now()) => (pack.refreshH ? (windowIndex(pack, now) + 1) * pack.refreshH * H : null);

// How many this account bought in the current window.
export const boughtNow = (pack, buys = {}, now = Date.now()) => {
  const b = buys[pack.id];
  return b && b.win === windowIndex(pack, now) ? b.n : 0;
};
export const leftFor = (pack, buys, now) => (pack.perAccount ? Math.max(0, pack.perAccount - boughtNow(pack, buys, now)) : Infinity);
export const recordBuy = (pack, buys = {}, now = Date.now()) => {
  const win = windowIndex(pack, now), b = buys[pack.id];
  return { ...buys, [pack.id]: { win, n: (b && b.win === win ? b.n : 0) + 1 } };
};

// Lightning rounds: a simulated stock that drops through the round. It is a demo
// simulation, labelled as such on the card: no other real players are involved.
const noise = (seed, x) => Math.sin(seed * 12.9898 + x * 78.233) * 0.5 + 0.5;
export function lightningState(pack, buys, now = Date.now()) {
  if (!pack.stock) return null;
  const len = pack.roundH * H, round = Math.floor(now / len), start = round * len, f = (now - start) / len;
  const curve = Math.min(1, Math.pow(f * 1.06, 0.9) + (noise(round, Math.floor(f * 40)) - 0.5) * 0.02);
  const own = boughtNow(pack, buys, now);
  const left = Math.max(0, Math.round(pack.stock * (1 - Math.max(0, curve))) - own);
  return { left, total: pack.stock, nextAt: start + len, soldOut: left === 0 };
}

// Preview: one free look per pack every 24 hours. The previewed contents stay buyable
// until the cooldown ends.
export const previewOf = (pack, previews = {}) => previews[pack.id] || null;
export const canPreview = (pack, previews, now = Date.now()) => {
  const p = previewOf(pack, previews);
  return !!pack.preview && (!p || now - p.at >= PREVIEW_COOLDOWN);
};
export const previewReadyAt = (pack, previews) => { const p = previewOf(pack, previews); return p ? p.at + PREVIEW_COOLDOWN : null; };

// Milestone: every opened pack (not previews, not the reward itself) counts.
export const milestoneOf = count => ({ count: count % MILESTONE_GOAL, goal: MILESTONE_GOAL, earned: Math.floor(count / MILESTONE_GOAL) });
