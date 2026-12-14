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
const TIER_TINT = { bronze: "text-[#a9713f]", silver: "text-fg-2", gold: "text-gold", platinum: "text-info", emerald: "text-emerald", diamond: "text-brand" };

function TierRow({ t }) {
  return (
    <div className={`grid grid-cols-[20px_minmax(0,1fr)_auto_16px] items-center gap-3 border-b border-line px-2 py-2.5 last:border-b-0 ${t.claimable ? "bg-gold/[.06]" : ""} ${!t.reached && !t.claimable ? "opacity-70" : ""}`}>
      <Medal className={`h-4 w-4 ${TIER_TINT[t.key] || "text-fg-3"}`} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-fg-1">{t.label}</div>
        <div className="num text-[11px] text-fg-3">Turnover {fmt(t.threshold)}</div>
      </div>
      <div className="num flex items-center justify-end gap-1 font-display text-[14px] font-bold text-gold"><CoinIcon className="h-3.5 w-3.5" />{fmt(t.reward)}</div>
      {t.claimed ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald" /> : !t.reached ? <Lock className="h-3.5 w-3.5 shrink-0 text-fg-3" /> : <span />}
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
          <div className="text-[11px] uppercase tracking-wide text-fg-3">Current rank</div>
          <div className="font-display text-[17px] font-bold text-fg-1">{state.currentRank}</div>
        </div>
        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wide text-fg-3">Total turnover</div>
          <div className="flex items-center justify-end gap-1 num font-display text-[15px] font-bold text-fg-2"><CoinIcon className="h-3.5 w-3.5" />{fmt(state.turnover)}</div>
        </div>
      </div>

      {next && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] text-fg-3">
            <span>Next: {next.label}</span>
            <span>{fmt(state.remainingToNext)} to go</span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-bg-3">
            <motion.div className="h-full rounded-full bg-gold" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.4 }} />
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

      <div className="mt-3 rounded-card border border-line bg-bg-1">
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
