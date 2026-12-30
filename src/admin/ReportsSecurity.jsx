// Reports & Security: admin audit log, a simple anomaly radar, and a JSON backup/restore of
// the whole LiveOps config (packs, odds, players, economy settings).
import { useEffect, useMemo, useRef, useState } from "react";
import { ShieldAlert, FileJson, Download, Upload, AlertTriangle, History } from "lucide-react";
import { Panel, Btn, Table, Pill } from "./kit.jsx";
import { backend } from "../auth.js";
import { getAuditLog } from "../auditLog.js";
import { getUserLog } from "../activityLog.js";
import { live, setLive, DEFAULTS } from "../live.js";
import { listSecurityEvents } from "../security.js";

const MAX_IMPORT_BYTES = 1024 * 1024; // 1 MB is far above a real config export
const EVENT_LABEL = { login_failed: "Failed sign-in", admin_key_failed: "Wrong admin key", reset_requested: "Password reset requested", admin_login: "Admin sign-in", order_rejected: "Order rejected by server", signup: "Sign-up", login_ok_new_device: "New device" };
const EVENT_TONE = { login_failed: "gold", admin_key_failed: "danger", order_rejected: "danger", reset_requested: "info", admin_login: "neutral" };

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
  const [events, setEvents] = useState({ rows: null, error: "" });
  useEffect(() => { let on = true; listSecurityEvents().then(rows => on && setEvents({ rows: Array.isArray(rows) ? rows : [], error: "" })).catch(e => on && setEvents({ rows: null, error: e.message })); return () => { on = false; }; }, [tick]);

  const downloadConfig = () => {
    const blob = new Blob([JSON.stringify(live(), null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `z1-liveops-config-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href);
  };
  const importConfig = e => {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file) return;
    if (!/\.json$/i.test(file.name) || (file.type && file.type !== "application/json")) { onToast?.("Only .json files are accepted — nothing was changed."); return; }
    if (file.size > MAX_IMPORT_BYTES) { onToast?.("That file is over 1 MB — nothing was changed."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== "object") throw new Error("not an object");
        if (Array.isArray(parsed)) throw new Error("not an object");
        // Only keys the config actually has are applied (blocks "__proto__"/"constructor" and stray fields).
        const clean = {}; for (const k of Object.keys(DEFAULTS)) if (Object.prototype.hasOwnProperty.call(parsed, k)) clean[k] = parsed[k];
        if (!Object.keys(clean).length) throw new Error("no known fields");
        setLive({ ...DEFAULTS, ...clean });
        onToast?.("Config imported and applied live.");
      } catch { onToast?.("That file isn't a valid Z1 LiveOps config — nothing was changed."); }
    };
    reader.readAsText(file);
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

      <Panel title="Security events (server)" icon={ShieldAlert} desc="Failed sign-ins, wrong admin keys, password-reset requests and orders the server rejected. Identifiers are masked. Needs supabase/security.sql."
        right={<Btn size="sm" onClick={() => setTick(t => t + 1)}>Refresh</Btn>}>
        {events.error ? <div className="rounded-[12px] border border-dashed border-line-strong px-4 py-6 text-center text-[13px] text-fg-3">Not available: {events.error}</div> : (
          <Table head={["When", "Event", "Detail", "Browser"]} min={620} empty={events.rows && !events.rows.length ? "No events yet." : events.rows ? null : "Loading…"}>
            {(events.rows || []).map(ev => <tr key={ev.id}><td className="whitespace-nowrap text-fg-3">{new Date(ev.at).toLocaleString()}</td><td><Pill tone={EVENT_TONE[ev.kind] || "neutral"}>{EVENT_LABEL[ev.kind] || ev.kind}</Pill></td><td className="text-fg-2">{ev.detail}</td><td className="max-w-[220px] truncate text-fg-3">{ev.ua}</td></tr>)}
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
