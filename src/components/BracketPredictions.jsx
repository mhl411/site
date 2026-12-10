// Z1 "Bracket Predictions" — VIP-only, start-to-final tournament bracket game.
// Server side: supabase/bracket.sql (bracket_tournaments/bracket_predictions, RLS, RPC). Client
// bridge: src/bracket.js (remote-first, local demo fallback — same pattern as vip.js). The
// reward ladder (0 mistakes → 1,000,000 / 1 → 500,000 / 2-3 → 100,000 / 4+ → 0) and every
// mistake-count/reward number here comes from the server (or, offline, from bracket.js's own
// honestly-labelled local demo settlement) — never invented or computed by this component.
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Trophy, Lock, Clock3, CheckCircle2, Sparkles, ArrowRight, TriangleAlert } from "lucide-react";
import { Card, CardHeader, Badge, Button } from "../ui/index.js";
import { page, ease } from "../motion.js";
import { fmt } from "../data.js";
import { fmtLeft } from "./Timer.jsx";
import { pullBracketState, submitPrediction, optionsFor } from "../bracket.js";

const LADDER = [
  { label: "0 mistakes", value: "1,000,000", amount: 1000000, tone: "gold" },
  { label: "1 mistake", value: "500,000", amount: 500000, tone: "gold" },
  { label: "2–3 mistakes", value: "100,000", amount: 100000, tone: "neutral" },
  { label: "4+ mistakes", value: "0", amount: 0, tone: "neutral" },
];

function TeamSelect({ label, value, onChange, teams, disabled }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-fg-3">{label}</span>
      <select value={value || ""} onChange={e => onChange(e.target.value)} disabled={disabled}
        className="h-11 w-full rounded-field border border-line bg-bg-0/70 px-3 text-[16px] font-semibold text-fg-1 outline-none focus:border-gold/60 disabled:opacity-50">
        <option value="" disabled>Pick a team…</option>
        {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </label>
  );
}

