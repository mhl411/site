import { motion, useMotionTemplate, useMotionValue } from "framer-motion";

// A 3D pack box: front, back, sides, top and bottom faces in CSS 3D.
// rx/ry/gx/gy are motion values driven by the parent (tilt and glare position).
export default function PackBox({ pack, w = 200, h = 290, depth = 30, rx, ry, gx, gy, hovered = false }) {
  const t = pack.theme, [m0, m1, m2, m3] = t.metal;
  const fx = useMotionValue(50), fy = useMotionValue(20);
  const glare = useMotionTemplate`radial-gradient(circle at ${gx ?? fx}% ${gy ?? fy}%, rgba(255,255,255,.55), rgba(255,255,255,.08) 28%, transparent 52%)`;
  const metal = `linear-gradient(155deg, ${m0} 0%, ${m1} 30%, ${m2} 68%, ${m3} 100%)`;
  const side = `linear-gradient(180deg, ${m1}, ${m2} 60%, ${m1})`;
  const face = "absolute left-1/2 top-1/2 [backface-visibility:hidden]";
  return (
    <motion.div className="relative" style={{ width: w, height: h, transformStyle: "preserve-3d", rotateX: rx, rotateY: ry }}>
      {/* front */}
      <div className={`${face} neon-border overflow-hidden rounded-[14px]`}
        style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `translateZ(${depth / 2}px)`, "--n1": t.a, "--n2": t.b,
          boxShadow: `inset 0 0 0 1px rgba(255,255,255,.25), inset 0 0 40px rgba(0,0,0,.35), 0 0 ${hovered ? 46 : 26}px -6px ${t.a}` }}>
        <div className="absolute inset-0" style={{ background: metal }} />
        <div className="brushed absolute inset-0 opacity-70" />
        {/* inner art window */}
        <div className="absolute inset-[7%] bottom-[24%] overflow-hidden rounded-[10px]" style={{ background: `radial-gradient(90% 70% at 50% 35%, ${t.a}cc, ${t.c} 75%)`, boxShadow: "inset 0 0 0 1px rgba(255,255,255,.35), inset 0 10px 30px rgba(0,0,0,.45)" }}>
          <div className="absolute inset-[-40%] animate-spin-slower" style={{ background: `repeating-conic-gradient(from 0deg, rgba(255,255,255,.16) 0 6deg, transparent 6deg 16deg)`, maskImage: "radial-gradient(closest-side, #000, transparent)" }} />
          <div className="hex-bg absolute inset-0 opacity-60" />
          <div className="absolute inset-x-0 top-[6%] text-center font-display text-[64px] font-black italic uppercase leading-[.8] text-stroke" style={{ fontSize: w * 0.3 }}>{pack.short}</div>
          <img src={pack.img} alt="" draggable="false" className="absolute bottom-[-6%] left-1/2 w-[112%] max-w-none -translate-x-1/2 drop-shadow-[0_10px_18px_rgba(0,0,0,.55)]" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />
        </div>
        {/* top bar */}
        <div className="absolute inset-x-[7%] top-[2.2%] flex items-center justify-between">
          <span className="font-display text-[11px] font-bold tracking-[.28em] text-black/70">PITCHPULL</span>
          <span className="rounded-sm px-1.5 py-px font-display text-[10px] font-bold uppercase tracking-[.18em]" style={{ background: t.c, color: t.a }}>{pack.tier}</span>
        </div>
        {/* name plate */}
        <div className="absolute inset-x-[7%] bottom-[5%] h-[16%] overflow-hidden rounded-[8px] px-2 text-center" style={{ background: `linear-gradient(180deg, ${t.c}, #000)`, boxShadow: `inset 0 0 0 1px ${t.a}88, 0 0 18px -6px ${t.a}` }}>
          <div className="flex h-full flex-col items-center justify-center leading-none">
            <div className="font-display font-black italic uppercase tracking-wide" style={{ color: t.text, fontSize: w * 0.105, textShadow: `0 0 14px ${t.a}` }}>{pack.name}</div>
            <div className="mt-1 text-[9px] font-bold uppercase tracking-[.22em]" style={{ color: t.a }}>{pack.items} items · {pack.rare} rare</div>
          </div>
        </div>
        <motion.div className="absolute inset-0 mix-blend-overlay" style={{ background: glare }} />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/3 animate-sheen bg-gradient-to-r from-transparent via-white/40 to-transparent mix-blend-overlay" />
      </div>
      {/* back */}
      <div className={`${face} rounded-[14px]`} style={{ width: w, height: h, marginLeft: -w / 2, marginTop: -h / 2, transform: `rotateY(180deg) translateZ(${depth / 2}px)`, background: metal, filter: "brightness(.55)" }} />
      {/* right + left sides */}
      {[90, -90].map(a => (
        <div key={a} className={`${face} flex items-center justify-center overflow-hidden`}
          style={{ width: depth, height: h - 8, marginLeft: -depth / 2, marginTop: -(h - 8) / 2, transform: `rotateY(${a}deg) translateZ(${w / 2 - 1}px)`, background: side, boxShadow: `inset 0 0 0 1px rgba(255,255,255,.2)` }}>
          <div className="brushed absolute inset-0" />
          <span className="rotate-90 whitespace-nowrap font-display text-[11px] font-bold tracking-[.4em]" style={{ color: t.c }}>PITCHPULL · {pack.short.toUpperCase()}</span>
          <div className="absolute inset-y-3 left-1/2 w-px -translate-x-1/2" style={{ background: t.a, boxShadow: `0 0 8px ${t.a}`, opacity: a > 0 ? 1 : .4 }} />
        </div>
      ))}
      {/* top + bottom */}
      {[90, -90].map(a => (
        <div key={a} className={face} style={{ width: w - 8, height: depth, marginLeft: -(w - 8) / 2, marginTop: -depth / 2, transform: `rotateX(${a}deg) translateZ(${h / 2 - 1}px)`,
          background: a > 0 ? `linear-gradient(90deg, ${m0}, ${m3})` : m2, filter: a > 0 ? "brightness(1.05)" : "brightness(.5)" }} />
      ))}
    </motion.div>
  );
}
