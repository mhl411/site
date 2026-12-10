// Z1 "Bracket Predictions" — VIP-only, start-to-final tournament bracket game.
// Server side: supabase/bracket.sql (bracket_tournaments/bracket_predictions, RLS, RPC). Client
// bridge: src/bracket.js (remote-first, local demo fallback — same pattern as vip.js). The
// reward ladder (0 mistakes → 1,000,000 / 1 → 500,000 / 2-3 → 100,000 / 4+ → 0) and every
// mistake-count/reward number here comes from the server (or, offline, from bracket.js's own
// honestly-labelled local demo settlement) — never invented or computed by this component.
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Trophy, Lock, Clock3, CheckCircle2, Sparkles, ArrowRight, TriangleAlert, Check } from "lucide-react";
import { Card, CardHeader, Badge, Button } from "../ui/index.js";
import { page } from "../motion.js";
import { fmt } from "../data.js";
import { fmtLeft } from "./Timer.jsx";
import { pullBracketState, submitPrediction, optionsFor, clubMeta, clubIdFor } from "../bracket.js";

const LADDER = [
  { label: "0 mistakes", value: "1,000,000", amount: 1000000, tone: "gold" },
  { label: "1 mistake", value: "500,000", amount: 500000, tone: "gold" },
  { label: "2–3 mistakes", value: "100,000", amount: 100000, tone: "neutral" },
  { label: "4+ mistakes", value: "0", amount: 0, tone: "neutral" },
];

// A country's flag, as plain CSS stripes/bars in its real national colours — flags are national
// symbols, not a club's own branding, so this is just a factual "which country" marker, never a
// copied federation/competition logo.
const FLAG_STYLES = {
  England: { bg: "linear-gradient(180deg,#fff 46%,#C8102E 46%,#C8102E 54%,#fff 54%)" },
  Spain: { bg: "linear-gradient(180deg,#AA151B 25%,#F1BF00 25%,#F1BF00 75%,#AA151B 75%)" },
  Germany: { bg: "linear-gradient(180deg,#000 33%,#DD0000 33%,#DD0000 66%,#FFCE00 66%)" },
  France: { bg: "linear-gradient(90deg,#0055A4 33%,#fff 33%,#fff 66%,#EF4135 66%)" },
  Italy: { bg: "linear-gradient(90deg,#009246 33%,#fff 33%,#fff 66%,#CE2B37 66%)" },
};
function FlagChip({ country, size = 11 }) {
  const f = FLAG_STYLES[country];
  if (!f) return null;
  return <span title={country} style={{ width: size * 1.4, height: size, background: f.bg }} className="inline-block shrink-0 rounded-[2px] ring-1 ring-black/30" />;
}

// An original team emblem — a shield badge in the club's own real colours, with that club's
// country flag shown as a small corner chip, and a plain geometric mark (not any copied crest or
// competition logo) carrying the initials. Club colours and country are both factual (the same
// "factual grouping only" rule as players.js's REAL_CLUB_LEAGUES) — the artwork itself is
// original, never a reproduction of the real badge.
function TeamBadge({ name, id, size = 28 }) {
  const cid = id || clubIdFor(name);
  const meta = clubMeta(cid);
  const initials = useMemo(() => {
    const words = name.split(" ").filter(Boolean);
    return ((words[0]?.[0] || "") + (words[1]?.[0] || words[0]?.[1] || "")).toUpperCase();
  }, [name]);
  const h2 = Math.round(size * 1.18);
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: h2 }}>
      <span aria-hidden="true" style={{
        width: size, height: h2,
        background: `linear-gradient(155deg, ${meta.c1} 0%, ${meta.c1} 48%, ${meta.c2} 48%, ${meta.c2} 100%)`,
        clipPath: "polygon(50% 0%, 96% 18%, 96% 62%, 50% 100%, 4% 62%, 4% 18%)",
        boxShadow: "0 2px 5px rgb(0 0 0 / .5)",
      }} className="grid place-items-center text-white ring-1 ring-inset ring-white/30">
        <span style={{ fontSize: Math.max(8, size * 0.36) }} className="font-black italic leading-none [text-shadow:0_1px_1.5px_rgb(0_0_0_/_.65)]">{initials}</span>
      </span>
      {meta.country && (
        <span className="absolute -bottom-1 -right-1.5">
          <FlagChip country={meta.country} size={Math.max(8, size * 0.34)} />
        </span>
      )}
    </span>
  );
}

