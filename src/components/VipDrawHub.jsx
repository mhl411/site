import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Crown, Clock3, Trophy, Medal, Sparkles, Lock, History } from "lucide-react";
import { Card, CardHeader, Button } from "../ui/index.js";
import { CoinIcon } from "./Icons.jsx";
import { fmt } from "../data.js";

// A real daily draw dashboard — one shared pool, split across a real payout ladder (see
// supabase/vip.sql's vip_draw_tiers()/execute_daily_vip_draw()), not a single "one winner" line.
// Every number here (pool, tiers, participant count, past winners) comes straight from
// get_vip_draw_state()'s real jsonb shape (or, offline, src/vip.js's own honestly-labelled local
// fallback) — nothing in this file invents a participant, a winner or an odds number.

function useCountdown(totalSeconds) {
  const [left, setLeft] = useState(totalSeconds ?? 0);
  useEffect(() => {
    setLeft(totalSeconds ?? 0);
    if (totalSeconds == null) return;
    const id = setInterval(() => setLeft(v => Math.max(0, v - 1)), 1000);
    return () => clearInterval(id);
  }, [totalSeconds]);
  const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const TIER_STYLE = [
  { icon: Trophy, ring: "ring-gold/50", bg: "bg-gold/[.10]", text: "text-gold" },
  { icon: Medal, ring: "ring-[#C7CDD6]/40", bg: "bg-[#C7CDD6]/[.08]", text: "text-[#E2E6EC]" },
  { icon: Medal, ring: "ring-[#CD8A52]/40", bg: "bg-[#CD8A52]/[.10]", text: "text-[#E3A871]" },
];

function PayoutLadder({ tiers }) {
  if (!tiers?.length) return null;
  const top3 = tiers.slice(0, 3), rest = tiers.slice(3);
  return (
    <div className="space-y-2.5">
      {top3.map((t, i) => {
        const s = TIER_STYLE[i] || TIER_STYLE[2];
        return (
          <div key={t.rank} className={`flex items-center gap-3 rounded-field border border-line ${s.bg} px-3.5 py-3 ring-1 ${s.ring}`}>
            <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-bg-0/60 ${s.text}`}><s.icon className="h-5 w-5" /></span>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] uppercase tracking-wider text-fg-3">{i === 0 ? "1st place" : `${t.rank === 2 ? "2nd" : "3rd"} place`}</div>
              <div className="truncate text-[13px] font-bold text-fg-1">{t.label}</div>
            </div>
            <div className={`flex items-center gap-1 font-display text-[17px] font-black ${s.text}`}><CoinIcon className="h-4 w-4" />{fmt(t.amount)}</div>
          </div>
        );
      })}
      {!!rest.length && (
        <div className="grid grid-cols-3 gap-2">
          {rest.map(t => (
            <div key={t.rank} className="rounded-field border border-line bg-bg-0/60 px-2.5 py-2 text-center">
              <div className="text-[9.5px] uppercase tracking-wider text-fg-3">{t.label}</div>
              <div className="mt-0.5 flex items-center justify-center gap-1 font-display text-[13px] font-black text-fg-1"><CoinIcon className="h-3 w-3" />{fmt(t.amount)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ParticipantPool({ count, locked }) {
  const show = Math.min(count, 10);
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-fg-3">
        <Crown className="h-3.5 w-3.5" />Today's VIP pool · {count} {count === 1 ? "subscriber" : "subscribers"}
      </div>
      {count > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {Array.from({ length: show }).map((_, i) => (
            <span key={i} className={`grid h-8 w-8 place-items-center rounded-full ring-1 ${locked ? "bg-bg-0/70 text-fg-3 ring-line" : "bg-gold/15 text-gold ring-gold/30"}`}>
              {locked ? <Lock className="h-3.5 w-3.5" /> : <Crown className="h-3.5 w-3.5" />}
            </span>
          ))}
          {count > show && <span className="text-small text-fg-3">+{count - show} more</span>}
        </div>
      ) : (
        <p className="text-small text-fg-3">No active subscribers in today's pool yet — be the first to enter.</p>
      )}
    </div>
  );
}

function PastDraws({ history }) {
  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-fg-3"><History className="h-3.5 w-3.5" />Recent draws</div>
      {!history?.length ? (
        <p className="text-small text-fg-3">No draws have been run yet — check back after today's draw closes.</p>
      ) : (
        <ul className="space-y-1.5">
          {history.map(h => (
            <li key={h.date} className="rounded-field border border-line bg-bg-0/50 px-3 py-2">
              <div className="flex items-center justify-between text-[11.5px] text-fg-3">
                <span>{h.date}</span>
                <span>Pool <CoinIcon className="mb-0.5 inline h-3 w-3" /> <span className="num text-fg-2">{fmt(h.pool)}</span></span>
              </div>
              {Array.isArray(h.winners) && h.winners.length ? (
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-small">
                  {h.winners.slice(0, 3).map(w => (
                    <span key={w.rank} className="text-fg-2">{w.rank === 1 ? "🥇" : w.rank === 2 ? "🥈" : "🥉"} {w.displayName} <span className="num text-gold">+{fmt(w.amount)}</span></span>
                  ))}
                  {h.winners.length > 3 && <span className="text-fg-3">+{h.winners.length - 3} more winners</span>}
                </div>
              ) : h.winner ? (
                <div className="mt-1 text-small text-fg-2">🥇 {h.winner} <span className="num text-gold">+{fmt(h.pool)}</span></div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function VipDrawHub({ draw, active, onOpenVip }) {
  const countdown = useCountdown(draw?.secondsLeftToday);
  const pool = draw?.poolCoins ?? 0;

  return (
    <div className="space-y-4">
      {/* Hero: the jackpot + live countdown */}
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}
        className="relative overflow-hidden rounded-field border border-gold/40 bg-gradient-to-br from-[#1a1308] via-[#121018] to-[#0b0e14] px-5 py-6 text-center">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: "radial-gradient(60% 90% at 50% -10%, rgb(var(--gold)/.18), transparent 70%)" }} />
        <div className="relative">
          <div className="flex items-center justify-center gap-1.5 text-[11px] uppercase tracking-[.14em] text-gold/90"><Sparkles className="h-3.5 w-3.5" />Today's VIP draw</div>
          <div className="mt-2 flex items-center justify-center gap-2 font-display text-[2.4rem] font-black leading-none text-gold sm:text-[3rem]">
            <CoinIcon className="h-8 w-8 sm:h-9 sm:w-9" />{fmt(pool)}
          </div>
          <div className="mt-1 text-[12.5px] text-fg-3">total prize pool, split across {draw?.tiers?.length || 6} real paid places</div>
          <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-bg-0/70 px-4 py-1.5">
            <Clock3 className="h-3.5 w-3.5 text-fg-3" />
            <span className="num text-[15px] font-bold tabular-nums text-fg-1">{countdown}</span>
            <span className="text-[11px] text-fg-3">until today's draw</span>
          </div>
        </div>
      </motion.div>

      {/* Payout ladder */}
      <Card tone={1} pad="md">
        <CardHeader icon={<Trophy />} title="Prize ladder" />
        <p className="mt-1 text-small text-fg-3">Real server-paid places — not a single winner. {active ? "You're entered in today's draw." : "Subscribe to be entered."}</p>
        <div className="mt-3"><PayoutLadder tiers={draw?.tiers} /></div>
      </Card>

      {/* Participant showcase + entry status */}
      <Card tone={1} pad="md">
        <ParticipantPool count={draw?.participants || 0} locked={!active} />
        <div className="mt-3 flex items-center justify-between rounded-field border border-line bg-bg-0/60 px-3 py-2.5">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-fg-3">Your chance today</div>
            <div className={`font-display text-[18px] font-black ${active ? "text-gold" : "text-fg-3"}`}>{active ? `${draw?.yourChancePct ?? 0}%` : "0% — not entered"}</div>
          </div>
          {!active && (
            <Button variant="gold" size="md" icon={<Crown className="h-4 w-4" />} onClick={onOpenVip}>Join the VIP pool</Button>
          )}
        </div>
        {draw?.local && <p className="mt-2 text-[11px] text-fg-3">Demo preview (no shared backend reachable right now) — the pool, ladder and chance formula are real; "subscribers today" only reflects this browser until Supabase is reachable.</p>}
      </Card>

      {/* Past draws / winners feed */}
      <Card tone={1} pad="md">
        <PastDraws history={draw?.history} />
      </Card>
    </div>
  );
}
