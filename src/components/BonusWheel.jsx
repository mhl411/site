import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, animate, useMotionValue, useSpring, useTransform, useVelocity } from "framer-motion";
import Modal from "./Modal.jsx";
import { fmt } from "../data.js";
import { GoldCoinGlyph } from "./CurrencyIcons.jsx";

// Bonus wheel for the Coin Shop. Demo currency only.
// Sectors are laid out clockwise from the top. weight = chance in %.
export const PRIZES = [
  { id: "c50", label: "+50K", sub: "Coins", coins: 50000, weight: 30, tier: "Common", icon: "coin", fill: ["#2A303A", "#2A303A"], text: "#fcd34d" },
  { id: "c250", label: "+250K", sub: "Coins", coins: 250000, weight: 6, tier: "Rare", icon: "coin", fill: ["#C9A24B", "#C9A24B"], text: "#3b2300", shine: true },
  { id: "p5", label: "−5%", sub: "LUCKY5", code: "LUCKY5", weight: 25, tier: "Common", icon: "pct", fill: ["#3F5C7A", "#3F5C7A"], text: "#dbeafe" },
  { id: "card", label: "+150K", sub: "Star voucher", short: "Voucher", coins: 150000, weight: 5, tier: "Rare", icon: "card", fill: ["#171A1F", "#171A1F"], text: "#fcd34d", stripes: true },
  { id: "c100", label: "+100K", sub: "Coins", coins: 100000, weight: 17, tier: "Medium", icon: "coin", fill: ["#3E7A58", "#3E7A58"], text: "#ecfdf5" },
  { id: "jack", label: "+1M", sub: "Jackpot", coins: 1000000, weight: 1, tier: "Jackpot", icon: "crown", fill: ["#A33B45", "#A33B45"], text: "#fde68a", jackpot: true },
  { id: "p10", label: "−10%", sub: "SPIN10", code: "SPIN10", weight: 12, tier: "Medium", icon: "pct", fill: ["#5A5F70", "#5A5F70"], text: "#ede9fe" },
  { id: "p20", label: "−20%", sub: "VIP20", code: "VIP20", weight: 4, tier: "Rare", icon: "pct", fill: ["#6B7A8F", "#6B7A8F"], text: "#ecfeff" },
];
export const PRIZE_TEXT = {
  c50: "+50,000 bonus coins added to this order.", c100: "+100,000 bonus coins added to this order.", c250: "+250,000 bonus coins added to this order.",
  p5: "Promo code LUCKY5: 5% off this order.", p10: "Promo code SPIN10: 10% off this order.", p20: "Promo code VIP20: 20% off this order.",
  card: "Star voucher: +150,000 coins to spend on a Matchday Stars pack.", jack: "Jackpot! +1,000,000 bonus coins on this order.",
};
const N = PRIZES.length, SEG = 360 / N, C = 200, R = 172;
const pt = (a, r = R) => [C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)];
const arc = (a0, a1, r = R) => { const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r); return `M${C} ${C} L${x0} ${y0} A${r} ${r} 0 0 1 ${x1} ${y1} Z`; };
const pick = () => { let x = Math.random() * PRIZES.reduce((a, p) => a + p.weight, 0); for (let i = 0; i < N; i++) { x -= PRIZES[i].weight; if (x < 0) return i; } return 0; };

function Icon({ type, color, uid = "w" }) {
  if (type === "coin") return <svg x="-16" y="-16" width="32" height="32" viewBox="0 0 64 64" overflow="visible"><GoldCoinGlyph id={`wc${uid}`} /></svg>;
  if (type === "pct") return <g><rect x="-13" y="-10" width="26" height="20" rx="4" fill={color} /><text y="6" textAnchor="middle" fontSize="15" fontWeight="900" fill="#000" fillOpacity=".6" fontFamily="Barlow Condensed, sans-serif">%</text></g>;
  if (type === "card") return <g><rect x="-10" y="-14" width="20" height="28" rx="3" fill={color} /><circle cy="-3" r="4.5" fill="#000" fillOpacity=".5" /><rect x="-6" y="5" width="12" height="3" rx="1" fill="#000" fillOpacity=".5" /></g>;
  return <path d="M-16 8 L-18 -10 L-8 -2 L0 -16 L8 -2 L18 -10 L16 8 Z" fill={color} stroke="#7c2d12" strokeWidth="1.2" />;
}

