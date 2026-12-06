// Dense controls for the Admin panel (desktop-first, still usable on a phone).
import { motion } from "framer-motion";

export function Panel({ title, icon: Icon, desc, right, children, className = "" }) {
  return (
    <section className={`rounded-[16px] border border-line bg-bg-1/80 p-4 shadow-hairline sm:p-5 ${className}`}>
      {(title || right) && (
        <header className="mb-4 flex flex-wrap items-start gap-3">
          {Icon && <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-brand/10 text-brand ring-1 ring-inset ring-brand/20"><Icon className="h-[18px] w-[18px]" /></span>}
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[1.25rem] font-bold uppercase leading-tight tracking-wide text-fg-1">{title}</h3>
            {desc && <p className="mt-0.5 text-[12.5px] leading-snug text-fg-3">{desc}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Switch({ on, onChange, label, desc, tone = "brand", icon: Icon }) {
  const bg = { brand: "bg-brand", gold: "bg-gold", danger: "bg-danger" }[tone];
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}
      className={`group flex w-full items-center gap-3 rounded-[12px] border p-3 text-left transition-colors duration-hover ${on ? "border-line-strong bg-bg-2/80" : "border-line bg-bg-2/30 hover:border-line-strong"}`}>
      {Icon && <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] ${on ? `${bg}/15 text-fg-1` : "bg-white/[.04] text-fg-3"}`}><Icon className="h-[18px] w-[18px]" /></span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-fg-1">{label}</span>
        {desc && <span className="block text-[12px] leading-snug text-fg-3">{desc}</span>}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 ${on ? bg : "bg-white/[.12]"}`}>
        <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 34 }}
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${on ? "right-0.5" : "left-0.5"}`} />
      </span>
    </button>
  );
}

const field = "h-10 w-full rounded-[10px] border border-line bg-bg-0/60 px-3 text-[14px] text-fg-1 outline-none transition-colors placeholder:text-fg-3/70 hover:border-line-strong focus:border-brand/60";
export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      {label && <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[.14em] text-fg-3">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-[11.5px] leading-snug text-fg-3">{hint}</span>}
    </label>
  );
}
export const Text = ({ className = "", ...p }) => <input autoComplete="off" spellCheck={false} className={`${field} ${className}`} {...p} />;
export const Num = ({ value, onChange, className = "", ...p }) => (
  <input type="number" inputMode="decimal" autoComplete="off" className={`${field} num ${className}`} value={value ?? ""}
    onChange={e => onChange(e.target.value === "" ? "" : Number(e.target.value))} {...p} />
);
export const Select = ({ className = "", children, ...p }) => <select className={`${field} cursor-pointer pr-8 ${className}`} {...p}>{children}</select>;
export const Area = ({ className = "", ...p }) => <textarea className={`${field} h-auto min-h-[72px] py-2 ${className}`} {...p} />;

export function Slider({ label, value, min, max, step = 1, onChange, suffix = "%", color = "rgb(var(--brand))", right }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold text-fg-2">{label}</span>
        <span className="flex items-baseline gap-2">{right}<b className="num font-display text-[1.25rem] text-fg-1">{value}{suffix}</b></span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(Number(e.target.value))} aria-label={label}
        className="admin-range h-2 w-full cursor-pointer appearance-none rounded-full"
        style={{ background: `linear-gradient(90deg, ${color} ${pct}%, rgb(255 255 255 / .1) ${pct}%)` }} />
    </div>
  );
}

export function Btn({ children, tone = "ghost", size = "md", className = "", icon: Icon, ...p }) {
  const tones = {
    brand: "bg-brand text-bg-0 hover:brightness-110",
    gold: "bg-gold-fill text-[#3b2300] hover:brightness-110",
    danger: "bg-danger/15 text-danger ring-1 ring-inset ring-danger/30 hover:bg-danger/25",
    ghost: "bg-white/[.05] text-fg-1 ring-1 ring-inset ring-line hover:bg-white/[.09]",
    emerald: "bg-emerald/15 text-emerald ring-1 ring-inset ring-emerald/30 hover:bg-emerald/25",
  };
  const sizes = { sm: "h-8 px-2.5 text-[12px] gap-1.5", md: "h-10 px-3.5 text-[13px] gap-2" };
  return (
    <button type="button" className={`pressable inline-flex shrink-0 items-center justify-center rounded-[10px] font-semibold transition-[filter,background-color] duration-hover disabled:cursor-not-allowed disabled:opacity-40 ${tones[tone]} ${sizes[size]} ${className}`} {...p}>
      {Icon && <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />}{children}
    </button>
  );
}

export function Pill({ children, tone = "neutral" }) {
  const t = { neutral: "bg-white/[.06] text-fg-2", brand: "bg-brand/15 text-brand", gold: "bg-gold/15 text-gold", danger: "bg-danger/15 text-danger", emerald: "bg-emerald/15 text-emerald", info: "bg-info/15 text-info" }[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${t}`}>{children}</span>;
}

export function Table({ head, children, empty, min = 720 }) {
  return (
    <div className="-mx-1 overflow-x-auto px-1" style={{ WebkitOverflowScrolling: "touch" }}>
      <table className="w-full text-[13px]" style={{ minWidth: min }}>
        <thead>
          <tr className="text-left text-[10.5px] uppercase tracking-[.16em] text-fg-3">{head.map((h, i) => <th key={i} className="whitespace-nowrap px-2 pb-2 font-semibold">{h}</th>)}</tr>
        </thead>
        <tbody className="[&>tr]:border-t [&>tr]:border-line [&>tr:hover]:bg-white/[.02] [&_td]:px-2 [&_td]:py-2.5 [&_td]:align-middle">{children}</tbody>
      </table>
      {empty && <p className="rounded-[12px] border border-dashed border-line-strong px-4 py-8 text-center text-[13px] text-fg-3">{empty}</p>}
    </div>
  );
}

export const fmtK = n => (Math.abs(n) >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `${+(n / 1e3).toFixed(1)}K` : String(Math.round(n)));
