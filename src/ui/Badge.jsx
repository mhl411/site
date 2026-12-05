// Small status label.
//
//   <Badge tone="gold" dot>+10% bonus</Badge>
//
// - tone: neutral | brand | gold | emerald | danger | info
// - variant: soft (tinted fill + 1px ring, default) | solid (filled, for badges on images)
// - dot: a small status dot; pulse makes it breathe (opacity only)
// - size: sm (20 px) | md (24 px)
const SOFT = {
  neutral: "bg-white/[.05] text-fg-2 ring-line",
  brand: "bg-brand/10 text-brand ring-brand/30",
  gold: "bg-gold/10 text-gold ring-gold/30",
  emerald: "bg-emerald/10 text-emerald ring-emerald/30",
  danger: "bg-danger/10 text-danger ring-danger/30",
  info: "bg-info/10 text-info ring-info/30",
};
const SOLID = {
  neutral: "bg-bg-3 text-fg-1 ring-line-strong",
  brand: "bg-brand text-bg-0 ring-transparent",
  gold: "bg-gold text-[#3b2300] ring-transparent",
  emerald: "bg-emerald text-[#022c22] ring-transparent",
  danger: "bg-danger text-[#3f0a14] ring-transparent",
  info: "bg-info text-[#082f49] ring-transparent",
};
const DOT = { neutral: "bg-fg-3", brand: "bg-brand", gold: "bg-gold", emerald: "bg-emerald", danger: "bg-danger", info: "bg-info" };
const SIZE = { sm: "h-5 px-1.5 text-[10px] gap-1", md: "h-6 px-2 text-label gap-1.5" };

export default function Badge({ tone = "neutral", variant = "soft", size = "md", dot = false, pulse = false, icon, className = "", children }) {
  const colors = (variant === "solid" ? SOLID : SOFT)[tone];
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-md font-semibold uppercase tracking-label ring-1 ring-inset ${SIZE[size]} ${colors} ${className}`}>
      {dot && (
        <span className="relative inline-flex h-1.5 w-1.5">
          {pulse && <span className={`decor-loop absolute inset-0 animate-glow rounded-full ${DOT[tone]} opacity-60`} />}
          <span className={`relative h-1.5 w-1.5 rounded-full ${variant === "solid" ? "bg-current" : DOT[tone]}`} />
        </span>
      )}
      {icon && <span className="inline-flex [&>svg]:h-3 [&>svg]:w-3">{icon}</span>}
      {children}
    </span>
  );
}
