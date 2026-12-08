import { motion } from "framer-motion";
import Modal from "./Modal.jsx";
import { SLOTS, packOdds, packOddsDisplay, fmtPct, categoryInfo, groupInfo, isMatrixPack } from "../odds.js";
import { ease, staggerDelay } from "../motion.js";

// The rating floor each drop-rate category/band sits at — used only to roll the per-category
// odds up into an EA-style cumulative "chance of X+ OVR" table. Matches the bands CATEGORIES
// (odds.js) and MATRIX_GROUPS already describe in their own notes.
const BAND_FLOOR = { icon: 91, legend: 91, topStars: 90, plus88: 88, special: 86, featured: 86, rareGold: 84, gold: 80, silverRare: 65, silver: 65, bronzeRare: 0, bronze: 0 };
const floorOf = k => (k.startsWith("p:") ? 80 : (BAND_FLOOR[k] ?? 0));
// Cumulative "chance this pack's card is rated X+ OVR" rows, EA-style: every distinct floor
// present in the pack's own odds, each row summing every category at or above it. The pack's
// own enforced `floor` (if any) is always included as a row, even at 100%, so the guarantee
// shows up as a real number, not just store text.
function thresholdRows(odds, guaranteeFloor) {
  const floors = new Set(odds.map(([k]) => floorOf(k)).filter(f => f > 0));
  if (guaranteeFloor) floors.add(guaranteeFloor);
  return [...floors].sort((a, b) => b - a).map(t => ({
    t, pct: odds.reduce((a, [k, v]) => (floorOf(k) >= t ? a + v : a), 0),
  })).filter(r => r.pct > 0.001);
}

// Pack probability disclosure: the chance that one pack holds at least one item of each
// type, plus the per-slot table those numbers come from. Same data that drives the draws.
//
// The bars grow with scaleX from the left (transform only), staggered 40 ms apart.
export default function OddsModal({ pack, onClose }) {
  const odds = pack ? packOddsDisplay(pack.id) : [];
  const slots = pack ? SLOTS[pack.id] : [];
  const thresholds = pack ? thresholdRows(packOdds(pack.id), pack.floor || 0) : [];

  // Collapse identical neighbouring slots into one row: "Items 4–12".
  const groups = [];
  slots.forEach((s, i) => {
    const key = JSON.stringify(s), g = groups[groups.length - 1];
    if (g && g.key === key) g.to = i + 1;
    else groups.push({ key, s, from: i + 1, to: i + 1 });
  });

  return (
    <Modal open={!!pack} onClose={onClose} accent={pack?.theme.a} label={pack ? `${pack.name}: pack probabilities` : "Pack probabilities"} width={560}>
      {pack && (
        <div className="p-6 sm:p-7">
          <div className="text-label font-semibold uppercase tracking-label text-fg-3">Pack probabilities</div>
          <h2 className="mt-1.5 pr-10 font-display text-display-l uppercase text-fg-1">{pack.name}</h2>
          <p className="mt-2 text-small text-fg-2">
            {pack.items} {pack.items === 1 ? "item" : "items"}. Chance that one pack contains at least one item of each type.
          </p>
          {pack.floor > 0 && (
            <p className="mt-2 rounded-card border border-gold/30 bg-gold/10 px-3 py-2 text-small font-semibold text-gold">
              Guaranteed {pack.floor}+ OVR — the generator enforces this floor on every card, not just the odds below.
            </p>
          )}

          {thresholds.length > 1 && (
            <div className="mt-4 rounded-card border border-line bg-bg-0/40 p-4">
              <div className="text-label font-semibold uppercase tracking-label text-fg-3">Chance of X+ rating</div>
              <ul className="mt-2.5 space-y-1.5">
                {thresholds.map(r => (
                  <li key={r.t} className="flex items-center justify-between text-small">
                    <span className="text-fg-2">{r.t}+ OVR</span>
                    <b className="num font-semibold text-fg-1">{fmtPct(r.pct)}</b>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="mt-5 space-y-2">
            {odds.map(([k, v], i) => {
              const c = groupInfo(k);
              return (
                <li key={k} className="rounded-card border border-line bg-bg-2/50 px-4 py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5 font-semibold text-fg-1">
                      <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: c.color, boxShadow: `0 0 10px ${c.color}` }} />
                      {c.label}
                      {c.note && <span className="text-small font-normal text-fg-3">{c.note}</span>}
                    </span>
                    <b className="num shrink-0 font-display text-[1.5rem] leading-none" style={{ color: c.color }}>{fmtPct(v)}</b>
                  </div>
                  <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/[.08]" role="presentation">
                    <motion.div className="h-full origin-left rounded-full" style={{ background: c.color, width: `${Math.max(1.2, v)}%` }}
                      initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.12 + staggerDelay(i), duration: 0.7, ease: ease.out }} />
                  </div>
                </li>
              );
            })}
          </ul>

          <details className="group mt-4 overflow-hidden rounded-card border border-line bg-bg-0/40">
            <summary className="flex h-12 cursor-pointer list-none items-center justify-between px-4 text-label font-semibold uppercase tracking-label text-fg-2 transition-colors duration-hover hover:text-fg-1 [&::-webkit-details-marker]:hidden">
              Odds per item slot
              <svg viewBox="0 0 16 16" className="h-4 w-4 transition-transform duration-hover ease-out group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3.5 6 8 10.5 12.5 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </summary>
            <table className="w-full text-small">
              <caption className="sr-only">Chance of each item type per slot</caption>
              <tbody>
                {groups.map(g => (
                  <tr key={g.from} className="border-t border-line align-top">
                    <th scope="row" className="whitespace-nowrap px-4 py-2.5 text-left font-medium text-fg-3">
                      {g.from === g.to ? `Item ${g.from}` : `Items ${g.from}–${g.to}`}
                    </th>
                    <td className="px-4 py-2.5 text-right">
                      {Object.entries(g.s).sort((a, b) => b[1] - a[1]).map(([k, w]) => (
                        <div key={k} className="flex justify-end gap-2">
                          <span className="text-fg-2">{categoryInfo(k).label}</span>
                          <b className="num w-14 text-right text-fg-1">{fmtPct(w)}</b>
                        </div>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>

          <p className="mt-4 text-small leading-relaxed text-fg-3">
            Draws are random and independent for each slot. {pack && isMatrixPack(pack.id)
              ? "This pack sets an exact chance per player, shown here grouped by band."
              : "Within a type, every player in the database has an equal chance."}
            {" "}Z1 is free: no real money is involved.
          </p>
        </div>
      )}
    </Modal>
  );
}
