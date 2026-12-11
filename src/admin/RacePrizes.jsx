// Turnover Race prize payouts. Honesty note (same pattern as the Users tab's wallet column):
// there is no server, so "Top 10" here is built from each account's own last-synced XP
// snapshot (auth.js's syncRace, pushed by that account's own browser session) — not a live
// cross-device leaderboard. An account that has never opened the site signed in this season
// simply has no row yet.
import { useMemo, useState } from "react";
import { Trophy, RotateCcw, Gift, Check, Medal } from "lucide-react";
import { Panel, Field, Num, Btn, Table, Pill } from "./kit.jsx";
import { backend } from "../auth.js";
import { seasonOf, xpOf, CUP_PRIZES } from "../cup.js";
import { fmt } from "../data.js";
import { RANK_TIERS } from "../ranks.js";

// Rank/Status ladder (Bronze → Diamond, supabase/ranks.sql) admin bindings: the two per-call
// anti-abuse limits register_turnover() reads from admin_config.data->'ranks' (see live.js's
// DEFAULTS.ranks and ranks.sql's own footer comment for the exact key names), plus a read-only
// view of the 6 server-seeded tiers. The tiers themselves have no live write path yet — they are
// upserted by rank_tiers' own `on conflict do update` in ranks.sql, not read/written from here —
// so this is a display only, not an editor, until a matching admin RPC exists.
function RanksPanel({ L, save }) {
  const r = L.ranks || { max_turnover_per_call: 2000000, min_call_interval_s: 1 };
  const set = patch => save(cfg => ({ ...cfg, ranks: { ...(cfg.ranks || r), ...patch } }));
  return (
    <>
      <Panel title="Rank / Status ladder · limits" icon={Medal}
        desc="Anti-abuse limits for register_turnover() (supabase/ranks.sql) — a per-call ceiling and the minimum gap between one user's calls. Live for every visitor, not an admin-only test mode.">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Max turnover per call (coins)" hint="Default 2,000,000">
            <Num min={0} step={100000} value={r.max_turnover_per_call} onChange={v => set({ max_turnover_per_call: v === "" ? 2000000 : Math.max(0, v) })} />
          </Field>
          <Field label="Min. seconds between calls" hint="Default 1">
            <Num min={0} step={1} value={r.min_call_interval_s} onChange={v => set({ min_call_interval_s: v === "" ? 1 : Math.max(0, v) })} />
          </Field>
        </div>
      </Panel>
      <Panel title="Rank tiers (read-only)" icon={Trophy}
        desc="Server-seeded via the rank_tiers table's own upsert in supabase/ranks.sql — no live editor exists for these yet, so they're shown here, not edited. Change ranks.sql and redeploy to change a threshold or reward.">
        <Table head={["Tier", "Turnover threshold", "Reward"]} min={480}>
          {RANK_TIERS.map(t => (
            <tr key={t.key}>
              <td className="font-semibold capitalize text-fg-1">{t.label}</td>
              <td className="num text-fg-2">{fmt(t.threshold)}</td>
              <td className="num text-gold">{fmt(t.reward)}</td>
            </tr>
          ))}
        </Table>
      </Panel>
    </>
  );
}

export default function RacePrizes({ user: me, onToast, L, save }) {
  const [tick, setTick] = useState(0), refresh = () => setTick(t => t + 1);
  const seasonId = seasonOf().id;
  const top = useMemo(() => {
    const users = backend.listUsers();
    return users.filter(u => u.race && u.race.seasonId === seasonId && u.race.xp > 0)
      .sort((a, b) => b.race.xp - a.race.xp)
      .slice(0, CUP_PRIZES.length);
  }, [tick]);

  const give = (u, rank) => {
    const prize = CUP_PRIZES[rank - 1]; if (!prize) return;
    backend.giveTournamentPrize(u.id, prize.coins, seasonId);
    onToast?.(`${fmt(prize.coins)} coins queued for ${u.nickname} (credited at their next sign-in here) · marked as given for this season.`);
    refresh();
  };
  const reset = () => { backend.resetRaceSnapshots(); refresh(); onToast?.("Race snapshots cleared — the Top 10 starts fresh for the new weekly cycle."); };

  return (
    <div className="space-y-5">
      <Panel title="Top 10 · this week's Turnover Race" icon={Trophy}
        desc="Ranked by XP (demo coin turnover across Coin Shop orders, packs, Draft entries and Arcade stakes), from each account's last-synced snapshot."
        right={<Btn size="sm" tone="danger" icon={RotateCcw} onClick={reset}>Reset season (new weekly cycle)</Btn>}>
        <Table head={["Rank", "Player", "XP", "Shop", "Packs", "Draft", "Arcade", "Prize", "Action"]} min={880} empty={top.length ? null : "No synced Race activity for this season yet. It fills in as registered accounts play with the site open."}>
          {top.map((u, i) => {
            const rank = i + 1, prize = CUP_PRIZES[i], given = u.racePrizes?.[seasonId];
            const by = u.race.by || {};
            return (
              <tr key={u.id}>
                <td><Pill tone={rank <= 3 ? "gold" : "neutral"}>#{rank}</Pill></td>
                <td><b className="text-fg-1">{u.nickname}</b>{u.id === me?.id && <Pill tone="brand"> You</Pill>}</td>
                <td className="num font-semibold text-fg-1">{u.race.xp}</td>
                <td className="num text-fg-3">{by.shop || 0}</td>
                <td className="num text-fg-3">{by.packs || 0}</td>
                <td className="num text-fg-3">{by.draft || 0}</td>
                <td className="num text-fg-3">{by.arcade || 0}</td>
                <td className="num text-gold">{fmt(prize.coins)}</td>
                <td>
                  {given ? <Pill tone="emerald"><Check className="h-3 w-3" />Prize given</Pill>
                    : <Btn size="sm" tone="gold" icon={Gift} onClick={() => give(u, rank)}>Give reward</Btn>}
                </td>
              </tr>
            );
          })}
        </Table>
      </Panel>
      <RanksPanel L={L} save={save} />
    </div>
  );
}
