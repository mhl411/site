import { motion } from "framer-motion";
import Modal from "./Modal.jsx";
import PlayerCard from "./PlayerCard.jsx";
import { traitsFor } from "../traits.js";
import { RARITY, nationLabel, clubLabel } from "../players.js";
import { ease } from "../motion.js";

// Card details: the card, a six-axis stat radar and the card's signature traits.
export default function CardDetails({ p, onClose }) {
  return (
    <Modal open={!!p} onClose={onClose} width={760} label="Card details" title={p ? `${p.first} ${p.name}` : ""}>
      {p && <Body p={p} />}
    </Modal>
  );
}

function Body({ p }) {
  const t = RARITY[p.tier], traits = traitsFor(p);
  return (
    <div className="grid gap-5 px-5 pb-5 sm:grid-cols-[200px_minmax(0,1fr)] sm:px-6">
      <div className="mx-auto"><PlayerCard p={p} w={200} glow={t.neon} interactive /></div>
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-small text-fg-3">
          <span><b className="text-fg-1">{p.rating}</b> {p.pos}</span><span>{t.label}</span><span>{nationLabel(p)}</span><span>{clubLabel(p)}</span>
        </div>
        <Radar stats={p.stats} color={t.light} />
        <div>
          <div className="mb-2 text-[11px] font-bold uppercase tracking-[.16em] text-fg-3">Signature traits</div>
          <ul className="grid gap-2 sm:grid-cols-2">
            {traits.map((x, i) => (
              <motion.li key={x.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.06, duration: 0.3, ease: ease.out }}
                className={`flex items-start gap-2.5 rounded-[10px] border p-2.5 ${x.plus ? "border-gold/50 bg-gold/[.07]" : "border-line bg-bg-2/40"}`}>
                <Diamond plus={x.plus} />
                <span className="min-w-0 leading-tight">
                  <b className={`block text-small ${x.plus ? "text-gold" : "text-fg-1"}`}>{x.label}{x.plus && "+"}</b>
                  <span className="text-[11px] text-fg-3">{x.desc}</span>
                </span>
              </motion.li>
            ))}
          </ul>
          <p className="mt-2 text-[11px] text-fg-3">Traits are Z1-FUT's own tags. A "+" marks an elite version on cards rated 88 and up.</p>
        </div>
      </div>
    </div>
  );
}

function Diamond({ plus }) {
  return (
    <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true">
      <path d="M12 2 22 12 12 22 2 12Z" fill={plus ? "rgb(251 191 36 / .25)" : "rgb(25 245 166 / .15)"} stroke={plus ? "#fbbf24" : "#19f5a6"} strokeWidth="1.6" />
      <path d="M12 7 17 12 12 17 7 12Z" fill={plus ? "#fbbf24" : "#19f5a6"} opacity=".85" />
    </svg>
  );
}

// Six-axis radar (hexagon). Values 0–99, grid at 25/50/75/99.
function Radar({ stats, color }) {
  const R = 78, C = 100, n = stats.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n, r = (v / 99) * R; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const poly = vals => vals.map((v, i) => pt(i, v).join(",")).join(" ");
  return (
    <svg viewBox="-12 -14 224 228" className="mx-auto w-full max-w-[300px]" role="img" aria-label={stats.map(([k, v]) => `${k} ${v}`).join(", ")}>
      {[25, 50, 75, 99].map(g => <polygon key={g} points={poly(Array(n).fill(g))} fill="none" stroke="rgb(255 255 255 / .1)" strokeWidth="1" />)}
      {stats.map((_, i) => { const [x, y] = pt(i, 99); return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke="rgb(255 255 255 / .08)" />; })}
      <motion.polygon initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.6, ease: ease.out }} style={{ transformOrigin: "100px 100px" }}
        points={poly(stats.map(s => s[1]))} fill={color} fillOpacity=".25" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      {stats.map(([k, v], i) => {
        const [x, y] = pt(i, 122);
        return (
          <g key={k}>
            <text x={x} y={y - 3} textAnchor="middle" className="fill-fg-3" style={{ font: "600 9px Inter Variable, sans-serif", letterSpacing: ".1em" }}>{k}</text>
            <text x={x} y={y + 9} textAnchor="middle" fill={v >= 85 ? "#19f5a6" : v >= 70 ? "#fcd34d" : "#f87171"} style={{ font: "800 12px Barlow Condensed, sans-serif" }}>{v}</text>
          </g>
        );
      })}
    </svg>
  );
}
