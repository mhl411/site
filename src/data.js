// Packs for the store. Prices are in demo currency only. Names are Z1-FUT's own.
export const PACKS = [
  {
    id: "season-stars", tab: "promo", name: "Ultimate Season Stars", short: "Season Stars", tier: "Promo",
    img: "img/pack-legend.png", items: 12, rare: 3, guarantee: "1 Season Star or Legend",
    blurb: "The best players of the season in one pack. Twelve items, three rare players and a guaranteed Season Star.",
    coins: 150000, points: 1800, endsInH: 62,
    theme: { a: "#22d3ee", b: "#a855f7", c: "#0b1033", metal: ["#c9f3ff", "#5ea8ff", "#2a1b6e", "#8be9ff"], text: "#e0f7ff" },
  },
  {
    id: "legend-guarantee", tab: "promo", name: "Legend Guarantee", short: "Legend", tier: "Promo",
    img: "img/pack-wall.png", items: 3, rare: 3, guarantee: "1 Legend",
    blurb: "One untradeable Legend guaranteed, plus two rare players. Limited to one per account.",
    coins: 500000, points: 6000, endsInH: 22, limit: "1 per account",
    theme: { a: "#fde68a", b: "#f472b6", c: "#1d0f2b", metal: ["#fff7d6", "#e8c46a", "#5b3a12", "#fff1b8"], text: "#fff7e0" },
  },
  {
    id: "matchday", tab: "promo", name: "Matchday Stars", short: "Matchday", tier: "Promo",
    img: "img/pack-strike.png", items: 7, rare: 2, guarantee: "1 Season Star",
    blurb: "This week's standout performers. Seven items with a Season Star guaranteed.",
    coins: 55000, points: 700, endsInH: 96,
    theme: { a: "#19f5a6", b: "#22d3ee", c: "#04201a", metal: ["#d9fff1", "#2fd9a0", "#063a2c", "#b5ffe6"], text: "#e6fff6" },
  },
  {
    id: "bronze", tab: "classic", name: "Bronze Pack", short: "Bronze", tier: "Classic",
    img: "img/pack-street.png", items: 12, rare: 0, guarantee: "12 bronze items",
    blurb: "Twelve bronze items: players, kits and badges for building your first squad.",
    coins: 750, points: 25,
    theme: { a: "#fb923c", b: "#f97316", c: "#2a1306", metal: ["#ffd3b0", "#c06a33", "#3d1d09", "#ffb27a"], text: "#fff1e6" },
  },
  {
    id: "gold-rare", tab: "classic", name: "Gold Rare Pack", short: "Gold Rare", tier: "Classic",
    img: "img/pack-strike.png", items: 12, rare: 3, guarantee: "12 rare gold players",
    blurb: "Twelve gold items, every one rare, with at least three rare gold players.",
    coins: 15000, points: 200,
    theme: { a: "#fcd34d", b: "#f59e0b", c: "#2a1e02", metal: ["#fff6c8", "#e5b62c", "#4a3305", "#ffe58a"], text: "#fffbea" },
  },
  {
    id: "premium-gold", tab: "classic", name: "Premium Gold Pack", short: "Premium", tier: "Classic",
    img: "img/pack-street.png", items: 12, rare: 1, guarantee: "12 gold, 1 rare",
    blurb: "Twelve gold items with one rare guaranteed. A solid way to fill your bench.",
    coins: 7500, points: 100,
    theme: { a: "#e2e8f0", b: "#fcd34d", c: "#16191f", metal: ["#ffffff", "#c9ced8", "#3a3f4a", "#f4e4a6"], text: "#f8fafc" },
  },
];
export const START = { coins: 250000, points: 2400 };
export const fmt = n => Math.round(n).toLocaleString("en-US");
// Compact amounts for tight spaces (phone header): 950 -> "950", 24,000 -> "24K", 1,250,000 -> "1.25M".
// Compact amount with at most 3 significant digits, so it never widens the phone header:
// 9,999 · 12.3K · 123K · 1.25M · 12.5M.
export const fmtShort = n => {
  const a = Math.abs(n), trim = v => String(Number(Math.abs(v) >= 100 ? Math.floor(v) : Math.floor(v * (Math.abs(v) >= 10 ? 10 : 100)) / (Math.abs(v) >= 10 ? 10 : 100)));
  if (a >= 1e6) return `${trim(n / 1e6)}M`;
  if (a >= 1e4) return `${trim(n / 1e3)}K`;
  return fmt(n);
};