// --- Real tournament bracket tree, 16 teams straight through to the champion, drawn left to
// right with elbow connector lines, same shape every bracket app/TV graphic uses. Each match box
// starts with its two fixed teams (round of 16) or "TBD" placeholders (every later round, until
// its two feeder matches are both decided); clicking a team picks them as that match's winner,
// which both advances them into the next round's box and lights up the connector gold. Positions
// are computed from fixed box/gap constants (not hardcoded pixels) so the geometry stays correct
// if those constants ever change.
const BOX_W = 196, BOX_H = 92, COL_GAP = 48, R16_GAP = 16, HEAD_H = 34;
const r16Top = i => i * (BOX_H + R16_GAP);
const centerOf = top => top + BOX_H / 2;
const R16_CENTERS = [0, 1, 2, 3, 4, 5, 6, 7].map(r16Top).map(centerOf);
const QF_CENTERS = [0, 1, 2, 3].map(i => (R16_CENTERS[2 * i] + R16_CENTERS[2 * i + 1]) / 2);
const SF_CENTERS = [0, 1].map(i => (QF_CENTERS[2 * i] + QF_CENTERS[2 * i + 1]) / 2);
const FINAL_CENTER = (SF_CENTERS[0] + SF_CENTERS[1]) / 2;
const TREE_H = r16Top(7) + BOX_H;
const colX = i => i * (BOX_W + COL_GAP);
const TREE_W = colX(4) + BOX_W;

