// Football Draft economy + history, in one place.
import { useMemo, useState } from "react";
import { Swords, RotateCcw, History as HistoryIcon } from "lucide-react";
import { Panel, Field, Num, Slider, Btn, Table, Pill } from "./kit.jsx";
import { DEFAULTS } from "../live.js";
import { ROUNDS } from "../draft.js";
import { getDraftHistory } from "../draftHistory.js";

export default function DraftControl({ L, save }) {
  const d = L.draft;
  const setReward = (i, v) => save(c => ({ ...c, draft: { ...c.draft, rewards: c.draft.rewards.map((r, j) => (j === i ? Math.max(0, +v || 0) : r)) } }));
  const history = useMemo(() => getDraftHistory(), []);
  const [tick, setTick] = useState(0);
  const list = useMemo(() => getDraftHistory(), [tick]);

  return (
    <div className="space-y-5">
      <Panel title="Entry & stage prizes" icon={Swords}
        desc="Changes apply to every Draft run on the site immediately — unlike the arcade RTP sliders, this isn't an admin-only test mode."
        right={<Btn size="sm" icon={RotateCcw} onClick={() => save({ draft: DEFAULTS.draft }, "Reset Draft economy to defaults")}>Defaults</Btn>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Entry cost (coins)" hint="Default 150,000">
            <Num min={0} step={5000} value={d.cost} onChange={v => save(c => ({ ...c, draft: { ...c.draft, cost: Math.max(0, +v || 0) } }), `Set Draft entry cost to ${v}`)} />
          </Field>
          {ROUNDS.map((r, i) => (
            <Field key={r.id} label={`Prize after ${i} win${i === 1 ? "" : "s"}`} hint={i === 0 ? "Consolation" : r.label}>
              <Num min={0} step={5000} value={d.rewards[i]} onChange={v => setReward(i, v)} />
            </Field>
          ))}
          <Field label={`Prize after ${ROUNDS.length} wins`} hint="Trophy run — full clear">
            <Num min={0} step={5000} value={d.rewards[ROUNDS.length]} onChange={v => setReward(ROUNDS.length, v)} />
          </Field>
        </div>
        <div className="mt-4 border-t border-line pt-4">
          <Slider label="Draft Win Modifier" min={70} max={110} step={1} value={d.winMod}
            onChange={v => save(c => ({ ...c, draft: { ...c.draft, winMod: v } }))}
            color={d.winMod > 100 ? "rgb(var(--brand))" : d.winMod < 90 ? "rgb(var(--gold))" : "rgb(var(--brand))"} />
          <p className="mt-2 text-[11.5px] text-fg-3">Scales the player's effective team strength before it's compared to each round's opponent rating — 100% is the balanced default; above raises match win chances, below lowers them. Never touches the fixed key-moment percentages the player sees before choosing a shot or a tackle.</p>
        </div>
      </Panel>

      <Panel title="Draft history" icon={HistoryIcon} desc="Every Draft run finished on this browser (most recent first). Demo-architecture note: there is no server, so this is this browser's own record, not every player's across every device."
        right={<Btn size="sm" icon={RotateCcw} onClick={() => setTick(t => t + 1)}>Refresh</Btn>}>
        <Table head={["Player", "Squad OVR", "Chemistry", "Stage reached", "Prize", "When"]} min={720} empty={list.length ? null : "No Draft runs recorded yet."}>
          {list.map(h => (
            <tr key={h.id}>
              <td><b className="text-fg-1">{h.nickname || "Guest"}</b></td>
              <td className="num">{h.ovr ?? "—"}</td>
              <td className="num">{h.chem ?? "—"}</td>
              <td><Pill tone={h.wins >= ROUNDS.length ? "gold" : "neutral"}>{h.stage}</Pill></td>
              <td className="num text-gold">{h.prize ? `+${h.prize.toLocaleString()}` : "—"}</td>
              <td className="whitespace-nowrap text-fg-3">{new Date(h.at).toLocaleString()}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </div>
  );
}
