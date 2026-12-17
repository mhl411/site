// Thin wrapper over /z1-consent.js (loaded from index.html): consent state and the gtag
// loader live there so the legal pages and blog share them. Events used by the app:
//   start_simulation  — a Draft run is started
//   play_match        — a Draft match is kicked off or simulated
//   save_tactics      — a formation / tactic is confirmed (Draft formation, Tactics Board save)
//   update_squad      — a squad slot is filled or changed (Draft pick, My Club squad)
//   share_result      — "Share result" button
// (view_blog_article is sent by the static blog pages.) In dev, events are logged to the console.
export function track(name, params = {}) {
  try { window.z1Track?.(name, { language: document.documentElement.lang || "en", ...params }); } catch { /* analytics must never break the game */ }
}