// The wheel itself. Calls onResult(prizeIndex) once it stops.
// cubic-bezier(x1,y1,x2,y2) as a function of progress, same curve the browser uses.
function bezier(x1, y1, x2, y2) {
  const f = (a, b, t) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
  return x => { let lo = 0, hi = 1; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (f(x1, x2, m) < x) lo = m; else hi = m; } return f(y1, y2, (lo + hi) / 2); };
}

export function Wheel({ onResult, disabled, size = 420 }) {
  const rot = useMotionValue(0);
  const [spinning, setSpinning] = useState(false), [win, setWin] = useState(null);
  // Ticker: while the wheel is fast it rests on the pins at a steady angle (no per-frame flicker);
  // once it slows down each pin flicks it and the spring brings it back.
  const vel = useVelocity(rot);
  const kick = useTransform([rot, vel], ([r, v]) => {
    const speed = Math.abs(v);
    if (speed > 240) return -Math.min(22, 10 + speed / 60);
    const d = ((r % SEG) + SEG) % SEG, dist = Math.min(d, SEG - d);
    return dist < 6 ? -(1 - dist / 6) * 24 : 0;
  });
  const ticker = useSpring(kick, { stiffness: 520, damping: 22, mass: .6 });

  const faceRef = useRef(null), bodyRef = useRef(null), angle = useRef(0);
  const spin = async () => {
    if (spinning || disabled) return;
    const i = pick(), turns = 5 + Math.floor(Math.random() * 2), jitter = (Math.random() - .5) * SEG * .5;
    const cur = angle.current, want = -(i * SEG + SEG / 2) + jitter;
    const target = cur + turns * 360 + ((((want - cur) % 360) + 360) % 360);
    setSpinning(true); setWin(null);
    // The spin runs as a Web Animation on the compositor thread, so React renders,
    // blinking LEDs or a busy main thread can't make the wheel stutter.
    // Phases: a short wind-back, the main spin that overshoots the winning sector by a
    // few degrees, then a damped swing back onto it (the wheel "settles" on the pin).
    const WIND = 280, MAIN = 7200, SETTLE = 1100, O = 4.5, el = faceRef.current, total = WIND + MAIN + SETTLE;
    const swing = u => target + O * Math.exp(-4 * u) * Math.cos(2.5 * Math.PI * u);
    const settleFrames = Array.from({ length: 14 }, (_, k) => {
      const u = (k + 1) / 14;
      return { transform: `rotate(${swing(u)}deg)`, offset: (WIND + MAIN + u * SETTLE) / total, easing: "linear" };
    });
    const anim = el.animate([
      { transform: `rotate(${cur}deg)`, easing: "ease-out" },
      { transform: `rotate(${cur - 8}deg)`, offset: WIND / total, easing: "cubic-bezier(.4,.5,.25,1)" },
      { transform: `rotate(${target + O}deg)`, offset: (WIND + MAIN) / total, easing: "linear" },
      ...settleFrames,
    ], { duration: total, fill: "forwards" });
    // The whole wheel shakes: a hard jolt on launch that fades out, a light hum while it
    // is fast, and a thump when it lands. Transform only, on the compositor.
    let shake = null;
    if (bodyRef.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const j = (x, y, r, sc = 1) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${sc})`;
      const frames = [
        [0, j(0, 0, 0)], [.012, j(0, 3, 0, .965)], [.03, j(-6, -3, -1.6, 1.025)], [.05, j(5, 2, 1.3, 1.01)], [.07, j(-4, -1, -1, 1)],
        [.09, j(3, 2, .8)], [.11, j(-2.5, -1, -.6)], [.13, j(2, 1, .45)], [.155, j(-1.2, 0, -.3)],
      ];
      // hum while fast: small, irregular so it doesn't read as a loop
      for (let k = 0; k < 18; k++) { const t = .17 + k * .022, a = 1.1 * (1 - k / 18); frames.push([t, j((k % 2 ? 1 : -1) * a, (k % 3 - 1) * a * .7, (k % 2 ? -1 : 1) * a * .25)]); }
      const land = (WIND + MAIN) / total;
      frames.push([land - .02, j(0, 0, 0)], [land, j(0, 4, 0, .985)], [land + .025, j(0, -2, 0, 1.012)], [land + .05, j(0, 1, 0)], [land + .075, j(0, 0, 0)], [1, j(0, 0, 0)]);
      shake = bodyRef.current.animate(frames.map(([offset, transform]) => ({ offset, transform })), { duration: total, easing: "linear" });
    }
    // The ticker follows the same curve on the main thread (only the ticker would notice a hiccup).
    const ease = bezier(.4, .5, .25, 1), t0 = performance.now();
    let raf;
    const tick = () => {
      const t = performance.now() - t0;
      rot.set(t < WIND ? cur - 8 * Math.sin((t / WIND) * Math.PI / 2)
        : t < WIND + MAIN ? cur - 8 + (target + O - cur + 8) * ease((t - WIND) / MAIN)
          : swing(Math.min(1, (t - WIND - MAIN) / SETTLE)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    await anim.finished;
    cancelAnimationFrame(raf);
    shake?.cancel();
    el.style.transform = `rotate(${target}deg)`; anim.cancel();
    angle.current = target; rot.set(target);
    setSpinning(false); setWin(i); onResult?.(i);
  };

  const gid = "bw";
  const face = useMemo(() => (
        <svg viewBox="0 0 400 400" className="h-full w-full">
          <defs>
            <pattern id={`${gid}st`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="3" height="8" fill="#fcd34d" opacity=".22" /></pattern>
            
          </defs>
          {PRIZES.map((p, i) => (
            <g key={p.id}>
              <path d={arc(i * SEG, (i + 1) * SEG)} fill={p.fill[0]} />
              {p.stripes && <path d={arc(i * SEG, (i + 1) * SEG)} fill={`url(#${gid}st)`} />}
                            {p.jackpot && <path d={arc(i * SEG, (i + 1) * SEG)} fill="none" stroke="#fcd34d" strokeWidth="3" />}
              <g transform={`rotate(${i * SEG + SEG / 2} ${C} ${C})`}>
                <g transform={`translate(${C} 62)`}><Icon type={p.icon} uid={p.id} color={p.jackpot ? "#fcd34d" : p.text} /></g>
                <text x={C} y="108" textAnchor="middle" fontFamily="Barlow Condensed, Impact, sans-serif" fontWeight="900" fontSize="30" fill={p.text}
                  style={{ paintOrder: "stroke" }} stroke="#000" strokeOpacity=".35" strokeWidth="3">{p.label}</text>
                <text x={C} y="126" textAnchor="middle" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="10.5" letterSpacing="1.5" fill={p.text} opacity=".85">{(p.short || p.sub).toUpperCase()}</text>
              </g>
            </g>
          ))}
          {/* dividers and pins */}
          {PRIZES.map((_, i) => { const [x, y] = pt(i * SEG), [px, py] = pt(i * SEG, R - 6); return (
            <g key={i}><line x1={C} y1={C} x2={x} y2={y} stroke="#fcd34d" strokeOpacity=".55" strokeWidth="1.5" />
              <circle cx={px} cy={py} r="5.5" fill="#fde68a" stroke="#92400e" strokeWidth="1.5" /><circle cx={px - 1.5} cy={py - 1.5} r="1.6" fill="#fff" /></g>
          ); })}
          {/* winning sector highlight */}
          {win !== null && <motion.path d={arc(win * SEG, (win + 1) * SEG)} fill="#fff" initial={{ opacity: 0 }} animate={{ opacity: [0, .35, .1, .35, .15] }} transition={{ duration: 1.4, repeat: Infinity }} />}
          {win !== null && <path d={arc(win * SEG, (win + 1) * SEG)} fill="none" stroke="#fff" strokeWidth="4" />}
          <circle cx={C} cy={C} r={R} fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="6" />
        </svg>
  ), [win]);
  return (
    <div className="relative mx-auto aspect-square" style={{ width: `min(${size}px, 86vw)` }}>
     <div ref={bodyRef} className="absolute inset-0" style={{ willChange: "transform" }}>
      {/* rotating face */}
      <div ref={faceRef} className="absolute inset-0" style={{ transform: "rotate(0deg)", willChange: "transform", backfaceVisibility: "hidden" }}>
        {face}
      </div>
      <Rim spinning={spinning} won={win !== null} />
      {/* ticker */}
      <div className="absolute left-1/2 top-[-4.5%] z-10 w-[11%] -translate-x-1/2"><motion.div style={{ rotate: ticker, originY: .2, willChange: "transform" }}>
        <svg viewBox="0 0 44 64" className="w-full">
          
          <path d="M22 62 L4 20 A18 18 0 1 1 40 20 Z" fill="#C9A24B" stroke="#5a3504" strokeWidth="1.5" />
          <circle cx="22" cy="18" r="7" fill="#0b0e14" stroke="#fde68a" strokeWidth="2" />
        </svg>
      </motion.div></div>
      {/* hub / spin button */}
      <motion.button onClick={spin} disabled={spinning || disabled} whileHover={!spinning && !disabled ? { scale: 1.06 } : {}} whileTap={!spinning && !disabled ? { scale: .94 } : {}}
        className="absolute inset-0 z-10 m-auto grid h-[24%] w-[24%] place-items-center rounded-full font-display text-[clamp(18px,4.5vw,28px)] font-bold tracking-[.06em] text-black disabled:cursor-not-allowed"
        style={{ background: "#5FA77A", boxShadow: "0 0 0 5px #0D0F12, 0 0 0 7px #C9A24B" }}>
        <span className="relative">{spinning ? "…" : "SPIN"}</span>
      </motion.button>
     </div>
    </div>
  );
}

