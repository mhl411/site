import { motion } from "framer-motion";
import PackBox from "./PackBox.jsx";
import { PACKS } from "../data.js";

export default function Club({ owned, players }) {
  const byId = Object.fromEntries(PACKS.map(p => [p.id, p]));
  return (
    <div className="space-y-12">
      <section>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div><h2 className="font-display text-4xl font-bold uppercase tracking-wide">Unopened packs</h2>
            <p className="text-sm text-slate-400">Packs you bought wait here. Opening arrives in stage 2.</p></div>
          <span className="font-display text-2xl font-bold text-neon-mint">{owned.length}</span>
        </div>
        {owned.length ? (
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
            {owned.map((o, i) => (
              <motion.div key={o.uid} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * .04 }}
                className="flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-ink-900/70 p-5 [perspective:900px]">
                <PackBox pack={byId[o.id]} w={120} h={174} depth={18} ry={-18} rx={4} />
                <div className="text-center"><div className="font-display text-lg font-bold uppercase leading-none">{byId[o.id].name}</div>
                  <div className="mt-1 text-[11px] text-slate-500">Bought with {o.currency}</div></div>
                <button disabled className="w-full cursor-not-allowed rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-semibold uppercase tracking-[.16em] text-slate-400">Open · soon</button>
              </motion.div>
            ))}
          </div>
        ) : <Empty text="No packs yet. Buy one in the store and it will appear here." />}
      </section>
      <section>
        <h2 className="mb-6 font-display text-4xl font-bold uppercase tracking-wide">Players</h2>
        {players.length ? null : <Empty text="Your squad is empty. Players from opened packs will be kept here." />}
      </section>
    </div>
  );
}
const Empty = ({ text }) => <div className="rounded-2xl border border-dashed border-white/10 bg-white/[.02] px-6 py-14 text-center text-slate-400">{text}</div>;
