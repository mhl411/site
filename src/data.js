// Packs for the store. Prices are in demo currency only. Names and events are Z1-FUT's own.
//
// Store fields (all optional):
//   tab            foryou | promo | lightning | classic
//   perAccount     purchases allowed per account (per refresh window when refreshH is set)
//   refreshH       the purchase limit resets every N hours ("Refreshes in 04:18:52")
//   endsInH        promo countdown
//   clubOnly       players from this pack can't be quick-sold ("Club only")
//   preview        one free preview every 24 hours
//   free           costs nothing (daily free pack): one "Claim" button
//   was            original coin / point price, shown struck through (one-time offers)
//   recommended    "Recommended" label in For You
//   stock          lightning rounds: simulated stock per round of roundH hours
//   hidden         not sold in the store (milestone reward)
export const PACKS = [
  // ---------------------------------------------------------------- promo
  {
    id: "season-stars", tab: "promo", name: "Ultimate Season Stars", short: "Season Stars", tier: "Promo",
    items: 12, rare: 3, guarantee: "1 Season Star or Legend", min: "86+",
    blurb: "The best players of the season in one pack. Twelve items, three rare players and a guaranteed Season Star.",
    coins: 150000, points: 1800, endsInH: 62, perAccount: 3, preview: true,
    theme: { a: "#22d3ee", b: "#a855f7" },
  },
  {
    id: "legend-guarantee", tab: "promo", name: "Legend Guarantee", short: "Legend", tier: "Promo",
    items: 3, rare: 3, guarantee: "1 Legend", min: "91+",
    blurb: "One Legend guaranteed, plus two rare players. Club only, limited to one per account.",
    coins: 500000, points: 6000, endsInH: 22, perAccount: 1, clubOnly: true,
    theme: { a: "#fde68a", b: "#f472b6" },
  },
  {
    id: "matchday", tab: "promo", name: "Matchday Stars", short: "Matchday", tier: "Promo",
    items: 7, rare: 2, guarantee: "1 Season Star", min: "86+",
    blurb: "This week's standout performers. Seven items with a Season Star guaranteed.",
    coins: 55000, points: 700, endsInH: 96, perAccount: 5, refreshH: 24,
    theme: { a: "#19f5a6", b: "#22d3ee" },
  },
  // -------------------------------------------------------------- for you
  {
    id: "daily-free", tab: "foryou", name: "Daily Free Pack", short: "Daily", tier: "Daily",
    items: 3, rare: 0, guarantee: "3 random players", min: "50+",
    blurb: "A free pick-me-up every day: three random players to get you going.",
    coins: 0, points: 0, free: true, perAccount: 1, refreshH: 24, clubOnly: true,
    theme: { a: "#38bdf8", b: "#19f5a6" },
  },
  {
    id: "starter", tab: "foryou", name: "Kick-off Starter", short: "Starter", tier: "For you",
    items: 10, rare: 4, guarantee: "1 rare player 82+", min: "82+",
    blurb: "A one-time welcome offer at half price: ten players, four of them rare.",
    coins: 12500, points: 150, was: { coins: 25000, points: 300 }, perAccount: 1, recommended: true,
    theme: { a: "#a3e635", b: "#19f5a6" },
  },
  // ------------------------------------------------------------- lightning
  {
    id: "lightning-gold", tab: "lightning", name: "Lightning Gold", short: "Lightning", tier: "Lightning",
    items: 8, rare: 4, guarantee: "1 rare gold 84+", min: "84+",
    blurb: "A fast round of rare gold. Simulated stock drops through the round and refills when the next one starts.",
    coins: 35000, points: 450, perAccount: 2, refreshH: 2, stock: 5000, roundH: 2,
    theme: { a: "#facc15", b: "#38bdf8" },
  },
  {
    id: "lightning-stars", tab: "lightning", name: "Lightning Stars", short: "L. Stars", tier: "Lightning",
    items: 5, rare: 3, guarantee: "1 Season Star", min: "86+",
    blurb: "Five items, one Season Star guaranteed. Small simulated stock, one per account per round.",
    coins: 90000, points: 1100, perAccount: 1, refreshH: 3, stock: 1500, roundH: 3,
    theme: { a: "#c084fc", b: "#22d3ee" },
  },
  // ---------------------------------------------------------------- classic
  {
    id: "bronze", tab: "classic", name: "Bronze Pack", short: "Bronze", tier: "Classic",
    items: 12, rare: 1, guarantee: "12 bronze players", min: "50+",
    blurb: "Twelve bronze players for building your first squad.",
    coins: 750, points: 25,
    theme: { a: "#fb923c", b: "#f97316" },
  },
  {
    id: "silver", tab: "classic", name: "Silver Pack", short: "Silver", tier: "Classic",
    items: 12, rare: 1, guarantee: "12 silver players", min: "65+",
    blurb: "Twelve silver players with one rare silver guaranteed.",
    coins: 2500, points: 50,
    theme: { a: "#cbd5e1", b: "#94a3b8" },
  },
  {
    id: "gold-rare", tab: "classic", name: "Gold Rare Pack", short: "Gold Rare", tier: "Classic",
    items: 12, rare: 12, guarantee: "12 rare gold players", min: "79+",
    blurb: "Twelve gold players, every one rare. One free preview a day.",
    coins: 15000, points: 200, preview: true,
    theme: { a: "#fcd34d", b: "#f59e0b" },
  },
  {
    id: "premium-gold", tab: "classic", name: "Premium Gold Pack", short: "Premium", tier: "Classic",
    items: 12, rare: 1, guarantee: "12 gold, 1 rare", min: "75+",
    blurb: "Twelve gold players with one rare guaranteed. A solid way to fill your bench.",
    coins: 7500, points: 100,
    theme: { a: "#e2e8f0", b: "#fcd34d" },
  },
  {
    id: "pick-86", tab: "promo", name: "86+ Player Pick", short: "Pick", tier: "Promo", pick: 1,
    items: 4, rare: 4, guarantee: "You keep 1 of 4", min: "86+",
    blurb: "Four face-down cards rated 86+. Flip them and keep the one you want.",
    coins: 90000, points: 1100, endsInH: 72,
    theme: { a: "#fde68a", b: "#19f5a6" },
  },
  // ---------------------------------------------------------------- reward
  {
    id: "milestone", tab: "reward", hidden: true, name: "Milestone 84+ Pack", short: "Milestone", tier: "Reward",
    items: 3, rare: 3, guarantee: "1 player 84+", min: "84+",
    blurb: "Earned by opening packs. Three rare players, one rated 84 or higher.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#34d399", b: "#fbbf24" },
  },
  {
    id: "sbc-rare", tab: "reward", hidden: true, name: "Rare 84+ Player Pack", short: "Rare 84+", tier: "Reward",
    items: 1, rare: 1, guarantee: "1 rare player 84+", min: "84+",
    blurb: "Reward from the Gold Start squad challenge. One rare player rated 84 or higher.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#fbbf24", b: "#f59e0b" },
  },
  {
    id: "sbc-reward", tab: "reward", hidden: true, name: "Squad Challenge Reward", short: "Challenge", tier: "Reward",
    items: 1, rare: 1, guarantee: "The challenge reward", min: "90+",
    blurb: "The card you earned by completing a squad challenge.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#f472b6", b: "#22d3ee" },
  },
  {
    id: "sbc-small", tab: "reward", hidden: true, name: "Small Challenge Pack", short: "Small", tier: "Reward",
    items: 3, rare: 0, guarantee: "3 gold players", min: "75+",
    blurb: "Hall of Fame stage 1 reward.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#cd7f32", b: "#fbbf24" },
  },
  {
    id: "sbc-rarepack", tab: "reward", hidden: true, name: "Rare Players Pack", short: "Rare", tier: "Reward",
    items: 5, rare: 5, guarantee: "5 rare players", min: "79+",
    blurb: "Hall of Fame stage 2 reward.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#fbbf24", b: "#f59e0b" },
  },
  {
    id: "sbc-mega", tab: "reward", hidden: true, name: "Mega Pack", short: "Mega", tier: "Reward",
    items: 12, rare: 3, guarantee: "3 players 84+", min: "84+",
    blurb: "Hall of Fame stage 3 reward.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#22d3ee", b: "#a855f7" },
  },
  {
    id: "sbc-81", tab: "reward", hidden: true, name: "81+ Player Pick", short: "81+", tier: "Reward",
    items: 1, rare: 1, guarantee: "1 rare player 81+", min: "81+",
    blurb: "81+ Upgrade reward.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#fbbf24", b: "#fde68a" },
  },
  {
    id: "sbc-85x3", tab: "reward", hidden: true, name: "85+ x3 Players Pack", short: "85+ x3", tier: "Reward",
    items: 3, rare: 3, guarantee: "3 players 85+", min: "85+",
    blurb: "85+ x3 Upgrade reward.",
    coins: 0, points: 0, clubOnly: true,
    theme: { a: "#f97316", b: "#fde047" },
  },
];
export const packById = Object.fromEntries(PACKS.map(p => [p.id, p]));
// Open this many packs to earn a Milestone 84+ Pack.
export const MILESTONE_GOAL = 5;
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
