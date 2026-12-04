import { motion } from "framer-motion";
import Modal from "./Modal.jsx";
import { CATEGORIES, SLOTS, packOdds, fmtPct } from "../odds.js";

// Pack probability disclosure: chance per pack and the per-slot table it comes from.
export default function OddsModal({ pack, onClose }) {
  const odds = pack ? packOdds(pack.id) : [], slots = pack ? SLOTS[pack.id] : [];
  // collapse identical neighbouring slots: "Items 4–12"
  const groups = [];
  slots.forEach((s, i) => { const key = JSON.stringify(s), g = groups[groups.length - 1]; if (g && g.key === key) g.to = i + 1; else groups.push({ key, s, from: i + 1, to: i + 1 }); });
  return (
    <Modal open={!!pack} onClose={onClose} accent={pack?.theme.a} label="Pack probabilities">
      {pack && (
        <div className="p-6 sm:p-7">
          <div className="text-[11px] font-semibold uppercase tracking-[.3em] text-slate-400">Pack probabilities</div>
          <h3 className="mt-1 font-display text-4xl font-black uppercase leading-none">{pack.name}</h3>
          <p className="mt-2 text-sm text-slate-400">{pack.items} items. Chance that one pack contains at least one item of each type.</p>
          <ul className="mt-5 space-y-2.5">
            {odds.map(([k, v], i) => (
              <li key={k} className="rounded-xl border border-white/[.07] bg-white/[.03] px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="flex items-center gap-2.5 font-semibold"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: CATEGORIES[k].color, boxShadow: `0 0 10px ${CATEGORIES[k].color}` }} />{CATEGORIES[k].label}
                    {CATEGORIES[k].note && <span className="text-xs font-normal text-slate-500">{CATEGORIES[k].note}</span>}</span>
                  <b className="font-display text-2xl tabular-nums" style={{ color: CATEGORIES[k].color }}>{fmtPct(v)}</b>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                  <motion.div className="h-full rounded-full" style={{ background: CATEGORIES[k].color }} initial={{ width: 0 }} animate={{ width: `${Math.max(1.2, v)}%` }} transition={{ delay: .1 + i * .06, type: "spring", stiffness: 90, damping: 18 }} />
                </div>
              </li>
            ))}
          </ul>
          <details className="group mt-5 rounded-xl border border-white/[.07] bg-black/20">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-xs font-semibold uppercase tracking-[.18em] text-slate-300">Odds per item slot <span className="transition-transform group-open:rotate-180">▾</span></summary>
            <table className="w-full text-sm">
              <tbody>
                {groups.map(g => (
                  <tr key={g.from} className="border-t border-white/[.06] align-top">
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-400">{g.from === g.to ? `Item ${g.from}` : `Items ${g.from}–${g.to}`}</td>
                    <td className="px-4 py-2.5 text-right">{Object.entries(g.s).sort((a, b) => b[1] - a[1]).map(([k, w]) => <div key={k}><span className="text-slate-300">{CATEGORIES[k].label}</span> <b className="tabular-nums">{fmtPct(w)}</b></div>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
          <p className="mt-4 text-xs leading-relaxed text-slate-500">Draws are random and independent for each slot. Within a type, every player in the database has an equal chance. PITCHPULL is a free simulator: no real money is involved.</p>
        </div>
      )}
    </Modal>
  );
}