export default function BracketPredictions({ user, vipSub, onSignIn, onOpenVip, onGoToBalance, onSimulateDemo }) {
  const [data, setData] = useState(null);
  const [picks, setPicks] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());

  useEffect(() => { let on = true; pullBracketState().then(d => { if (on) { setData(d); if (d.myPrediction?.picks) setPicks(d.myPrediction.picks); } }); return () => { on = false; }; }, []);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  const t = data?.tournament;
  const active = !!data?.vipActive;
  const pred = data?.myPrediction;
  const stages = t?.stages || [];
  const groups = t?.groups || [];
  const groupStages = stages.filter(s => s.round === "group");
  const koStages = stages.filter(s => s.round !== "group");
  const filledCount = stages.filter(s => picks[s.id]).length;
  const locked = t?.status !== "open" || (t?.lockAt && now >= new Date(t.lockAt).getTime());
  const canEdit = active && !locked && !pred?.isSettled;

  const setPick = (stageId, teamId) => setPicks(v => {
    const next = { ...v, [stageId]: teamId };
    // Clearing a group pick invalidates anything downstream that depended on it, same graph the
    // server walks in settle_bracket_tournament — keeps the UI from showing a stale KO pick that
    // no longer corresponds to a team actually in that slot.
    for (const s of koStages) { const opts = optionsFor(s, stages, groups, next); if (next[s.id] && !opts.find(o => o.id === next[s.id])) delete next[s.id]; }
    return next;
  });

  const submit = async () => {
    if (busy) return;
    setError(""); setBusy(true);
    try {
      const r = await submitPrediction(t.id, picks);
      const fresh = await pullBracketState();
      setData(fresh);
      if (r.remote === false) { /* local demo: prediction is already stored by submitPrediction */ }
    } catch (e) { setError(e.message || "Could not submit your bracket."); }
    finally { setBusy(false); }
  };

  const simulateDemo = () => {
    try { onSimulateDemo(); pullBracketState().then(setData); }
    catch (e) { setError(e.message); }
  };

  if (!t) return (
    <motion.div variants={page} initial="hidden" animate="show" exit="exit" className="py-16 text-center text-fg-3">
      No bracket tournament is open right now — check back soon.
    </motion.div>
  );

  return (
    <motion.div variants={page} initial="hidden" animate="show" exit="exit" className="space-y-6 sm:space-y-8">
      {/* Hero */}
      <Card tone={1} pad="none" radius="panel" className="relative overflow-hidden">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(60% 100% at 15% 0%, rgb(245 158 11 / .16), transparent 65%)" }} />
        <div className="relative p-5 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="gold" dot pulse>{t.competitionLabel}</Badge>
            <Badge tone="gold" className="!bg-gold/20"><Crown className="mr-1 inline h-3 w-3" />ONLY VIP</Badge>
          </div>
          <h1 className="mt-3 font-display text-[clamp(1.9rem,4.4vw,3rem)] font-black uppercase italic leading-[.95] text-fg-1">
            Build the bracket, start to final —<br /><span className="text-gold-grad">win up to 1,000,000 coins</span>
          </h1>
          <p className="mt-2 max-w-xl text-small text-fg-2">Predict every stage of {t.title}, from the group tables all the way to the champion. Your reward depends on how many of the 15 stages you get right — the fewer mistakes, the bigger the payout.</p>

          <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LADDER.map(r => (
              <div key={r.label} className={`rounded-field border p-3 ${r.amount > 0 ? "border-gold/35 bg-gold/[.07]" : "border-line bg-bg-0/50"}`}>
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-fg-3">{r.label}</div>
                <div className={`mt-0.5 font-display text-[18px] font-black ${r.amount > 0 ? "text-gold" : "text-fg-3"}`}>{r.value}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-small">
            <span className="flex items-center gap-1.5 rounded-field border border-line bg-bg-0/50 px-3 py-1.5"><Clock3 className="h-4 w-4 text-gold" />{locked ? "Predictions closed" : `Locks in ${fmtLeft(new Date(t.lockAt).getTime() - now)}`}</span>
            <span className="flex items-center gap-1.5 rounded-field border border-line bg-bg-0/50 px-3 py-1.5"><Sparkles className="h-4 w-4 text-gold" />{filledCount}/{stages.length} stages filled</span>
          </div>
        </div>
      </Card>

      {!active && !pred?.isSettled && (
        <Card tone={2} pad="md" className="flex flex-col items-start gap-3 border border-gold/35 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Crown className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <div>
              <div className="font-semibold text-fg-1">Bracket Predictions is a FC-ZONE VIP perk</div>
              <div className="text-small text-fg-3">Browse the bracket below for free — subscribing lets you submit it and collect up to 1,000,000 coins.</div>
            </div>
          </div>
          <Button variant="gold" size="md" className="shrink-0" onClick={user ? onOpenVip : onSignIn}>{user ? "Subscribe to FC-ZONE VIP" : "Sign in to subscribe"}</Button>
        </Card>
      )}

      {pred?.isSettled && (
        <Card tone={2} pad="md" className="border border-emerald/35">
          <CardHeader icon={<Trophy />} title="Your bracket result" />
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-field border border-line bg-bg-0/60 p-3"><div className="text-[11px] uppercase tracking-wider text-fg-3">Mistakes</div><div className="mt-0.5 font-display text-[20px] font-black text-fg-1">{pred.mistakesCount}</div></div>
            <div className="rounded-field border border-emerald/30 bg-emerald/[.08] p-3"><div className="text-[11px] uppercase tracking-wider text-fg-3">Reward</div><div className="mt-0.5 flex items-center gap-1 font-display text-[20px] font-black text-emerald">+{fmt(pred.rewardAmount)}</div></div>
          </div>
          <Button variant="outline" size="md" className="mt-4" icon={<ArrowRight />} onClick={onGoToBalance}>Go to my balance</Button>
        </Card>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-card border border-rose-400/40 bg-rose-400/[.08] p-3 text-small text-rose-300">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}
        </div>
      )}

      {/* Groups */}
      <div>
        <h2 className="font-display text-[1.25rem] font-bold uppercase text-fg-1">Group stage</h2>
        <p className="mt-0.5 text-[12.5px] text-fg-3">Pick who finishes 1st and 2nd in each group — both qualify for the knockout stage.</p>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map(g => (
            <Card key={g.id} tone={1} pad="md">
              <div className="text-[13px] font-bold uppercase tracking-wide text-fg-1">{g.label}</div>
              <ul className="mt-1.5 space-y-0.5 text-[12.5px] text-fg-3">{g.teams.map(te => <li key={te.id}>{te.name}</li>)}</ul>
              <div className="mt-3 space-y-2.5">
                <TeamSelect label="1st place" value={picks[`${g.id}1`]} onChange={v => setPick(`${g.id}1`, v)} teams={g.teams.filter(te => te.id !== picks[`${g.id}2`])} disabled={!canEdit} />
                <TeamSelect label="2nd place" value={picks[`${g.id}2`]} onChange={v => setPick(`${g.id}2`, v)} teams={g.teams.filter(te => te.id !== picks[`${g.id}1`])} disabled={!canEdit} />
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Knockout */}
      <div>
        <h2 className="font-display text-[1.25rem] font-bold uppercase text-fg-1">Knockout stage</h2>
        <p className="mt-0.5 text-[12.5px] text-fg-3">Carry your group picks forward through the quarterfinals, semifinals and the final.</p>
        {["qf", "sf", "final"].map(round => {
          const rs = koStages.filter(s => s.round === round);
          if (!rs.length) return null;
          return (
            <div key={round} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {rs.map(s => {
                const opts = optionsFor(s, stages, groups, picks);
                return (
                  <Card key={s.id} tone={1} pad="md" className={round === "final" ? "border-gold/35 bg-gold/[.05] sm:col-span-2" : ""}>
                    <div className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-fg-1">{round === "final" && <Trophy className="h-4 w-4 text-gold" />}{s.label}</div>
                    <div className="mt-3">
                      <TeamSelect label="Winner" value={picks[s.id]} onChange={v => setPick(s.id, v)} teams={opts} disabled={!canEdit || opts.length < 2} />
                    </div>
                    {opts.length < 2 && <p className="mt-2 text-[11px] text-fg-3">Fill in the earlier stages first.</p>}
                  </Card>
                );
              })}
            </div>
          );
        })}
      </div>

      {canEdit && (
        <div className="sticky bottom-4 z-10 flex flex-col items-stretch gap-2 rounded-panel border border-gold/35 bg-bg-1/95 p-4 shadow-e2 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-small text-fg-2">{filledCount === stages.length ? "Your bracket is complete." : `${stages.length - filledCount} stage(s) left to fill in.`}</div>
          <Button variant="gold" size="lg" disabled={busy || filledCount < stages.length} onClick={submit} icon={<Lock className="h-4 w-4" />}>
            {pred ? "Update my bracket" : "Lock in my bracket"}
          </Button>
        </div>
      )}

      {data?.local && !pred?.isSettled && pred?.picks && (
        <div className="rounded-card border border-line bg-bg-0/50 p-3 text-[11.5px] text-fg-3">
          No live backend reachable right now, so this is a single-browser demo: results are settled by an operator on the real site. <button type="button" className="font-semibold text-gold underline" onClick={simulateDemo}>Simulate a result now (demo only)</button>.
        </div>
      )}

      <AnimatePresence>
        {pred && !pred.isSettled && !data?.local && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5 text-small text-fg-3"><CheckCircle2 className="h-4 w-4 text-emerald" />Bracket locked in — results are posted once {t.title} finishes.</motion.p>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
