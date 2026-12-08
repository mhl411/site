// Legacy Hall of Fame: a permanent record of every 92+ rated or Icon card this club has ever
// obtained — from a pack or from the Card Upgrader — kept even after the card itself is later
// quick sold or spent in a Squad Challenge. Distinct from `players` (the mutable, sellable
// collection): entries here are never removed once earned, and only ever grow.
export const isLegendary = p => !!p?.icon || (p?.rating || 0) >= 92;

// Call with every card from one acquisition (a pack opening, an Upgrader win). Cards already
// recorded (by pid) are skipped, so the same player showing up again doesn't inflate the count.
export function recordLegacy(v, cards) {
  const add = (cards || []).filter(isLegendary);
  if (!add.length) return v;
  const hall = v.legacyHall || [];
  const have = new Set(hall.map(e => e.pid));
  const fresh = [];
  for (const c of add) { if (have.has(c.pid) || fresh.some(f => f.pid === c.pid)) continue;
    fresh.push({ pid: c.pid, name: c.name, first: c.first, rating: c.rating, tier: c.tier, pos: c.pos, icon: !!c.icon, nation: c.nation, club: c.club, at: Date.now() }); }
  if (!fresh.length) return v;
  return { ...v, legacyHall: [...fresh, ...hall] };
}

// The club's eternal discount: +`step`% per unique Legend ever earned, capped at `max`%.
export const legacyDiscountPct = (hall, step = 1, max = 15) => Math.min(max, ((hall || []).length) * step);
