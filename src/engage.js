// Engagement helpers. Everything here is real site state, nothing is invented:
// - the event bonus is one real, one-time +20% coin bonus with a fixed end time that
//   never restarts (stored in localStorage pp_event_v1);
// - the activity feed only shows things the visitor did on this site.
const EVENT_KEY = "pp_event_v1", FEED_KEY = "pp_feed_off";
export const EVENT_PCT = 20, EVENT_MS = 15 * 60 * 1000;

const read = () => { try { return JSON.parse(localStorage.getItem(EVENT_KEY)); } catch { return null; } };
const write = e => { try { localStorage.setItem(EVENT_KEY, JSON.stringify(e)); } catch {} };

// First visit starts the clock; later visits read the same end time.
export function loadEvent(now = Date.now()) {
  let e = read();
  if (!e || typeof e.endsAt !== "number") { e = { endsAt: now + EVENT_MS, activated: false, used: false }; write(e); }
  return e;
}
export const eventLive = (e, now) => !!e && !e.used && now < e.endsAt;
export const saveEvent = e => { write(e); return e; };

// Activity feed: a tiny bus so any screen can report the visitor's own result.
export const emitActivity = detail => window.dispatchEvent(new CustomEvent("z1:activity", { detail: { id: Date.now() + Math.random(), ...detail } }));
export const feedOff = () => { try { return localStorage.getItem(FEED_KEY) === "1"; } catch { return false; } };
export const setFeedOff = off => { try { off ? localStorage.setItem(FEED_KEY, "1") : localStorage.removeItem(FEED_KEY); } catch {} };
