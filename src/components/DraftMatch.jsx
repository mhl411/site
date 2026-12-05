import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Goal, Zap, Shield, ArrowRightLeft, Timer, Flag, Crosshair } from "lucide-react";
import PlayerCard from "./PlayerCard.jsx";
import { Button } from "../ui/index.js";
import { ease, spring } from "../motion.js";
import { sfx } from "../sfx.js";
import { ROUNDS, ATTACK_OPTS, DEFENSE_OPTS, momentChance, matchPlan, goalRate, pickScorer, penaltyGoal, edgeOf } from "../draft.js";

// Interactive knockout match.
// - The clock runs 0' → 90' in about 14 s. Every minute rolls the background goal chances.
// - Key moments pause the clock (slow-motion veil) and give 6 s to choose; no answer plays
//   the safest option at −10 points.
// - 45': half-time, one sub from the bench (+15% attack in the second half) or no change.
// - 90' and level: one deciding penalty, you pick the corner.
const MATCH_MS = 14000, TICK = 100, DECIDE_S = 6;

export default function DraftMatch({ d, round, onFinish }) {
  const edge = edgeOf(d.ovr, d.chem, round), opp = d.opps[round];
  const xi = Object.values(d.squad), bench = Object.values(d.bench || {});
  const [minute, setMinute] = useState(0), [score, setScore] = useState({ us: 0, them: 0 });
  const [phase, setPhase] = useState("play"); // play | moment | outcome | half | pens | end
  const [moment, setMoment] = useState(null), [outcome, setOutcome] = useState(null);
  const [log, setLog] = useState([]), [ball, setBall] = useState({ x: 50, y: 50, side: "us", name: "" });
  const [sub, setSub] = useState(null), [pen, setPen] = useState(null);
  const st = useRef({ m: 0, plan: matchPlan(round), done: new Set(), boost: 0, us: 0, them: 0, sub: false });

  const push = (m, kind, text) => setLog(l => [{ id: `${m}-${l.length}`, m, kind, text }, ...l].slice(0, 6));
  const goal = (side, m, who) => {
    st.current[side]++; setScore({ us: st.current.us, them: st.current.them });
    if (side === "us") sfx.net();
    setBall({ x: side === "us" ? 96 : 4, y: 50, side, name: who ? who.name : "" });
    push(m, side === "us" ? "goal-us" : "goal-them", side === "us" ? `GOAL! ${who.first} ${who.name} scores` : `Goal for ${opp}`);
  };

  // clock
  useEffect(() => {
    if (phase !== "play") return undefined;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now(), dt = Math.min(400, now - last); last = now;
      const s = st.current, next = Math.min(90, s.m + (90 * dt) / MATCH_MS);
      for (let m = Math.floor(s.m) + 1; m <= Math.floor(next); m++) {
        const key = s.plan.find(k => k.m === m && !s.done.has(m));
        if (key) { s.done.add(m); s.m = m; setMinute(m); setMoment({ ...key, left: DECIDE_S }); setPhase("moment"); return; }
        if (Math.random() < goalRate(edge, "us", s.sub && m > 45, s.boost)) goal("us", m, pickScorer(xi.concat(s.sub ? [sub] : []).filter(p => p.pos !== "GK")));
        if (Math.random() < goalRate(edge, "them")) goal("them", m);
        if (m === 45 && !s.done.has(45)) { s.done.add(45); s.m = 45; setMinute(45); setPhase(bench.length ? "half" : "play"); push(45, "info", "Half-time"); return; }
        if (m === 90) { s.m = 90; setMinute(90); if (s.us === s.them) { setPhase("pens"); push(90, "info", "Level after 90'. Deciding penalty!"); } else setPhase("end"); return; }
      }
      s.m = next; setMinute(next);
    }, TICK);
    return () => clearInterval(t);
  }, [phase]);

  // radar: possession drifts towards the stronger side; your player's name shows on the ball
  useEffect(() => {
    if (phase !== "play") return undefined;
    const t = setInterval(() => {
      const usBall = Math.random() < 0.5 + Math.max(-0.2, Math.min(0.2, edge / 25)) + (st.current.sub && st.current.m > 45 ? 0.05 : 0);
      const p = usBall ? pickScorer(xi.filter(x => x.pos !== "GK")) : null;
      setBall({ x: usBall ? 45 + Math.random() * 45 : 10 + Math.random() * 45, y: 12 + Math.random() * 76, side: usBall ? "us" : "them", name: p ? p.name : "" });
    }, 650);
    return () => clearInterval(t);
  }, [phase]);

  // decision countdown
  useEffect(() => {
    if (phase !== "moment") return undefined;
    setBall(b => ({ ...b, x: moment.kind === "attack" ? 84 : 16, y: 50, side: moment.kind === "attack" ? "us" : "them" }));
    const t = setInterval(() => setMoment(k => {
      if (!k) return k;
      if (k.left <= 0.1) { clearInterval(t); setTimeout(() => decide(k.kind === "attack" ? ATTACK_OPTS[2] : DEFENSE_OPTS[1], true), 0); return k; }
      return { ...k, left: k.left - 0.1 };
    }), 100);
    return () => clearInterval(t);
  }, [phase]);

  const decide = (opt, late = false) => {
    if (!moment || phase !== "moment" || st.current.decided === moment.m) return;
    st.current.decided = moment.m;
    const m = moment.m, ok = Math.random() < momentChance(opt, edge, late);
    let text;
    if (moment.kind === "attack") {
      if (ok) { const who = pickScorer(xi.filter(p => p.pos !== "GK")); goal("us", m, who); text = `${opt.label}: GOAL by ${who.name}!`; if (opt.boost) st.current.boost += opt.boost; }
      else if (opt.counter && Math.random() < opt.counter) { goal("them", m); text = `${opt.label}: saved, and ${opp} score on the counter`; }
      else { push(m, "chance", `${opt.label}: saved`); text = `${opt.label}: saved by the keeper`; }
    } else if (ok) { push(m, "save", `${opt.label}: danger cleared`); text = `${opt.label}: danger cleared!`; }
    else { goal("them", m); text = `${opt.label}: ${opp} score`; }
    setOutcome({ ok: moment.kind === "attack" ? ok : ok, text, late }); setPhase("outcome");
    setTimeout(() => { setOutcome(null); setMoment(null); setPhase("play"); }, 1500);
  };

  const makeSub = p => { st.current.sub = true; setSub(p); push(45, "sub", `${p.first} ${p.name} comes on: +15% attack`); setPhase("play"); };
  const shoot = zone => {
    const keeper = ["left", "centre", "right"][Math.floor(Math.random() * 3)], ok = penaltyGoal(zone, keeper);
    setPen({ zone, keeper, ok });
    if (ok) { st.current.us++; setScore({ us: st.current.us, them: st.current.them }); }
    push(90, ok ? "goal-us" : "goal-them", ok ? "Deciding penalty: GOAL! You go through" : "Deciding penalty: saved");
    setTimeout(() => setPhase("end"), 1600);
  };
  useEffect(() => {
    if (phase !== "end") return undefined;
    const s = st.current, win = pen ? pen.ok : s.us > s.them;
    const t = setTimeout(() => onFinish({ win, us: s.us - (pen?.ok ? 1 : 0), them: s.them, pens: !!pen }), 1800);
    return () => clearTimeout(t);
  }, [phase]);

  const slow = phase === "moment" || phase === "outcome";
  return (
    <div className="space-y-4">
      <Scoreboard opp={opp} score={score} minute={minute} round={round} phase={phase} />
      <div className="relative">
        <motion.div animate={{ scale: slow ? 1.04 : 1 }} transition={{ duration: 0.6, ease: ease.out }}>
          <Radar ball={ball} phase={phase} />
        </motion.div>
        <AnimatePresence>
          {phase === "moment" && moment && <Moment key={moment.m} moment={moment} edge={edge} onPick={o => decide(o)} />}
          {phase === "outcome" && outcome && (
            <motion.div key="out" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={spring.pop}
              className="absolute inset-0 grid place-items-center bg-bg-0/60 p-4">
              <div className={`rounded-card px-5 py-3 text-center font-display text-[1.5rem] font-black uppercase ${outcome.text.includes("GOAL by") || outcome.text.includes("cleared") ? "bg-emerald/20 text-emerald ring-1 ring-emerald/50" : "bg-danger/15 text-danger ring-1 ring-danger/40"}`}>
                {outcome.text}{outcome.late && <div className="mt-1 font-sans text-[12px] font-semibold normal-case text-fg-3">Time ran out: the safest option was played at −10%</div>}
              </div>
            </motion.div>
          )}
          {phase === "half" && <HalfTime key="half" bench={bench} onSub={makeSub} onSkip={() => setPhase("play")} />}
          {phase === "pens" && <Penalty key="pens" pen={pen} onShoot={shoot} />}
        </AnimatePresence>
      </div>
      <ul className="grid gap-1.5 sm:grid-cols-2" aria-live="polite">
        <AnimatePresence initial={false}>
          {log.map(e => (
            <motion.li key={e.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}
              className={`flex items-center gap-2 rounded-[10px] px-3 py-1.5 text-small ${e.kind === "goal-us" ? "bg-emerald/15 font-semibold text-emerald" : e.kind === "goal-them" ? "bg-danger/10 text-danger" : e.kind === "sub" ? "bg-gold/10 text-gold" : "bg-white/[.04] text-fg-2"}`}>
              <span className="num w-8 shrink-0 font-bold text-fg-1">{Math.round(e.m)}'</span>{e.text}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

// Stadium board: LED-style panel with the score, clock and stage.
function Scoreboard({ opp, score, minute, round, phase }) {
  return (
    <div className="relative overflow-hidden rounded-card border border-white/10 bg-[#05070b] p-3 shadow-[inset_0_0_40px_rgb(0_0_0/.8)] sm:p-4">
      <div aria-hidden="true" className="absolute inset-0 opacity-[.18] [background:radial-gradient(circle,rgb(255_255_255/.5)_0.6px,transparent_0.8px)_0_0/4px_4px]" />
      <div className="relative flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-[.2em] text-fg-3">
        <span>{ROUNDS[round].label}</span>
        <span className="flex items-center gap-1.5 text-[#fcd34d]"><Timer className="h-3 w-3" />{phase === "half" ? "HT" : phase === "end" ? "FT" : phase === "pens" ? "PEN" : `${Math.floor(minute)}'`}</span>
      </div>
      <div className="relative mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-3 font-display font-black uppercase">
        <span className="truncate text-right text-[1.25rem] text-fg-1 sm:text-[1.75rem]">Your XI</span>
        <span className="num rounded-[8px] bg-black px-3 py-0.5 text-[2.5rem] leading-none text-[#fcd34d] [text-shadow:0_0_14px_rgb(252_211_77/.7)] sm:text-[3rem]">
          <motion.span key={`u${score.us}`} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={spring.pop} className="inline-block">{score.us}</motion.span>
          <span className="mx-1.5 text-fg-3">:</span>
          <motion.span key={`t${score.them}`} initial={{ scale: 1.6 }} animate={{ scale: 1 }} transition={spring.pop} className="inline-block">{score.them}</motion.span>
        </span>
        <span className="truncate text-[1.25rem] text-fg-2 sm:text-[1.75rem]">{opp}</span>
      </div>
      <div className="relative mt-2 h-1 overflow-hidden rounded-full bg-white/[.08]"><div className="h-full origin-left bg-[#fcd34d]" style={{ transform: `scaleX(${minute / 90})` }} /></div>
    </div>
  );
}

// Top-down pitch. The ball glides between zones; your player's name rides on it.
function Radar({ ball, phase }) {
  const us = ball.side === "us";
  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-card border border-brand/25 sm:aspect-[2/1]">
      <div aria-hidden="true" className="absolute inset-0" style={{ background: "repeating-linear-gradient(90deg,#06231a 0 10%,#072a1f 10% 20%)" }} />
      <svg viewBox="0 0 200 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <g fill="none" stroke="rgb(25 245 166 / .45)" strokeWidth=".6">
          <rect x="3" y="3" width="194" height="94" rx="2" /><line x1="100" y1="3" x2="100" y2="97" /><circle cx="100" cy="50" r="12" />
          <rect x="3" y="26" width="24" height="48" /><rect x="173" y="26" width="24" height="48" />
          <rect x="3" y="39" width="8" height="22" /><rect x="189" y="39" width="8" height="22" />
        </g>
        <rect x="173" y="26" width="24" height="48" fill={us && ball.x > 75 ? "rgb(25 245 166 / .12)" : "transparent"} />
        <rect x="3" y="26" width="24" height="48" fill={!us && ball.x < 25 ? "rgb(239 68 68 / .12)" : "transparent"} />
      </svg>
      <div className="absolute left-3 top-2 text-[10px] font-bold uppercase tracking-[.18em] text-fg-3">Defend</div>
      <div className="absolute right-3 top-2 text-[10px] font-bold uppercase tracking-[.18em] text-brand">Attack →</div>
      <motion.div className="absolute" animate={{ left: `${ball.x}%`, top: `${ball.y}%` }} transition={{ duration: phase === "play" ? 0.6 : 1.1, ease: ease.out }}>
        <div className="relative -translate-x-1/2 -translate-y-1/2">
          <span className={`absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full ${us ? "bg-brand/25" : "bg-danger/25"} decor-loop animate-ping`} />
          <span className="relative block h-3.5 w-3.5 rounded-full bg-white shadow-[0_0_10px_rgb(255_255_255/.9)] ring-2 ring-black/40" />
          {ball.name && <span className={`absolute left-1/2 top-4 -translate-x-1/2 whitespace-nowrap rounded-[6px] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${us ? "bg-brand text-bg-0" : "bg-danger text-white"}`}>{ball.name}</span>}
        </div>
      </motion.div>
    </div>
  );
}

function Moment({ moment, edge, onPick }) {
  const att = moment.kind === "attack", opts = att ? ATTACK_OPTS : DEFENSE_OPTS;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}
      className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle,rgb(0_0_0/.45),rgb(0_0_0/.85))] p-3" role="dialog" aria-label="Key moment">
      <motion.div initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} transition={{ ...spring.pop, delay: 0.15 }} className="w-full max-w-xl text-center">
        <div className={`mx-auto mb-2 flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[.2em] ${att ? "bg-brand text-bg-0" : "bg-danger text-white"}`}>
          {att ? <Zap className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}{moment.m}' · Key moment
        </div>
        <div className="font-display text-[1.5rem] font-black uppercase italic leading-tight text-fg-1 sm:text-[2rem]">
          {att ? "2-on-1 in front of goal! Your call?" : "Dangerous attack by the opponent!"}
        </div>
        <div className="mx-auto mt-3 h-1.5 max-w-xs overflow-hidden rounded-full bg-white/10">
          <div className="h-full origin-left bg-gold" style={{ transform: `scaleX(${moment.left / DECIDE_S})`, transition: "transform .1s linear" }} />
        </div>
        <div className="mt-1 text-[12px] text-fg-3"><span className="num">{Math.ceil(moment.left)}</span> s to decide</div>
        <div className={`mt-3 grid gap-2 ${opts.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
          {opts.map(o => (
            <button key={o.id} type="button" onClick={() => onPick(o)}
              className={`pressable rounded-card border p-2.5 text-left transition-colors ${att ? "border-brand/40 bg-bg-1/90 hover:border-brand hover:bg-brand/10" : "border-danger/40 bg-bg-1/90 hover:border-danger hover:bg-danger/10"}`}>
              <span className="flex items-center justify-between gap-2"><b className="text-small text-fg-1">{o.label}</b><span className="num shrink-0 text-[12px] font-bold text-gold">{Math.round(momentChance(o, edge) * 100)}%</span></span>
              <span className="mt-0.5 block text-[11px] leading-snug text-fg-3">{o.hint}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

function HalfTime({ bench, onSub, onSkip }) {
  // No choice in 10 s: the second half starts without a change.
  useEffect(() => { const t = setTimeout(onSkip, 10000); return () => clearTimeout(t); }, []);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 grid place-items-center overflow-y-auto bg-bg-0/85 p-3" role="dialog" aria-label="Half-time">
      <div className="text-center">
        <div className="font-display text-[1.75rem] font-black uppercase italic text-fg-1">Half-time · make a sub?</div>
        <div className="text-small text-fg-3">The player you bring on gives +15% attack in the second half. No change after 10 s.</div>
        <div className="mt-3 flex justify-center gap-3">
          {bench.map(p => (
            <button key={p.uid} type="button" onClick={() => onSub(p)} className="pressable group flex flex-col items-center gap-1.5 rounded-[12px] p-1 outline-none focus-visible:ring-2 focus-visible:ring-gold" aria-label={`Bring on ${p.first} ${p.name}`}>
              <div className="transition-transform group-hover:-translate-y-1"><PlayerCard p={p} w={86} glow={false} /></div>
              <span className="flex items-center gap-1 rounded-full bg-gold/15 px-2 py-0.5 text-[11px] font-bold uppercase text-gold"><ArrowRightLeft className="h-3 w-3" />Sub on</span>
            </button>
          ))}
        </div>
        <Button variant="outline" size="sm" className="mt-3" onClick={onSkip}>No change</Button>
      </div>
    </motion.div>
  );
}

function Penalty({ pen, onShoot }) {
  const Z = ["left", "centre", "right"], X = { left: 22, centre: 50, right: 78 };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="absolute inset-0 grid place-items-center bg-bg-0/85 p-3" role="dialog" aria-label="Deciding penalty">
      <div className="w-full max-w-md text-center">
        <div className="font-display text-[1.75rem] font-black uppercase italic text-fg-1">Deciding penalty!</div>
        <div className="text-small text-fg-3">Pick a corner. The keeper guesses at random: wrong side 80% goal, right side 25%.</div>
        <div className="relative mx-auto mt-3 aspect-[3/1] w-full rounded-t-[6px] border-x-4 border-t-4 border-white/90 bg-[repeating-linear-gradient(45deg,rgb(255_255_255/.06)_0_4px,transparent_4px_10px)]">
          {!pen && <div className="absolute inset-0 grid grid-cols-3">
            {Z.map(z => (
              <button key={z} type="button" onClick={() => onShoot(z)} className="group grid place-items-center border-white/10 transition-colors hover:bg-brand/15 [&:not(:last-child)]:border-r" aria-label={`Shoot ${z}`}>
                <Crosshair className="h-6 w-6 text-fg-3 transition-colors group-hover:text-brand" />
              </button>
            ))}
          </div>}
          {pen && (
            <>
              <motion.div className="absolute bottom-1 h-[60%] w-[18%] rounded-t-full bg-[#f97316]/80" initial={{ left: "41%" }} animate={{ left: `${X[pen.keeper] - 9}%` }} transition={{ duration: 0.45, ease: ease.out }} />
              <motion.div className="absolute h-4 w-4 rounded-full bg-white shadow-[0_0_10px_white]" initial={{ left: "48%", top: "140%" }} animate={{ left: `${X[pen.zone] - 2}%`, top: "35%" }} transition={{ duration: 0.4, ease: ease.out }} />
              <motion.div initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ ...spring.pop, delay: 0.5 }}
                className={`absolute inset-x-0 -bottom-12 font-display text-[1.75rem] font-black uppercase ${pen.ok ? "text-emerald" : "text-danger"}`}>{pen.ok ? "Goal!" : "Saved!"}</motion.div>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
}
