// Prize Pool Bank for the Arcade (demo coins). Stored in localStorage "z1_bank_v1".
//   pool   coins available to pay wins
//   floor  reserve N the pool must never drop under
//   rate   % of coins lost in the Arcade that go into the pool (the rest is platform profit)
// Protection is open, never a forced result: BEFORE a round starts the player sees the limit.
//   Penalty / Crossbar / Plinko: stakes whose top win would take the pool under N are disabled.
//   Evolution Rush: the round's top multiplier is capped and shown; reaching it pays out.
// Once a round has started, every result is paid exactly as the game shows it.
import { useEffect, useState } from "react";
import { ARCADE_ECONOMY_CONFIG as C } from "./arcadeEconomy.js";

const KEY = "z1_bank_v1";
export const BANK_DEFAULTS = { pool: 5_000_000, floor: 500_000, rate: 85, log: [], saved: 0, events: 0, since: 0 };
const read = () => { try { return { ...BANK_DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { return { ...BANK_DEFAULTS }; } };
const subs = new Set();
const write = b => { try { localStorage.setItem(KEY, JSON.stringify(b)); } catch {} subs.forEach(f => f(b)); return b; };
export const readBank = read;
export const setBank = patch => write({ ...read(), ...(typeof patch === "function" ? patch(read()) : patch) });

export function useBank() {
  const [b, setB] = useState(read);
  useEffect(() => {
    const f = v => setB(v), st = e => e.key === KEY && setB(read());
    subs.add(f); window.addEventListener("storage", st);
    return () => { subs.delete(f); window.removeEventListener("storage", st); };
  }, []);
  return b;
}

// Highest multiplier a round of each game can pay.
export const topMult = game =>
  game === "penalty" ? Math.max(...Object.values(C.penalty.zones).map(z => z.mult))
    : game === "crossbar" ? Math.max(...Object.values(C.crossbar.zones).map(z => z.mult))
    : game === "plinko" ? Math.max(...C.plinko.mult)
    : C.evolution.cap;
export const free = (b = read()) => Math.max(0, b.pool - b.floor);
// Largest stake whose top win keeps the pool at or above N.
export const maxStake = (game, b = read()) => Math.floor(free(b) / Math.max(0.01, topMult(game) - 1));
// Evolution Rush: top multiplier for a round with this stake (full cap when the pool allows it).
export const evoCap = (stake, b = read()) => Math.max(1.01, Math.min(C.evolution.cap, Math.floor((1 + free(b) / Math.max(1, stake)) * 100) / 100));

// Health: 0 = at the reserve, 1 = every game can pay its top win at the top stake (250K).
export const health = (b = read()) => Math.min(1, free(b) / (250_000 * (Math.max(...C.plinko.mult) - 1)));
export const lowReserve = (b = read()) => b.pool < b.floor * 1.1;

// After a round: losses feed the pool (rate %), net wins are paid from it.
export function settle(stake, payout) {
  const b = read(), net = payout - stake;
  const toPool = net < 0 ? Math.round(-net * b.rate / 100) : -net;
  return write({ ...b, pool: b.pool + toPool, since: b.since || Date.now() });
}

// Risk Guard log: a limit shown to a player before a round (last 20 kept).
export function logLimit({ nick, game, asked, allowed, kind }) {
  const b = read(), saved = kind === "cap" ? asked - allowed : Math.round((asked - allowed) * (topMult(game) - 1));
  const e = { at: Date.now(), nick: nick || "guest", game, asked, allowed, kind, saved, reason: `Prize pool near reserve ${b.floor.toLocaleString("en-US")}` };
  return write({ ...b, log: [e, ...b.log].slice(0, 20), events: b.events + 1, saved: b.saved + Math.max(0, saved) });
}
