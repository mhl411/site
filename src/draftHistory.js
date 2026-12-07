// A simple global record of every Football Draft run finished on this browser (same
// "this browser only" honesty note as activityLog.js) — read by the Admin panel's
// Draft Control & History tab.
const KEY = "z1_draft_history_v1";
const CAP = 200;

function read() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
function write(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, CAP))); } catch {}
}

// { userId, nickname, ovr, chem, wins, stage, prize, pens } — called once a run ends (claimed).
export function logDraftRun(entry) {
  const list = read();
  list.unshift({ id: Math.random().toString(36).slice(2, 10), at: Date.now(), ...entry });
  write(list);
}

export const getDraftHistory = () => read();
