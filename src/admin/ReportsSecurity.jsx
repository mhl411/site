// Reports & Security: admin audit log, a simple anomaly radar, and a JSON backup/restore of
// the whole LiveOps config (packs, odds, players, economy settings).
import { useMemo, useRef, useState } from "react";
import { ShieldAlert, FileJson, Download, Upload, AlertTriangle, History } from "lucide-react";
import { Panel, Btn, Table, Pill } from "./kit.jsx";
import { backend } from "../auth.js";
import { getAuditLog } from "../auditLog.js";
import { getUserLog } from "../activityLog.js";
import { live, setLive, DEFAULTS } from "../live.js";

// Win streak: scan this account's own "game" category entries (Arcade + Card Upgrader rounds),
// most recent first, and count consecutive wins from the top. Flags a streak over 5.
function winStreak(userId) {
  const rounds = getUserLog(userId, 60).filter(e => e.category === "game" && e.details && typeof e.details.win === "boolean");
  let streak = 0;
  for (const r of rounds) { if (r.details.win) streak++; else break; }
  return streak;
}
// Balance growth: this account's last-synced wallet history (up to 6 points, auth.js's syncWallet).
// Flags more than +500% within the last hour. Approximate by nature — a real backend would watch
// every transaction server-side instead of a handful of synced snapshots.
function balanceGrowth(u) {
  const hist = u.wallet?.history || []; if (hist.length < 2) return null;
  const now = Date.now(), hourAgo = hist.filter(h => now - h.at <= 60 * 60 * 1000);
  if (!hourAgo.length) return null;
  const base = hourAgo[0], latest = hist[hist.length - 1];
  if (base.total <= 0 || latest.total <= base.total * 6) return null;
  return Math.round((latest.total / base.total - 1) * 100);
}

function useAnomalies() {
  return useMemo(() => {
    const users = backend.listUsers(), out = [];
    for (const u of users) {
      const streak = winStreak(u.id);
      if (streak > 5) out.push({ id: u.id + "-streak", nickname: u.nickname, kind: "Win streak", detail: `${streak} wins in a row` });
      const growth = balanceGrowth(u);
      if (growth != null) out.push({ id: u.id + "-growth", nickname: u.nickname, kind: "Balance growth", detail: `+${growth}% in the last hour` });
    }
    return out;
  }, []);
}

export default function ReportsSecurity({ onToast }) {
  const [tick, setTick] = useState(0);
  const audit = useMemo(() => getAuditLog(), [tick]);
  const anomalies = useAnomalies();
  const fileRef = useRef(null);

  const downloadConfig = () => {
    const blob = new Blob([JSON.stringify(live(), null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `z1-liveops-config-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const importConfig = e => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object") throw new Error("not an object");
        setLive({ ...DEFAULTS, ...parsed });
        onToast?.("Config imported and applied live.");
      } catch { onToast?.("That file isn't a valid Z1 LiveOps config — nothing was changed."); }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-5">
      <Panel title="Suspicious activity radar" icon={AlertTriangle}
        desc="Flags accounts with a win streak over 5 in a row, or a synced balance that grew more than 500% within an hour. A lead to check, not proof of anything — this demo has no server-side detection.">
        {anomalies.length === 0 ? <div className="rounded-[12px] border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-3">Nothing flagged right now.</div> : (
          <Table head={["Account", "Flag", "Detail"]} min={520}>
            {anomalies.map(a => (
              <tr key={a.id}><td><b className="text-fg-1">{a.nickname}</b></td><td><Pill tone="danger">{a.kind}</Pill></td><td className="text-fg-2">{a.detail}</td></tr>
            ))}
          </Table>
        )}
      </Panel>

      <Panel title="Admin audit log" icon={History} desc="Every tracked change made in this panel (RTP, pack odds, prize payouts, balance edits, promos), most recent first."
        right={<Btn size="sm" onClick={() => setTick(t => t + 1)}>Refresh</Btn>}>
        <Table head={["When", "Action"]} min={520} empty={audit.length ? null : "No admin actions logged yet."}>
          {audit.map(a => <tr key={a.id}><td className="whitespace-nowrap text-fg-3">{new Date(a.at).toLocaleString()}</td><td className="text-fg-1">{a.title}</td></tr>)}
        </Table>
      </Panel>

      <Panel title="Backup & restore" icon={FileJson} desc="The whole LiveOps config — packs, player odds, custom players/SBCs, economy settings — as one JSON file.">
        <div className="flex flex-wrap gap-2">
          <Btn tone="brand" icon={Download} onClick={downloadConfig}>Download config (.json)</Btn>
          <Btn icon={Upload} onClick={() => fileRef.current?.click()}>Load config</Btn>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={importConfig} />
        </div>
      </Panel>
    </div>
  );
}
