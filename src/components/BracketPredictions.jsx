// Z1 "Bracket Predictions" — VIP-only, start-to-final tournament bracket game.
// Server side: supabase/bracket.sql (bracket_tournaments/bracket_predictions, RLS, RPC). Client
// bridge: src/bracket.js (remote-first, local demo fallback — same pattern as vip.js). The
// reward ladder (0 mistakes → 1,000,000 / 1 → 500,000 / 2-3 → 100,000 / 4+ → 0) and every
// mistake-count/reward number here comes from the server (or, offline, from bracket.js's own
// honestly-labelled local demo settlement) — never invented or computed by this component.
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Trophy, Lock, Clock3, CheckCircle2, Sparkles, ArrowRight, TriangleAlert, Check, X, MousePointer2 } from "lucide-react";
import { Card, CardHeader, Badge, Button } from "../ui/index.js";
import { page } from "../motion.js";
import { fmt } from "../data.js";
import { fmtLeft } from "./Timer.jsx";
import { pullBracketState, submitPrediction, optionsFor } from "../bracket.js";

const LADDER = [
  { label: "0 mistakes", value: "1,000,000", amount: 1000000, tone: "gold" },
  { label: "1 mistake", value: "500,000", amount: 500000, tone: "gold" },
  { label: "2–3 mistakes", value: "100,000", amount: 100000, tone: "neutral" },
  { label: "4+ mistakes", value: "0", amount: 0, tone: "neutral" },
];

// A small original emblem — initials over a deterministic gradient (hashed from the club name),
// never a copied crest or competition logo (project rule: real clubs are named for factual
// grouping only, see players.js's REAL_CLUB_LEAGUES — no branding/artwork is ever reused).
function TeamBadge({ name, size = 28 }) {
  const { hue, initials } = useMemo(() => {
    let h = 0; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    const words = name.split(" ").filter(Boolean);
    const init = ((words[0]?.[0] || "") + (words[1]?.[0] || words[0]?.[1] || "")).toUpperCase();
    return { hue: h % 360, initials: init };
  }, [name]);
  return (
    <span aria-hidden="true" style={{ width: size, height: size, minWidth: size, background: `linear-gradient(135deg, hsl(${hue} 70% 42%), hsl(${(hue + 45) % 360} 70% 24%))` }}
      className="grid shrink-0 place-items-center rounded-full text-[10.5px] font-black leading-none text-white/95 ring-1 ring-white/15">
      {initials}
    </span>
  );
}

