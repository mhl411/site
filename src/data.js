// Packs for the store. Prices are in demo currency only. Names and events are Z1's own.
//
// Store fields (all optional):
//   tab            foryou | promo | lightning | classic
//   perAccount     purchases allowed per account (per refresh window when refreshH is set)
//   refreshH       the purchase limit resets every N hours ("Refreshes in 04:18:52")
//   endsInH        promo countdown
//   clubOnly       shows a "Club only" label on these players (quick-sell is still allowed)
//   preview        one free preview every 24 hours
//   free           costs nothing (daily free pack): one "Claim" button
//   was            original coin / point price, shown struck through (one-time offers)
//   recommended    "Recommended" label in For You
//   stock          lightning rounds: simulated stock per round of roundH hours
//   hidden         not sold in the store (milestone reward)
//   floor          Guaranteed min. rating: a hard OVR floor the generator enforces on every
//                  card this pack draws (src/odds.js openPack/packEV), not just descriptive
//                  text — admin-editable per pack ("Guaranteed min. rating" in Pack Editor).
//   hook           A pack's own one-line reason to buy it (shown as a coloured ribbon on its
//                  store card, under the name) — every pack gets a different one so the store
//                  doesn't read as 12 copies of the same "guarantee X+" plaque.
//   hookIcon       Which small icon PackCard.jsx shows on the hook ribbon (a key into its
//                  own HOOK_ICONS map).
export const PACKS = [
  // ---------------------------------------------------------------- promo
  {
    id: "season-stars", tab: "promo", name: "Ultimate Season Stars", short: "Season Stars", tier: "Promo",
    items: 1, rare: 1, guarantee: "1 Season Star or Legend", min: "86+", floor: 86,
    hook: "This season's very best, one legendary pull", hookIcon: "sparkles",
    blurb: "The best players of the season in one pack. One card, always a Season Star or Legend.",
    coins: 221081, points: 2874, endsInH: 62, preview: true,
    theme: { a: "#22d3ee", b: "#a855f7" },
  },
  {
    id: "legend-guarantee", tab: "promo", name: "Legend Guarantee", short: "Legend", tier: "Promo",
    items: 1, rare: 1, guarantee: "1 Legend", min: "91+", floor: 91,
    hook: "100% guaranteed Legend, Hall of Fame bound", hookIcon: "crown",
    blurb: "One card, always a Legend. Club only.",
    coins: 699196, points: 9090, endsInH: 22, clubOnly: true,
    theme: { a: "#fde68a", b: "#f472b6" },
  },
  {
    id: "matchday", tab: "promo", name: "Matchday Stars", short: "Matchday", tier: "Promo",
    items: 1, rare: 1, guarantee: "1 Season Star", min: "86+", floor: 86,
    hook: "This week's Star, guaranteed — resets Monday", hookIcon: "calendar",
    blurb: "This week's standout performers. One card, always this week's Season Star.",
    coins: 188773, points: 2454, endsInH: 96,
    theme: { a: "#19f5a6", b: "#22d3ee" },
  },
  // -------------------------------------------------------------- for you
  {
    id: "daily-free", tab: "foryou", name: "Daily Free Pack", short: "Daily", tier: "Daily",
    items: 1, rare: 0, guarantee: "1 random player", min: "50+", floor: 50,
    hook: "Free every day, zero cost, zero risk", hookIcon: "gift",
    blurb: "A free pick-me-up every day: one random player to get you going.",
    coins: 0, points: 0, free: true, clubOnly: true,
    theme: { a: "#38bdf8", b: "#19f5a6" },
  },
  {
    id: "starter", tab: "foryou", name: "Kick-off Starter", short: "Starter", tier: "For you",
    items: 1, rare: 1, guarantee: "1 rare player 82+", min: "82+", floor: 82,
    hook: "Half price welcome offer, rare 82+ guaranteed", hookIcon: "rocket",
    blurb: "A welcome offer at half price: one card, always rare 82+.",
    coins: 67130, points: 873, was: { coins: 134260, points: 1746 }, recommended: true,
    theme: { a: "#a3e635", b: "#19f5a6" },
  },
  // ------------------------------------------------------------- lightning
  {
    id: "lightning-gold", tab: "lightning", name: "Lightning Gold", short: "Lightning", tier: "Lightning",
    items: 1, rare: 1, guarantee: "1 rare gold 84+", min: "84+", floor: 84,
    hook: "Flash round, rare gold while stock lasts", hookIcon: "zap",
    blurb: "A fast round of rare gold. One card, always rare 84+. Simulated stock drops through the round and refills when the next one starts.",
    coins: 129412, points: 1682, stock: 5000, roundH: 2,
    theme: { a: "#facc15", b: "#38bdf8" },
  },
  {
    id: "lightning-stars", tab: "lightning", name: "Lightning Stars", short: "L. Stars", tier: "Lightning",
    items: 1, rare: 1, guarantee: "1 Season Star", min: "86+", floor: 86,
    hook: "Flash round, a Season Star while stock lasts", hookIcon: "zap",
    blurb: "One card, always a Season Star. Small simulated stock per round.",
    coins: 203008, points: 2639, stock: 1500, roundH: 3,
    theme: { a: "#c084fc", b: "#22d3ee" },
  },
  // ---------------------------------------------------------------- classic
  {
    id: "bronze", tab: "classic", name: "Bronze Pack", short: "Bronze", tier: "Classic",
    items: 1, rare: 0, guarantee: "1 bronze player", min: "50+", floor: 50,
    hook: "SBC & Upgrader fuel, plus a 1% Gold jackpot", hookIcon: "dices",
    blurb: "One bronze player for building your first squad — with a real 1% chance of a Gold jackpot card.",
    coins: 3461, points: 45,
    theme: { a: "#fb923c", b: "#f97316" },
  },
  {
    id: "silver", tab: "classic", name: "Silver Pack", short: "Silver", tier: "Classic",
    items: 1, rare: 0, guarantee: "1 silver player", min: "65+", floor: 65,
    hook: "Reliable silver, priced for squad building", hookIcon: "target",
    blurb: "One silver player, with a small chance of a rare silver.",
    coins: 5342, points: 69,
    theme: { a: "#cbd5e1", b: "#94a3b8" },
  },
  {
    id: "gold-rare", tab: "classic", name: "Gold Rare Pack", short: "Gold Rare", tier: "Classic",
    items: 1, rare: 1, guarantee: "1 rare gold player", min: "80+", floor: 80,
    hook: "Almost always rare gold, a real step up", hookIcon: "flame",
    blurb: "One gold player, almost always rare. One free preview a day.",
    coins: 13269, points: 172, preview: true,
    theme: { a: "#fcd34d", b: "#f59e0b" },
  },
  {
    id: "premium-gold", tab: "classic", name: "Premium Gold Pack", short: "Premium", tier: "Classic",
    items: 1, rare: 0, guarantee: "1 gold player", min: "75+", floor: 75,
    hook: "A dependable gold player for your bench", hookIcon: "shield",
    blurb: "One gold player, with a solid chance of a rare. A solid way to fill your bench.",
    coins: 14228, points: 185,
    theme: { a: "#e2e8f0", b: "#fcd34d" },
  },
  {
    id: "pick-86", tab: "promo", name: "86+ Player Pick", short: "Pick", tier: "Promo", pick: 1,
    items: 4, rare: 4, guarantee: "You keep 1 of 4", min: "86+", floor: 86,
    hook: "Flip 4 face-down cards, keep your favorite", hookIcon: "shuffle",
    blurb: "Four face-down cards rated 86+. Flip them and keep the one you want.",
    coins: 312114, points: 4057, endsInH: 72,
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
// The real player each pack's own icon/visual shows (src/odds.js's pinnedFaceOf), chosen once
// so the face never changes on its own. Edit the FIRST name in a pack's list to reassign its
// face — nothing else picks these automatically. Matched by full name (see pinnedFaceOf for
// why). Each entry is a list, not a single name: TheSportsDB's free tier doesn't have a cutout
// photo for every player, so if the first (intended) name has none yet in the live pool,
// pinnedFaceOf tries the next name on this pack's own list — never another pack's name, so two
// packs can never collide onto the same face just because one player's photo is missing. Every
// name across every pack's list is unique for exactly this reason.
export const PACK_ICON = {
  "season-stars": ["Jude Bellingham", "Vinicius Junior", "Rodri"],
  "legend-guarantee": ["Erling Haaland", "Kevin De Bruyne", "Harry Kane"],
  "matchday": ["Kylian Mbappe", "Mohamed Salah", "Robert Lewandowski"],
  "daily-free": ["John Stones", "Ben White", "Josko Gvardiol"],
  "starter": ["Bukayo Saka", "Martin Odegaard", "Declan Rice"],
  "lightning-gold": ["Victor Osimhen", "Julian Alvarez", "Alexander Isak"],
  "lightning-stars": ["Son Heung-Min", "Khvicha Kvaratskhelia", "Rafael Leao"],
  "bronze": ["Kieran Trippier", "Reece James", "Trent Alexander-Arnold"],
  "silver": ["Granit Xhaka", "Casemiro", "Moises Caicedo"],
  "gold-rare": ["Alphonso Davies", "Theo Hernandez", "Andy Robertson"],
  "premium-gold": ["Ilkay Gundogan", "Federico Valverde", "Joshua Kimmich"],
  "pick-86": ["Lamine Yamal", "Florian Wirtz", "Jamal Musiala"],
};
// Open this many packs to earn a Milestone 84+ Pack.
export const MILESTONE_GOAL = 5;
// Guests start at zero: playable coins only exist after creating an account (see onAuthed's
// welcome-bonus credit in App.jsx) — no free demo balance for an unregistered visitor.
export const START = { coins: 0, points: 0 };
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
