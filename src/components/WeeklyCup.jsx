import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Timer, Bot, Crown, Medal, Info, Flag } from "lucide-react";
import { CUP_PRIZES, seasonOf, standings, fmtLeft } from "../cup.js";
import { fmt } from "../data.js";

const short = n => (n >= 1e6 ? `${n / 1e6}M` : `${n / 1000}K`);
const PODIUM = [
  { label: "Gold cup", ring: "ring-amber-300/70", glow: "shadow-[0_0_28px_-6px_rgba(252,211,77,.85)]", bg: "from-amber-300/25 via-amber-200/10", text: "text-amber-200", medal: "#fcd34d" },
  { label: "Silver cup", ring: "ring-slate-200/60", glow: "shadow-[0_0_24px_-6px_rgba(226,232,240,.7)]", bg: "from-slate-200/20 via-slate-100/5", text: "text-slate-100", medal: "#e2e8f0" },
  { label: "Bronze cup", ring: "ring-orange-400/60", glow: "shadow-[0_0_24px_-6px_rgba(251,146,60,.7)]", bg: "from-orange-400/20 via-orange-300/5", text: "text-orange-200", medal: "#fb923c" },
];

function Avatar({ p }) {
  if (p.you) return <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-neon-mint to-cyan-400 font-display text-sm font-black text-black ring-2 ring-white/70">YOU</div>;
  const ini = p.name.replace(/[^A-Z]/g, "").slice(0, 2) || p.name.slice(0, 2).toUpperCase();
  return (
    <div className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full font-display text-sm font-bold text-white ring-1 ring-white/20" style={{ background: `linear-gradient(135deg, ${p.color}, #0b0e14)` }}>
      <div className="absolute inset-x-0 bottom-0 h-1/3 opacity-60" style={{ background: `repeating-linear-gradient(90deg, ${p.color} 0 4px, #fff3 4px 8px)` }} />
      <span className="relative">{ini}</span>
    </div>
  );
}
function CupGlyph({ color, className = "h-5 w-5" }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path d="M7 3h10v4a5 5 0 0 1-10 0V3Z" fill={color} /><path d="M7 5H4a3 3 0 0 0 3 4M17 5h3a3 3 0 0 1-3 4" stroke={color} strokeWidth="1.8" fill="none" /><path d="M10 12h4v4h-4z M8 18h8v3H8z" fill={color} /></svg>;
}

function Row({ p, pinned }) {
  const pod = p.rank <= 3 ? PODIUM[p.rank - 1] : null, prize = CUP_PRIZES[p.rank - 1];
  return (
    <motion.li layout="position" transition={{ type: "spring", stiffness: 420, damping: 36 }}
      className={`relative flex items-center gap-3 rounded-xl px-3 py-2 ${pod ? `bg-gradient-to-r ${pod.bg} to-transparent ring-1 ${pod.ring} ${pod.glow}` : "bg-white/[.03]"} ${p.you ? "outline outline-2 outline-neon-mint/70" : ""} ${pinned ? "bg-neon-mint/10" : ""}`}>
      <div className={`w-7 text-center font-display text-xl font-black ${pod ? pod.text : "text-slate-400"}`}>{pod ? <Medal className="mx-auto h-5 w-5" style={{ color: pod.medal }} /> : p.rank}</div>
      <Avatar p={p} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5 truncate text-sm font-semibold">{p.you ? "You" : p.name}
          {p.cpu && <span className="flex items-center gap-0.5 rounded bg-white/10 px-1 py-px text-[9px] font-bold uppercase tracking-wider text-slate-400"><Bot className="h-2.5 w-2.5" />CPU</span>}</div>
        <div className="truncate text-[11px] text-slate-500">{prize ? `${short(prize.coins)} coins${prize.extra ? " + " + (prize.vip ? "VIP 15%" : prize.code ? "10% code" : "3 wheel spins") : ""}` : "No prize yet"}</div>
      </div>
      <div className="text-right"><div className="font-display text-xl font-bold tabular-nums">{fmt(p.xp)}</div><div className="text-[10px] uppercase tracking-wider text-slate-500">XP</div></div>
    </motion.li>
  );
}