// A team's own field in the pool list: big emblem + name, draggable with the mouse onto a
// DropZone, or click-to-arm (gold ring) as a tap/touch fallback — then click a zone to place it.
function TeamCard({ team, armed, badgeTag, disabled, onDragStart, onClick }) {
  return (
    <div draggable={!disabled} onDragStart={onDragStart} onClick={disabled ? undefined : onClick} role="button" aria-pressed={armed}
      className={`flex items-center gap-3 rounded-field border px-3 py-2.5 transition-colors ${disabled ? "cursor-not-allowed opacity-50 border-line bg-bg-0/30" : armed ? "cursor-grab border-gold bg-gold/[.12] ring-1 ring-gold/40 active:cursor-grabbing" : "cursor-grab border-line bg-bg-0/50 hover:border-gold/35 active:cursor-grabbing"}`}>
      <TeamBadge name={team.name} size={34} />
      <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-fg-1">{team.name}</span>
      {badgeTag && <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wide ${badgeTag === "2ND" ? "bg-emerald/20 text-emerald" : "bg-gold/20 text-gold"}`}>{badgeTag}</span>}
      {armed && <Check className="h-4 w-4 shrink-0 text-gold" strokeWidth={3} />}
    </div>
  );
}

// A large, hard-to-miss outcome section to the right of a group/matchup's team pool. Accepts a
// team dropped by mouse (dragover highlights it in its own tone), or a click once a pool card is
// armed. Clicking a filled zone (or its × button) clears that pick, same as removing a drop.
function DropZone({ label, sublabel, tone, team, highlight, disabled, armedAvailable, onDragOver, onDragLeave, onDrop, onClear, onClick }) {
  const filled = !!team;
  const toneCls = tone === "emerald" ? { border: "border-emerald", bg: "bg-emerald/[.1]", text: "text-emerald" } : { border: "border-gold", bg: "bg-gold/[.1]", text: "text-gold" };
  return (
    <div onDragOver={e => { if (!disabled) { e.preventDefault(); onDragOver(); } }} onDragLeave={onDragLeave}
      onDrop={e => { if (!disabled) { e.preventDefault(); onDrop(e); } }} onClick={disabled ? undefined : onClick}
      className={`flex min-h-[66px] flex-1 items-center gap-3 rounded-field border-2 px-4 py-3 transition-colors ${
        filled ? `${toneCls.border} ${toneCls.bg} border-solid` : highlight ? `${toneCls.border} ${toneCls.bg} border-dashed` : "border-line/70 bg-bg-0/30 border-dashed"
      } ${!disabled && (armedAvailable || filled) ? "cursor-pointer" : ""}`}>
      {filled ? (
        <>
          <TeamBadge name={team.name} size={36} />
          <span className="min-w-0 flex-1 truncate text-[14.5px] font-bold text-fg-1">{team.name}</span>
          {!disabled && (
            <button type="button" onClick={e => { e.stopPropagation(); onClear(); }} className="shrink-0 rounded-full p-1.5 text-fg-3 hover:bg-bg-0 hover:text-rose-300" aria-label="Clear pick">
              <X className="h-4 w-4" />
            </button>
          )}
        </>
      ) : (
        <div>
          <div className={`text-[12.5px] font-black uppercase tracking-wider ${toneCls.text}`}>{label}</div>
          {sublabel && <div className="mt-0.5 text-[11px] text-fg-3">{sublabel}</div>}
        </div>
      )}
    </div>
  );
}

export default function BracketPredictions({ user, vipSub, onSignIn, onOpenVip, onGoToBalance, onSimulateDemo }) {
  const [data, setData] = useState(null);
  const [picks, setPicks] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [armed, setArmed] = useState(null);
  const [hoverZone, setHoverZone] = useState(null);

  useEffect(() => { let on = true; pullBracketState().then(d => { if (on) { setData(d); if (d.myPrediction?.picks) setPicks(d.myPrediction.picks); } }); return () => { on = false; }; }, []);
  useEffect(() => { const i = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(i); }, []);

  const t = data?.tournament;
  const active = !!data?.vipActive;
  const pred = data?.myPrediction;
  const stages = t?.stages || [];
  const groups = t?.groups || [];
  const koStages = stages.filter(s => s.round !== "group");
  const filledCount = stages.filter(s => picks[s.id]).length;
  const locked = t?.status !== "open" || (t?.lockAt && now >= new Date(t.lockAt).getTime());
  const canEdit = active && !locked && !pred?.isSettled;

  // Re-validates every knockout pick against the current group/earlier-stage picks, clearing any
  // that no longer correspond to a team actually in that slot — same graph settle_bracket_
  // tournament() walks server-side, so the UI never shows a stale KO pick.
  const pruneKO = next => { for (const s of koStages) { const opts = optionsFor(s, stages, groups, next); if (next[s.id] && !opts.find(o => o.id === next[s.id])) delete next[s.id]; } return next; };

  const setPick = (stageId, teamId) => setPicks(v => pruneKO({ ...v, [stageId]: teamId }));
  const clearKO = stageId => setPicks(v => { const n = { ...v }; delete n[stageId]; return pruneKO(n); });

  // Dropping (or click-assigning) a team onto a group's "1st"/"2nd" zone: toggles off if it's
  // already there, otherwise assigns it and bumps it out of the other place if it was there —
  // a team can't hold both. Used by both the drag-and-drop path and the click-to-arm fallback.
  const pickGroupPlace = (groupId, teamId, place) => setPicks(v => {
    const key = `${groupId}${place}`, otherKey = `${groupId}${place === 1 ? 2 : 1}`;
    const next = { ...v };
    if (next[key] === teamId) delete next[key];
    else { next[key] = teamId; if (next[otherKey] === teamId) delete next[otherKey]; }
    return pruneKO(next);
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
        <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-fg-3"><MousePointer2 className="h-3.5 w-3.5 shrink-0" />Drag a team with your mouse onto Winner or Advances — or click a team, then click a section. Both qualify for the knockout stage.</p>
        <div className="mt-3 grid grid-cols-1 gap-3">
          {groups.map(g => (
            <Card key={g.id} tone={1} pad="md">
              <span className="text-[14px] font-bold uppercase tracking-wide text-fg-1">{g.label}</span>
              <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-stretch">
                <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:w-[42%] lg:flex-none">
                  {g.teams.map(te => (
                    <TeamCard key={te.id} team={te} armed={armed === te.id} disabled={!canEdit}
                      badgeTag={picks[`${g.id}1`] === te.id ? "1ST" : picks[`${g.id}2`] === te.id ? "2ND" : null}
                      onDragStart={e => { e.dataTransfer.setData("text/plain", te.id); e.dataTransfer.effectAllowed = "move"; }}
                      onClick={() => setArmed(a => a === te.id ? null : te.id)} />
                  ))}
                </div>
                <div className="flex flex-1 flex-col gap-2.5">
                  <DropZone label="WINNER" sublabel="Group 1st place" tone="gold" disabled={!canEdit}
                    team={g.teams.find(te => picks[`${g.id}1`] === te.id) || null}
                    highlight={hoverZone === `${g.id}1`} armedAvailable={!!armed && g.teams.some(te => te.id === armed)}
                    onDragOver={() => setHoverZone(`${g.id}1`)} onDragLeave={() => setHoverZone(h => h === `${g.id}1` ? null : h)}
                    onDrop={e => { const id = e.dataTransfer.getData("text/plain"); if (g.teams.some(te => te.id === id)) pickGroupPlace(g.id, id, 1); setHoverZone(null); setArmed(null); }}
                    onClear={() => pickGroupPlace(g.id, picks[`${g.id}1`], 1)}
                    onClick={() => { if (picks[`${g.id}1`]) pickGroupPlace(g.id, picks[`${g.id}1`], 1); else if (armed && g.teams.some(te => te.id === armed)) { pickGroupPlace(g.id, armed, 1); setArmed(null); } }} />
                  <DropZone label="ADVANCES" sublabel="Group 2nd place — also qualifies" tone="emerald" disabled={!canEdit}
                    team={g.teams.find(te => picks[`${g.id}2`] === te.id) || null}
                    highlight={hoverZone === `${g.id}2`} armedAvailable={!!armed && g.teams.some(te => te.id === armed)}
                    onDragOver={() => setHoverZone(`${g.id}2`)} onDragLeave={() => setHoverZone(h => h === `${g.id}2` ? null : h)}
                    onDrop={e => { const id = e.dataTransfer.getData("text/plain"); if (g.teams.some(te => te.id === id)) pickGroupPlace(g.id, id, 2); setHoverZone(null); setArmed(null); }}
                    onClear={() => pickGroupPlace(g.id, picks[`${g.id}2`], 2)}
                    onClick={() => { if (picks[`${g.id}2`]) pickGroupPlace(g.id, picks[`${g.id}2`], 2); else if (armed && g.teams.some(te => te.id === armed)) { pickGroupPlace(g.id, armed, 2); setArmed(null); } }} />
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Knockout */}
      <div>
        <h2 className="font-display text-[1.25rem] font-bold uppercase text-fg-1">Knockout stage</h2>
        <p className="mt-0.5 flex items-center gap-1.5 text-[12.5px] text-fg-3"><MousePointer2 className="h-3.5 w-3.5 shrink-0" />Drag the winning team onto the section on the right, through the quarterfinals, semifinals and the final.</p>
        {["qf", "sf", "final"].map(round => {
          const rs = koStages.filter(s => s.round === round);
          if (!rs.length) return null;
          return (
            <div key={round} className="mt-3 space-y-3">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-fg-3">{round === "qf" ? "Quarterfinals" : round === "sf" ? "Semifinals" : "Final"}</h3>
              <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                {rs.map(s => {
                  const opts = optionsFor(s, stages, groups, picks);
                  const ready = opts.length >= 2;
                  return (
                    <Card key={s.id} tone={1} pad="md" className={round === "final" ? "border-gold/35 bg-gold/[.05]" : ""}>
                      <div className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide text-fg-1">{round === "final" && <Trophy className="h-4 w-4 text-gold" />}{s.label}</div>
                      {!ready ? (
                        <p className="mt-2.5 text-[11.5px] leading-snug text-fg-3">Fill in the earlier stages first.</p>
                      ) : (
                        <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-stretch">
                          <div className="flex flex-1 flex-col gap-2 sm:w-[42%] sm:flex-none">
                            {opts.map(o => (
                              <TeamCard key={o.id} team={o} armed={armed === o.id} disabled={!canEdit}
                                badgeTag={picks[s.id] === o.id ? (round === "final" ? "CHAMPION" : "ADVANCES") : null}
                                onDragStart={e => { e.dataTransfer.setData("text/plain", o.id); e.dataTransfer.effectAllowed = "move"; }}
                                onClick={() => setArmed(a => a === o.id ? null : o.id)} />
                            ))}
                          </div>
                          <DropZone label={round === "final" ? "CHAMPION" : "ADVANCES"} sublabel={round === "final" ? "Wins the whole bracket" : "Moves to the next round"} tone="gold" disabled={!canEdit}
                            team={opts.find(o => picks[s.id] === o.id) || null}
                            highlight={hoverZone === s.id} armedAvailable={!!armed && opts.some(o => o.id === armed)}
                            onDragOver={() => setHoverZone(s.id)} onDragLeave={() => setHoverZone(h => h === s.id ? null : h)}
                            onDrop={e => { const id = e.dataTransfer.getData("text/plain"); if (opts.some(o => o.id === id)) setPick(s.id, id); setHoverZone(null); setArmed(null); }}
                            onClear={() => clearKO(s.id)}
                            onClick={() => { if (picks[s.id]) clearKO(s.id); else if (armed && opts.some(o => o.id === armed)) { setPick(s.id, armed); setArmed(null); } }} />
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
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