// Static rim with its own LED clock, so blinking never re-renders the spinning face.
function Rim({ spinning, won }) {
  const gid = "bw", [led, setLed] = useState(0), win = won ? 1 : null;
  useEffect(() => { const i = setInterval(() => setLed(x => x + 1), spinning ? 110 : won ? 160 : 520); return () => clearInterval(i); }, [spinning, won]);
  return (
      
      <svg viewBox="0 0 400 400" className="pointer-events-none absolute inset-0 h-full w-full">
        <defs>
          
          
        </defs>
        <circle cx={C} cy={C} r="187" fill="none" stroke="#0b0e14" strokeWidth="30" />
        <circle cx={C} cy={C} r="187" fill="none" stroke="#8A6A22" strokeWidth="22" />
        <circle cx={C} cy={C} r="176" fill="none" stroke="#3b2300" strokeWidth="2" />
        <circle cx={C} cy={C} r="198" fill="none" stroke="#C9A24B" strokeOpacity=".5" strokeWidth="1" />
        {Array.from({ length: 16 }, (_, i) => { const [x, y] = pt(i * 22.5 + 11.25, 187), on = win !== null ? led % 2 === 0 : (i + led) % 2 === 0; return (
          <g key={i}>
            <circle cx={x} cy={y} r="6.5" fill="#1a1206" />
            <circle cx={x} cy={y} r="5" fill={on ? "#E3C77A" : "#4A3A18"} />
          </g>
        ); })}
      </svg>
  );
}

