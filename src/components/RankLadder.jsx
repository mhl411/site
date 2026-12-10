import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Medal, Lock, CheckCircle2, Gift, Crown, Zap } from "lucide-react";
import { Card, CardHeader, Button } from "../ui/index.js";
import { CoinIcon } from "./Icons.jsx";
import { fmt } from "../data.js";
import { getRankProgress, RANK_TIERS } from "../ranks.js";

// Status ladder: cumulative turnover across Coin Shop orders, packs, Draft entries and Arcade
// stakes (same real-activity categories as the Turnover Race, src/cup.js) earns a one-time 1%-
// of-threshold reward at each new rank — Bronze through Diamond. The server (supabase/ranks.sql)
// is the only place that decides which ranks are reached and pays the reward; this component
// only displays whatever it returns and asks it to pay out when the player presses the button.
const TIER_ICONS = { bronze: "🥉", silver: "🥈", gold: "🥇", platinum: "💎", emerald: "💚", diamond: "💠" };

function TierRow({ t }) {
  return (
    <div className={`flex items-center gap-3 rounded-field border px-3 py-2.5 ${
      t.claimed ? "border-emerald-500/30 bg-emerald-500/[.06]" : t.claimable ? "border-gold/50 bg-gold/[.08]" : "border-line bg-bg-0/50"
    }`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-bg-0/70 text-[17px]">{TIER_ICONS[t.key] || <Medal className="h-4 w-4" />}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] font-bold text-fg-1">{t.label}</div>
        <div className="text-[11px] text-fg-3">Turnover {fmt(t.threshold)}</div>
      </div>
      <div className="flex items-center gap-1 font-display text-[14px] font-black text-gold"><CoinIcon className="h-3.5 w-3.5" />{fmt(t.reward)}</div>
      {t.claimed ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" /> : !t.reached ? <Lock className="h-3.5 w-3.5 shrink-0 text-fg-3" /> : null}
    </div>
  );
}

export default function RankLadder({ vipSub, onOpenVip, onClaim }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => getRankProgress(vipSub?.active).then(setState);
  useEffect(() => {
    let on = true;
    const tick = () => getRankProgress(vipSub?.active).then(d => { if (on) setState(d); });
    tick(); const t = setInterval(tick, 20000);
    return () => { on = false; clearInterval(t); };
  }, [vipSub?.active]);

  if (!state) return null;
  const tiers = state.tiers || RANK_TIERS.map(t => ({ ...t, reached: false, claimed: false, claimable: false }));
  const next = state.nextRank;
  const pct = next ? Math.min(100, Math.max(0, 100 * (1 - state.remainingToNext / next.threshold))) : 100;
  const hasClaimable = tiers.some(t => t.claimable);

  return (
    <Card tone={1} pad="md">
      <CardHeader icon={<Medal />} title="Status" />
      <p className="mt-1 text-small text-fg-3">Cumulative turnover across Coin Shop orders, packs, Draft and Arcade — each new rank pays a one-time reward of 1% of its own threshold.</p>

      <div className="mt-3 flex items-center justify-between rounded-field border border-line bg-bg-0/60 px-3 py-2.5">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-fg-3">Current rank</div>
          <div className="font-display text-[17px] font-black text-fg-1">{state.currentRank}</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wider text-fg-3">Total turnover</div>
          <div className="flex items-center justify-end gap-1 font-display text-[15px] font-black text-fg-2"><CoinIcon className="h-3.5 w-3.5" />{fmt(state.turnover)}</div>
        </div>
      </div>

      {next && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-fg-3">
            <span>Next: {next.label}</span>
            <span>{fmt(state.remainingToNext)} to go</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-bg-0/70">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-gold/70 to-gold" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.4 }} />
          </div>
        </div>
      )}

      <div className="mt-2 flex items-center gap-1.5 rounded-field border border-line bg-bg-0/50 px-3 py-2 text-[11.5px] text-fg-3">
        {state.isVip ? (
          <><Crown className="h-3.5 w-3.5 text-gold" /><span className="text-gold">2× VIP active</span> — your turnover counts double toward every rank.</>
        ) : next ? (
          <><Zap className="h-3.5 w-3.5 text-fg-3" />With FC-ZONE VIP's 2× multiplier, {next.label} would need only {fmt(Math.ceil(state.remainingToNext / 2))} more real turnover. <button type="button" onClick={onOpenVip} className="ml-1 font-semibold text-gold underline">Subscribe</button></>
        ) : null}
      </div>

      <div className="mt-3 space-y-1.5">
        {tiers.map(t => <TierRow key={t.key} t={t} />)}
      </div>

      {hasClaimable && (
        <Button variant="gold" size="lg" block className="mt-3" icon={<Gift className="h-4 w-4" />} disabled={busy}
          onClick={() => { setBusy(true); onClaim().then(refresh).finally(() => setBusy(false)); }}>
          Claim rank reward{tiers.filter(t => t.claimable).length > 1 ? "s" : ""}
        </Button>
      )}
      {state.local && <p className="mt-2 text-[11px] text-fg-3">Demo preview (no shared backend reachable right now) — the thresholds, rewards and 1% formula are real; your turnover total only reflects this browser until Supabase is reachable.</p>}
    </Card>
  );
}