export default function WeeklyCup({ xp = 0, rounds = 0, onEndSeason }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 15000); return () => clearInterval(i); }, []);
  const season = useMemo(() => seasonOf(now), [now]);
  const table = useMemo(() => standings(season, xp, now), [season, xp, now]);
  const me = table.find(p => p.you), top10 = table.slice(0, 10), tenth = table[9], eleventh = table[10];
  const gap = me.rank > 10 ? tenth.xp - me.xp + 1 : null;

  return (
    <section className="overflow-hidden rounded-2xl border border-amber-300/20 bg-[#11151f]/90">
      <div className="relative border-b border-white/[.07] bg-gradient-to-r from-amber-300/[.12] via-transparent to-violet-500/[.08] p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[.3em] text-amber-300"><CupGlyph color="#fcd34d" className="h-4 w-4" />Weekly Arcade Cup</div>
            <h2 className="font-display text-4xl font-black uppercase italic leading-none">Top Scorers <span className="text-amber-300">Race</span></h2>
            <p className="mt-1.5 max-w-xl text-xs text-slate-400">Every arcade round earns XP: 1 per 10K staked, +3 for a win and +1 per 20K of profit. Finish the week in the top 10 to collect a prize.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-2.5 text-right">
            <div className="flex items-center justify-end gap-1.5 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-400"><Timer className="h-3.5 w-3.5" />Season ends in</div>
            <div className="font-display text-3xl font-bold tabular-nums text-white">{fmtLeft(season.end - now)}</div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <ul className="space-y-1.5">
            <AnimatePresence initial={false}>{top10.map(p => <Row key={p.id} p={p} />)}</AnimatePresence>
          </ul>
          {/* pinned: the visitor's own position */}
          <motion.div layout className="sticky bottom-2 mt-3 rounded-2xl border border-neon-mint/40 bg-[#0b1512]/95 p-3 shadow-[0_10px_30px_-10px_rgba(25,245,166,.5)]">
            <div className="flex flex-wrap items-center gap-3">
              <Avatar p={me} />
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-semibold">You: <span className="font-display text-lg text-neon-mint">#{me.rank}</span> — <AnimatePresence mode="popLayout" initial={false}><motion.b key={me.xp} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="inline-block tabular-nums">{fmt(me.xp)} XP</motion.b></AnimatePresence></div>
                <div className="text-xs text-slate-400">{gap ? <>Only <b className="text-amber-200">{fmt(gap)} XP</b> to the top 10</> : <>You're in the top 10{eleventh ? <>, <b className="text-neon-mint">{fmt(me.xp - eleventh.xp)} XP</b> ahead of #11</> : null}. Prize: {short(CUP_PRIZES[me.rank - 1].coins)} coins</>} · {rounds} round{rounds === 1 ? "" : "s"} this week</div>
              </div>
            </div>
            {gap && <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><motion.div className="h-full rounded-full bg-gradient-to-r from-neon-mint to-amber-300" animate={{ width: `${Math.min(100, (me.xp / Math.max(1, tenth.xp + 1)) * 100)}%` }} /></div>}
          </motion.div>
        </div>

        <aside className="space-y-3">
          <div className="text-xs font-semibold uppercase tracking-[.2em] text-slate-400">Prize pool</div>
          {CUP_PRIZES.slice(0, 3).map((pr, i) => (
            <div key={i} className={`flex items-start gap-3 rounded-xl bg-gradient-to-r ${PODIUM[i].bg} to-transparent p-3 ring-1 ${PODIUM[i].ring} ${PODIUM[i].glow}`}>
              <CupGlyph color={PODIUM[i].medal} className="h-9 w-9 shrink-0" />
              <div className="text-sm">
                <div className={`font-display text-lg font-bold uppercase ${PODIUM[i].text}`}>{i + 1}{["st", "nd", "rd"][i]} · {PODIUM[i].label}</div>
                <div className="font-semibold">{fmt(pr.coins)} coins</div>
                <div className="text-xs text-slate-300">+ {pr.extra}</div>
              </div>
            </div>
          ))}
          <div className="flex items-center gap-3 rounded-xl bg-white/[.04] p-3 text-sm"><Crown className="h-6 w-6 text-slate-400" /><div><b>4th–10th</b> · {fmt(CUP_PRIZES[3].coins)} coins each</div></div>
          <p className="flex gap-1.5 text-[11px] leading-relaxed text-slate-500"><Info className="mt-px h-3.5 w-3.5 shrink-0" />PITCHPULL is single-player: the other names are computer-controlled rivals who earn XP through the week. Prizes are demo coins and Coin Shop perks, credited automatically when the season ends.</p>
          {onEndSeason && <button onClick={onEndSeason} className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 py-2 text-xs font-semibold text-slate-400 hover:bg-white/5"><Flag className="h-3.5 w-3.5" />End season now (demo)</button>}
        </aside>
      </div>
    </section>
  );
}