// Modal around the wheel with the prize card.
export function WheelModal({ open, demo, onClose, onApply, onSpun }) {
  const [prize, setPrize] = useState(null), [spent, setSpent] = useState(false), [burst, setBurst] = useState(0);
  useEffect(() => { if (open) { setPrize(null); setSpent(false); } }, [open]);
  const total = PRIZES.reduce((a, p) => a + p.weight, 0);
  const sorted = [...PRIZES].sort((a, b) => b.weight - a.weight);
  return (
    <Modal open={open} onClose={onClose} accent="#F59E0B" width={860} label="Bonus wheel">
      <div className="grid gap-4 p-4 sm:p-5 md:grid-cols-[1fr_250px]">
        <div className="relative">
          <div className="mb-4 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-[.06em] text-slate-400">{demo ? "Test spin · demo" : "Unlocked by your 1M+ order"}</div>
            <h3 className="font-display text-3xl font-bold uppercase">Bonus <span className="text-gold">Wheel</span></h3>
          </div>
          <Wheel disabled={spent && !demo} onResult={i => { setPrize(PRIZES[i]); setSpent(true); onSpun?.(); setBurst(b => b + 1); }} />
          <AnimatePresence>
            {prize && (
              <motion.div key={burst} className="pointer-events-none absolute left-1/2 top-1/2" exit={{ opacity: 0 }}>
                {Array.from({ length: prize.jackpot ? 90 : 50 }, (_, i) => {
                  const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 260;
                  return <motion.span key={i} className="absolute h-2.5 w-1.5 rounded-sm" style={{ background: ["#C9A24B", "#5FA77A", "#fff", "#A33B45", "#8A93A0"][i % 5] }}
                    initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 140, opacity: 0, rotate: 720 * Math.random() }} transition={{ duration: 1.8, ease: "easeOut" }} />;
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="flex flex-col gap-4">
          <AnimatePresence mode="wait">
            {prize ? (
              <motion.div key={prize.id + burst} initial={{ opacity: 0, scale: .8, rotateY: 90 }} animate={{ opacity: 1, scale: 1, rotateY: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18 }}
                className="relative overflow-hidden rounded-card p-5 text-center ring-1 ring-white/15" style={{ background: prize.fill[0] }}>
                <div className="relative">
                  <div className="text-[10px] font-bold uppercase tracking-[.06em]" style={{ color: prize.text }}>{prize.tier} prize</div>
                  <svg viewBox="-24 -24 48 48" className="mx-auto my-2 w-14"><Icon type={prize.icon} uid={"m" + prize.id} color={prize.jackpot ? "#fcd34d" : prize.text} /></svg>
                  <div className="font-display text-5xl font-bold leading-none" style={{ color: prize.text }}>{prize.label}</div>
                  <div className="mt-1 font-semibold" style={{ color: prize.text }}>{prize.sub}</div>
                  <p className="mt-2 text-xs leading-relaxed" style={{ color: prize.text, opacity: .85 }}>{prize.coins != null ? `${prize.label} ${prize.sub}: +${prize.coins.toLocaleString("en-US")} bonus coins added to this order.` : PRIZE_TEXT[prize.id]}</p>
                  <button onClick={() => { onApply(prize); onClose(); }} className="mt-4 w-full rounded-md bg-brand py-3 font-display text-lg font-bold uppercase tracking-[.06em] text-black hover:brightness-110">Apply to order</button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="odds" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="rounded-card border border-white/10 bg-bg-1 p-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-[.06em] text-slate-400">Prize odds</div>
                <ul className="space-y-1.5 text-sm">
                  {sorted.map(p => (
                    <li key={p.id} className="flex items-center gap-2">
                      <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: p.fill[0] }} />
                      <span className="flex-1 truncate">{p.label} <span className="text-slate-500">{p.sub}</span></span>
                      <b className="tabular-nums">{((p.weight / total) * 100).toFixed(0)}%</b>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-500">Press SPIN in the centre. {demo ? "Demo spins can be repeated." : "One spin per 1M+ order."} Prizes are Z1 demo coins and codes.</p>
              </motion.div>
            )}
          </AnimatePresence>
          {prize && demo && <button onClick={() => setPrize(null)} className="rounded-md border border-white/10 py-2.5 text-sm font-semibold text-slate-300 hover:bg-white/5">Show odds</button>}
        </div>
      </div>
    </Modal>
  );
}