function BracketMatchBox({ x, y, stage, opts, pick, onPick, disabled, champion }) {
  const ready = opts.length >= 2;
  return (
    <div style={{ position: "absolute", left: x, top: y + HEAD_H, width: BOX_W, height: BOX_H }}
      className={`flex flex-col overflow-hidden rounded-field border bg-bg-1 ${champion ? "border-gold/50" : "border-line"}`}>
      {[0, 1].map(idx => {
        const o = opts[idx];
        const selected = o && pick === o.id;
        return (
          <button key={idx} type="button" disabled={disabled || !ready || !o} onClick={() => o && onPick(stage.id, o.id)}
            className={`flex flex-1 items-center gap-2 px-2.5 text-left transition-colors ${idx === 0 ? "border-b border-line" : ""} ${
              selected ? "bg-gold/[.16]" : "hover:bg-bg-0/40"
            } disabled:cursor-not-allowed`}>
            {o ? <TeamBadge name={o.name} id={o.id} size={28} /> : <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-dashed border-line text-[9px] text-fg-3">?</span>}
            <span className={`min-w-0 flex-1 truncate text-[11.5px] font-semibold ${o ? (selected ? "text-fg-1" : "text-fg-2") : "text-fg-3"}`}>{o ? o.name : "TBD"}</span>
            {selected && <Check className="h-3.5 w-3.5 shrink-0 text-gold" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}

function ChampionBox({ x, y, team }) {
  return (
    <div style={{ position: "absolute", left: x, top: y + HEAD_H, width: BOX_W, height: BOX_H }}
      className={`flex flex-col items-center justify-center gap-1 rounded-field border-2 px-3 text-center ${team ? "border-gold bg-gold/[.12]" : "border-dashed border-line bg-bg-0/40"}`}>
      <Trophy className={`h-5 w-5 ${team ? "text-gold" : "text-fg-3"}`} />
      {team ? (
        <>
          <TeamBadge name={team.name} id={team.id} size={32} />
          <span className="truncate text-[12px] font-black uppercase text-fg-1">{team.name}</span>
        </>
      ) : (
        <span className="text-[10.5px] font-semibold uppercase tracking-wide text-fg-3">Champion</span>
      )}
    </div>
  );
}

function BracketConnectors({ links }) {
  return (
    <svg className="pointer-events-none absolute inset-0" style={{ width: TREE_W, height: TREE_H + HEAD_H }}>
      {links.map((l, i) => {
        const y1 = l.y1 + HEAD_H, y2 = l.y2 + HEAD_H, midX = (l.x1 + l.x2) / 2;
        return <path key={i} d={`M ${l.x1} ${y1} H ${midX} V ${y2} H ${l.x2}`} fill="none"
          stroke={l.active ? "rgba(245,158,11,.65)" : "rgba(255,255,255,.14)"} strokeWidth={l.active ? 2 : 1.5} />;
      })}
    </svg>
  );
}

function BracketTree({ stages, picks, canEdit, onPick }) {
  const r16 = Array.from({ length: 8 }, (_, i) => stages.find(s => s.id === `r16_${i + 1}`));
  const qf = ["qf1", "qf2", "qf3", "qf4"].map(id => stages.find(s => s.id === id));
  const sf = ["sf1", "sf2"].map(id => stages.find(s => s.id === id));
  const final = stages.find(s => s.id === "final");
  const champion = final && optionsFor(final, stages, picks).find(o => o.id === picks.final) || null;

  const links = [
    ...r16.map((s, i) => ({ x1: colX(0) + BOX_W, y1: R16_CENTERS[i], x2: colX(1), y2: QF_CENTERS[Math.floor(i / 2)], active: !!picks[s.id] })),
    ...qf.map((s, i) => ({ x1: colX(1) + BOX_W, y1: QF_CENTERS[i], x2: colX(2), y2: SF_CENTERS[Math.floor(i / 2)], active: !!picks[s.id] })),
    ...sf.map((s, i) => ({ x1: colX(2) + BOX_W, y1: SF_CENTERS[i], x2: colX(3), y2: FINAL_CENTER, active: !!picks[s.id] })),
    { x1: colX(3) + BOX_W, y1: FINAL_CENTER, x2: colX(4), y2: FINAL_CENTER, active: !!picks.final },
  ];

  const Head = ({ x, w, children }) => <div style={{ position: "absolute", left: x, top: 0, width: w }} className="text-[11px] font-bold uppercase tracking-wider text-fg-3">{children}</div>;

  return (
    <div className="overflow-x-auto pb-2">
      <div style={{ position: "relative", width: TREE_W, height: TREE_H + HEAD_H, minWidth: TREE_W }}>
        <BracketConnectors links={links} />
        <Head x={colX(0)} w={BOX_W}>Round of 16</Head>
        <Head x={colX(1)} w={BOX_W}>Quarterfinals</Head>
        <Head x={colX(2)} w={BOX_W}>Semifinals</Head>
        <Head x={colX(3)} w={BOX_W}>Final</Head>
        <Head x={colX(4)} w={BOX_W}>Champion</Head>
        {r16.map((s, i) => <BracketMatchBox key={s.id} x={colX(0)} y={r16Top(i)} stage={s} opts={optionsFor(s, stages, picks)} pick={picks[s.id]} onPick={onPick} disabled={!canEdit} />)}
        {qf.map((s, i) => <BracketMatchBox key={s.id} x={colX(1)} y={QF_CENTERS[i] - BOX_H / 2} stage={s} opts={optionsFor(s, stages, picks)} pick={picks[s.id]} onPick={onPick} disabled={!canEdit} />)}
        {sf.map((s, i) => <BracketMatchBox key={s.id} x={colX(2)} y={SF_CENTERS[i] - BOX_H / 2} stage={s} opts={optionsFor(s, stages, picks)} pick={picks[s.id]} onPick={onPick} disabled={!canEdit} />)}
        <BracketMatchBox x={colX(3)} y={FINAL_CENTER - BOX_H / 2} stage={final} opts={optionsFor(final, stages, picks)} pick={picks.final} onPick={onPick} disabled={!canEdit} champion />
        <ChampionBox x={colX(4)} y={FINAL_CENTER - BOX_H / 2} team={champion} />
      </div>
    </div>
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
  const filledCount = stages.filter(s => picks[s.id]).length;
  const locked = t?.status !== "open" || (t?.lockAt && now >= new Date(t.lockAt).getTime());
  const canEdit = active && !locked && !pred?.isSettled;

  // Re-validates every later-round pick against the current picks, clearing any that no longer
  // correspond to a team that actually won its way into that slot — same graph
  // settle_bracket_tournament() walks server-side, so the UI never shows a stale pick.
  const pruneLater = next => { for (const s of stages) { if (s.round === "r16") continue; const opts = optionsFor(s, stages, next); if (next[s.id] && !opts.find(o => o.id === next[s.id])) delete next[s.id]; } return next; };

  // Clicking an already-selected match winner again clears that pick (and, via pruneLater, any
  // later-round pick that depended on them having won).
  const togglePick = (stageId, teamId) => setPicks(v => { const n = { ...v }; if (n[stageId] === teamId) delete n[stageId]; else n[stageId] = teamId; return pruneLater(n); });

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
          <p className="mt-2 max-w-xl text-small text-fg-2">Predict every match of {t.title}, from the round of 16 all the way to the champion. Your reward depends on how many of the {stages.length} matches you get right — the fewer mistakes, the bigger the payout.</p>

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

      {/* Knockout — a real bracket tree, left to right: round of 16 -> quarterfinals -> semifinals -> final -> champion */}
      <div>
        <h2 className="font-display text-[1.25rem] font-bold uppercase text-fg-1">Knockout stage</h2>
        <p className="mt-0.5 text-[12.5px] text-fg-3">Click the team you think wins each match — they advance along the bracket all the way to the champion.</p>
        <Card tone={1} pad="md" className="mt-3">
          <BracketTree stages={stages} picks={picks} canEdit={canEdit} onPick={togglePick} />
        </Card>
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
