// Bracket Predictions · tournament admin (site tab "bracket", supabase/bracket.sql).
//
// Everything that actually moves data already exists server-side (admin_upsert_bracket_
// tournament / lock_bracket_tournament / settle_bracket_tournament, all operator-key gated via
// support_is_op — same key src/support.js's getOpKey()/setOpKey() already manage for the Support
// Desk). This file is only the missing caller: a tournament list (admin_list_bracket_
// tournaments), a creator/editor, and an actual-results + lock/settle panel. No reward/mistake
// math happens here — settle_bracket_tournament is the only place that ever counts mistakes or
// credits coins; the one client-side number this file computes (a disabled-state preview) is
// explicitly labelled as such, never shown as an authoritative payout.
import { useEffect, useMemo, useState } from "react";
import { GitBranch, KeyRound, Loader2, Plus, RotateCcw, Lock, Coins, Check, X, Sparkles, AlertTriangle, ChevronRight } from "lucide-react";
import { Panel, Field, Text, Select, Btn, Pill, Table } from "./kit.jsx";
import { getOpKey, setOpKey } from "../support.js";
import { TEAMS, REWARD_LADDER, pullBracketState, adminListTournaments, adminUpsertTournament, adminLockTournament, adminSettleTournament, buildGroupStagePreset } from "../bracket.js";

// kit.jsx doesn't export a Dialog — the one this project already uses lives in AdminCatalog.jsx.
// Re-importing from there would create a circular import (AdminCatalog <- AdminPanel <- this
// file), so this section gets its own minimal modal shell, visually identical to that one.
function Modal({ open, onClose, title, children, width = 720 }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[140] grid place-items-center bg-black/70 p-3" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className="max-h-[92svh] w-full overflow-y-auto rounded-[20px] border border-line-strong bg-bg-1 p-5 shadow-2xl sm:p-6" style={{ maxWidth: width }}>
        <div className="mb-4 flex items-center gap-3">
          <h3 className="flex-1 font-display text-[1.4rem] font-bold uppercase leading-none text-fg-1">{title}</h3>
          <button type="button" onClick={onClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line hover:bg-white/5" aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const STATUS_TONE = { open: "emerald", locked: "gold", settled: "info" };
const fmtCoins = n => new Intl.NumberFormat("en-US").format(n || 0);
const fmtDate = iso => { try { return new Date(iso).toLocaleString([], { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); } catch { return iso || "—"; } };

// Mirrors optionsFor()'s graph-walk idea, but resolves REAL results (actualResults being built
// locally in the editor) instead of a player's predictions — kept separate from bracket.js's own
// optionsFor (that one is for the player-facing prediction UI only).
function realOptionsFor(stage, stages, actual) {
  if (stage.round === "group") return stage.groupPick.map(id => ({ id, name: TEAMS[id] || id }));
  if (stage.teamA && stage.teamB) return [{ id: stage.teamA, name: TEAMS[stage.teamA] || stage.teamA }, { id: stage.teamB, name: TEAMS[stage.teamB] || stage.teamB }];
  const resolve = slotId => {
    const picked = actual[slotId]; if (!picked) return null;
    return { id: picked, name: TEAMS[picked] || picked };
  };
  return [resolve(stage.slotA), resolve(stage.slotB)].filter(Boolean);
}

function KeyForm() {
  const [k, setK] = useState("");
  return (
    <form onSubmit={e => { e.preventDefault(); if (k.trim()) setOpKey(k); }} className="mx-auto mt-6 max-w-md space-y-3 rounded-[16px] border border-line bg-bg-1/80 p-6 shadow-hairline">
      <div className="flex items-center gap-2 text-[16px] font-semibold text-fg-1"><KeyRound className="h-5 w-5 text-gold" />Operator key required</div>
      <p className="text-[13px] leading-relaxed text-fg-3">Bracket tournaments are created, locked and settled through Supabase, gated by the same Live Support operator key as the Support Desk. Get it in Supabase → SQL Editor: <code className="rounded bg-bg-0 px-1 text-fg-2">select admin_key from support_config;</code></p>
      <input value={k} onChange={e => setK(e.target.value)} placeholder="Operator key" aria-label="Operator key" autoComplete="off" spellCheck={false}
        style={{ fontSize: 16 }} className="h-10 w-full rounded-[10px] border border-line bg-bg-0/60 px-3 font-mono text-fg-1 outline-none focus:border-brand/60" />
      <Btn tone="brand" icon={KeyRound} type="submit" disabled={!k.trim()}>Save key</Btn>
    </form>
  );
}

const GROUP_LETTERS = ["A", "B", "C", "D"];
const emptyGroups = size => GROUP_LETTERS.map(l => ({ name: `Group ${l}`, teamIds: Array(size).fill("") }));

function TournamentEditor({ initial, onClose, onSaved, onToast }) {
  const isNew = !initial?.id;
  const [title, setTitle] = useState(initial?.title || "");
  const [label, setLabel] = useState(initial?.competitionLabel || "");
  const [groupSize, setGroupSize] = useState(4);
  const [groups, setGroups] = useState(emptyGroups(4));
  const [lockAt, setLockAt] = useState(() => {
    const d = initial?.lockAt ? new Date(initial.lockAt) : new Date(Date.now() + 24 * 3600000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const setGroupName = (i, name) => setGroups(gs => gs.map((g, idx) => idx === i ? { ...g, name } : g));
  const setGroupTeam = (gi, ti, teamId) => setGroups(gs => gs.map((g, idx) => idx === gi ? { ...g, teamIds: g.teamIds.map((t, j) => j === ti ? teamId : t) } : g));
  const changeGroupSize = size => { setGroupSize(size); setGroups(emptyGroups(size)); };

  const applyQuickPreset = () => {
    const ids = Object.keys(TEAMS);
    const size = 4;
    setGroupSize(size);
    setGroups(GROUP_LETTERS.map((l, i) => ({ name: `Group ${l}`, teamIds: ids.slice(i * size, i * size + size) })));
    setLockAt(() => { const d = new Date(Date.now() + 24 * 3600000); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); });
    if (!title.trim()) setTitle("Z1 Bracket — Quick Test Cup");
    if (!label.trim()) setLabel("Z1 invitational, 16 clubs");
  };

  const allTeamsChosen = groups.every(g => g.teamIds.every(Boolean));
  const noDupes = useMemo(() => { const flat = groups.flatMap(g => g.teamIds).filter(Boolean); return new Set(flat).size === flat.length; }, [groups]);

  const save = async () => {
    setErr("");
    if (!title.trim()) return setErr("Title is required");
    if (!label.trim()) return setErr("Competition label is required");
    if (!lockAt) return setErr("Lock deadline is required");
    if (isNew) {
      if (!allTeamsChosen) return setErr("Pick a team for every slot in every group");
      if (!noDupes) return setErr("The same team can't appear twice across groups");
    }
    setBusy(true);
    try {
      const payload = { title: title.trim(), competitionLabel: label.trim(), lockAt: new Date(lockAt).toISOString() };
      if (initial?.id) payload.id = initial.id;
      if (isNew) payload.stages = buildGroupStagePreset({ groupSize, groups });
      const r = await adminUpsertTournament(payload);
      onToast?.(isNew ? "Tournament created" : "Tournament updated");
      onSaved?.(r.id || initial?.id);
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <Modal open onClose={onClose} title={isNew ? "New bracket tournament" : `Edit · ${initial.title}`} width={880}>
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Title"><Text style={{ fontSize: 16 }} value={title} onChange={e => setTitle(e.target.value)} placeholder="Z1 Bracket — Winter Cup" /></Field>
          <Field label="Competition label"><Text style={{ fontSize: 16 }} value={label} onChange={e => setLabel(e.target.value)} placeholder="Z1 invitational, 16 clubs" /></Field>
          <Field label="Lock deadline"><Text style={{ fontSize: 16 }} type="datetime-local" value={lockAt} onChange={e => setLockAt(e.target.value)} /></Field>
          {isNew && (
            <Field label="Group format">
              <Select style={{ fontSize: 16 }} value={groupSize} onChange={e => changeGroupSize(Number(e.target.value))}>
                <option value={4}>4 groups × 4 teams (16 total, group stage + R16/QF/SF/Final)</option>
                <option value={2}>4 groups × 2 teams (8 total, straight to QF/SF/Final)</option>
              </Select>
            </Field>
          )}
        </div>

        {isNew && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-[12.5px] text-fg-3">4 groups of {groupSize} real clubs, start to final. No clubs are invented — pick from the site's own 16-club roster.</p>
              <Btn tone="gold" size="sm" icon={Sparkles} onClick={applyQuickPreset}>Quick EPL-style preset</Btn>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {groups.map((g, gi) => (
                <div key={gi} className="rounded-[12px] border border-line bg-bg-2/40 p-3">
                  <input value={g.name} onChange={e => setGroupName(gi, e.target.value)} style={{ fontSize: 16 }}
                    className="mb-2 h-8 w-full rounded-[8px] border border-line bg-bg-0/60 px-2 text-[13px] font-semibold text-fg-1 outline-none focus:border-brand/60" />
                  <div className="space-y-1.5">
                    {g.teamIds.map((tid, ti) => (
                      <Select key={ti} style={{ fontSize: 16 }} value={tid} onChange={e => setGroupTeam(gi, ti, e.target.value)} className="h-9 text-[13px]">
                        <option value="">Choose a club…</option>
                        {Object.entries(TEAMS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                      </Select>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {err && <p className="flex items-center gap-1.5 text-[12.5px] text-danger"><AlertTriangle className="h-3.5 w-3.5" />{err}</p>}
        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Btn tone="ghost" onClick={onClose}>Cancel</Btn>
          <Btn tone="brand" icon={busy ? Loader2 : Check} disabled={busy} onClick={save}>{busy ? "Saving…" : "Save tournament"}</Btn>
        </div>
      </div>
    </Modal>
  );
}

function ResultsAndSettlePanel({ row, onClose, onChanged, onToast }) {
  const [stages, setStages] = useState(null);
  const [actual, setActual] = useState({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState("");
  const [confirmSettle, setConfirmSettle] = useState(false);
  const [settleResult, setSettleResult] = useState(null);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    // get_bracket_tournament_state is anon-safe and returns this tournament's own stages/
    // actualResults — reuse the same client wrapper the player-facing page already uses instead
    // of re-deriving the graph admin-side.
    pullBracketState(row.id).then(j => {
      if (!alive) return;
      if (!j?.tournament) throw new Error("could not load this tournament's stages");
      setStages(j.tournament.stages || []);
      setActual(j.tournament.actualResults || {});
    }).catch(e => { if (alive) setErr(e.message); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [row.id]);

  const orderedStages = useMemo(() => stages ? [...stages].sort((a, b) => {
    const rank = { group: 0, r16: 1, qf: 2, sf: 3, final: 4 };
    return (rank[a.round] ?? 9) - (rank[b.round] ?? 9);
  }) : [], [stages]);

  const pick = (stageId, teamId) => setActual(a => ({ ...a, [stageId]: teamId }));

  const saveResults = async () => {
    setBusy("save"); setErr("");
    try { await adminUpsertTournament({ id: row.id, actualResults: actual }); onToast?.("Results saved"); onChanged?.(); }
    catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const lock = async () => {
    setBusy("lock"); setErr("");
    try { await adminLockTournament(row.id); onToast?.("Tournament locked"); onChanged?.(); }
    catch (e) { setErr(e.message); } finally { setBusy(""); }
  };
  const settle = async () => {
    setBusy("settle"); setErr(""); setConfirmSettle(false);
    try { const r = await adminSettleTournament(row.id); setSettleResult(r); onToast?.(`Settled · ${r.settledCount ?? 0} predictions paid`); onChanged?.(); }
    catch (e) { setErr(e.message); } finally { setBusy(""); }
  };

  const finalStage = orderedStages.find(s => s.round === "final");
  const hasAnyResult = Object.keys(actual || {}).length > 0;
  const finalFilled = finalStage ? !!actual[finalStage.id] : hasAnyResult;
  const canSettle = row.status === "locked" && hasAnyResult && finalFilled;

  return (
    <Modal open onClose={onClose} title={`Manage · ${row.title}`} width={880}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={STATUS_TONE[row.status] || "neutral"}>{row.status}</Pill>
          <span className="text-[12px] text-fg-3">Locks {fmtDate(row.lockAt)} · {row.predictionCount ?? 0} prediction{row.predictionCount === 1 ? "" : "s"} submitted</span>
        </div>

        {loading ? (
          <p className="flex items-center gap-2 text-[13px] text-fg-3"><Loader2 className="h-4 w-4 animate-spin" />Loading stages…</p>
        ) : err && !stages ? (
          <p className="text-[12.5px] text-danger">{err}</p>
        ) : (
          <>
            <p className="text-[12.5px] text-fg-3">Record the real winner for each stage, start to final. Later stages only offer the teams that actually won the stages feeding them.</p>
            <div className="max-h-[42vh] space-y-1.5 overflow-y-auto rounded-[12px] border border-line bg-bg-2/30 p-2">
              {orderedStages.map(stage => {
                const opts = realOptionsFor(stage, stages, actual);
                return (
                  <div key={stage.id} className="flex flex-wrap items-center gap-2 rounded-[10px] bg-bg-0/40 px-2.5 py-2">
                    <span className="w-full shrink-0 text-[11.5px] font-semibold uppercase tracking-wide text-fg-3 sm:w-40 sm:whitespace-nowrap">{stage.label}</span>
                    <div className="flex flex-1 flex-wrap gap-1.5">
                      {opts.length === 0 && <span className="text-[12px] text-fg-3">waiting on an earlier result…</span>}
                      {opts.map(o => (
                        <button key={o.id} type="button" onClick={() => pick(stage.id, o.id)}
                          className={`rounded-full px-3 py-1 text-[12.5px] font-semibold transition-colors ${actual[stage.id] === o.id ? "bg-brand text-bg-0" : "bg-white/[.06] text-fg-2 hover:bg-white/[.1]"}`}>
                          {o.name}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {err && <p className="flex items-center gap-1.5 text-[12.5px] text-danger"><AlertTriangle className="h-3.5 w-3.5" />{err}</p>}
            {settleResult && (
              <p className="flex items-center gap-1.5 rounded-[10px] bg-emerald/10 px-3 py-2 text-[12.5px] text-emerald"><Check className="h-4 w-4" />Settled — {settleResult.settledCount ?? 0} prediction(s) paid out.</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <Btn tone="ghost" icon={busy === "save" ? Loader2 : Check} disabled={busy === "save"} onClick={saveResults}>{busy === "save" ? "Saving…" : "Save results"}</Btn>
              <div className="flex flex-wrap gap-2">
                <Btn tone="gold" icon={busy === "lock" ? Loader2 : Lock} disabled={busy === "lock" || row.status !== "open"} onClick={lock}>
                  {busy === "lock" ? "Locking…" : "Заблокировать сетку"}
                </Btn>
                <Btn tone="emerald" icon={busy === "settle" ? Loader2 : Coins} disabled={busy === "settle" || !canSettle || row.status === "settled"} onClick={() => setConfirmSettle(true)}>
                  {busy === "settle" ? "Calculating…" : "Рассчитать и начислить награды"}
                </Btn>
              </div>
            </div>
            {!canSettle && row.status !== "settled" && (
              <p className="text-[11.5px] text-fg-3">Payout unlocks once the tournament is locked and at least the Final's result is recorded.</p>
            )}
          </>
        )}
      </div>

      {confirmSettle && (
        <Modal open onClose={() => setConfirmSettle(false)} title="Confirm payout" width={460}>
          <div className="space-y-3">
            <p className="flex items-center gap-1.5 text-[13px] font-semibold text-gold"><AlertTriangle className="h-4 w-4" />This pays real wallet coins — it can't be un-paid.</p>
            <p className="text-[13px] text-fg-2">Every submitted prediction is scored against the results above and paid on this fixed ladder:</p>
            <ul className="space-y-1 rounded-[10px] bg-bg-2/40 p-3 text-[12.5px] text-fg-2">
              <li>0 mistakes → <b className="text-gold">{fmtCoins(REWARD_LADDER[0])}</b></li>
              <li>1 mistake → <b className="text-gold">{fmtCoins(REWARD_LADDER[1])}</b></li>
              <li>2–3 mistakes → <b className="text-gold">{fmtCoins(REWARD_LADDER["2to3"])}</b></li>
              <li>4+ mistakes → <b className="text-gold">{fmtCoins(REWARD_LADDER["4plus"])}</b></li>
            </ul>
            <p className="text-[11.5px] text-fg-3">The server (settle_bracket_tournament) counts mistakes and pays every wallet — this dialog shows the ladder only, it never computes a payout itself.</p>
            <div className="flex justify-end gap-2 pt-1">
              <Btn tone="ghost" onClick={() => setConfirmSettle(false)}>Cancel</Btn>
              <Btn tone="emerald" icon={Coins} onClick={settle}>Pay out now</Btn>
            </div>
          </div>
        </Modal>
      )}
    </Modal>
  );
}

export default function BracketTournaments({ onToast }) {
  const [hasKey, setHasKey] = useState(!!getOpKey());
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [editing, setEditing] = useState(null); // {} for new, row for edit
  const [managing, setManaging] = useState(null); // row

  const refresh = () => {
    if (!getOpKey()) { setHasKey(false); return; }
    setHasKey(true); setLoading(true); setErr("");
    adminListTournaments().then(r => setRows(Array.isArray(r) ? r : [])).catch(e => setErr(e.message)).finally(() => setLoading(false));
  };
  useEffect(() => {
    refresh();
    // setOpKey() (support.js) fires this same "z1:support" event the Support Desk already
    // listens for — pick it up here too so saving the key re-renders this section immediately,
    // without a full page reload.
    const onKeyChange = () => refresh();
    window.addEventListener("z1:support", onKeyChange);
    return () => window.removeEventListener("z1:support", onKeyChange);
  }, []);

  if (!hasKey) {
    return (
      <Panel title="Bracket Predictions · tournament admin" icon={GitBranch} desc="VIP-only start-to-final bracket game (src/components/BracketPredictions.jsx, src/bracket.js, supabase/bracket.sql).">
        <KeyForm />
      </Panel>
    );
  }

  return (
    <Panel title="Bracket Predictions · tournament admin" icon={GitBranch}
      desc="Create tournaments, record real results, lock predictions, and pay out the fixed reward ladder. All numbers are computed server-side by settle_bracket_tournament — this panel only ever calls it."
      right={<Btn tone="brand" size="sm" icon={Plus} onClick={() => setEditing({})}>New tournament</Btn>}>

      {loading ? (
        <p className="flex items-center gap-2 text-[13px] text-fg-3"><Loader2 className="h-4 w-4 animate-spin" />Loading tournaments…</p>
      ) : err ? (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-[12.5px] text-danger"><AlertTriangle className="h-3.5 w-3.5" />{err}</p>
          <Btn size="sm" tone="ghost" icon={RotateCcw} onClick={refresh}>Retry</Btn>
        </div>
      ) : (
        <Table head={["Title", "Competition", "Format", "Status", "Locks", "Predictions", ""]} empty={rows.length ? null : "No tournaments yet — create one to get started."}>
          {rows.map(r => (
            <tr key={r.id}>
              <td className="font-semibold text-fg-1">{r.title}</td>
              <td className="text-fg-3">{r.competitionLabel}</td>
              <td><Pill>bracket</Pill></td>
              <td><Pill tone={STATUS_TONE[r.status] || "neutral"}>{r.status}</Pill></td>
              <td className="text-fg-3">{fmtDate(r.lockAt)}</td>
              <td className="num text-fg-2">{r.predictionCount ?? 0}</td>
              <td className="text-right"><Btn size="sm" tone="ghost" icon={ChevronRight} onClick={() => setManaging(r)}>Manage</Btn></td>
            </tr>
          ))}
        </Table>
      )}

      {editing && <TournamentEditor initial={editing.id ? editing : null} onClose={() => setEditing(null)} onToast={onToast} onSaved={() => { setEditing(null); refresh(); }} />}
      {managing && <ResultsAndSettlePanel row={managing} onClose={() => setManaging(null)} onToast={onToast} onChanged={refresh} />}
    </Panel>
  );
}
