// Real-world nations (flags) and Z1's own club crest art, shared by every mode. Player
// identities themselves all come from src/db/players.json or the live TheSportsDB fetch —
// nothing here invents a player.

// Flag specs: v = vertical stripes, h = horizontal (with weights), cross = nordic, gcross = centred cross, disc, brazil.
export const NATIONS = [
  { id: "FR", name: "France", f: { v: ["#1f3f9a", "#ffffff", "#e1262d"] } },
  { id: "IT", name: "Italy", f: { v: ["#0b8a43", "#ffffff", "#cf2b36"] } },
  { id: "DE", name: "Germany", f: { h: ["#111111", "#dd0000", "#ffce00"] } },
  { id: "NL", name: "Netherlands", f: { h: ["#ae1c28", "#ffffff", "#21468b"] } },
  { id: "BE", name: "Belgium", f: { v: ["#111111", "#fdda24", "#ef3340"] } },
  { id: "IE", name: "Ireland", f: { v: ["#169b62", "#ffffff", "#ff883e"] } },
  { id: "NG", name: "Nigeria", f: { v: ["#008751", "#ffffff", "#008751"] } },
  { id: "ES", name: "Spain", f: { h: ["#c60b1e", "#ffc400", "#c60b1e"], w: [1, 2, 1] } },
  { id: "CO", name: "Colombia", f: { h: ["#fcd116", "#003893", "#ce1126"], w: [2, 1, 1] } },
  { id: "AR", name: "Argentina", f: { h: ["#74acdf", "#ffffff", "#74acdf"], sun: "#f6b40e" } },
  { id: "PL", name: "Poland", f: { h: ["#ffffff", "#dc143c"] } },
  { id: "UA", name: "Ukraine", f: { h: ["#0057b7", "#ffd700"] } },
  { id: "SE", name: "Sweden", f: { cross: ["#006aa7", "#fecc00"] } },
  { id: "DK", name: "Denmark", f: { cross: ["#c8102e", "#ffffff"] } },
  { id: "NO", name: "Norway", f: { cross: ["#ba0c2f", "#ffffff", "#00205b"] } },
  { id: "JP", name: "Japan", f: { disc: ["#ffffff", "#bc002d"] } },
  { id: "EN", name: "England", f: { gcross: ["#ffffff", "#ce1124"] } },
  { id: "BR", name: "Brazil", f: { brazil: true } },
];

// Flags for real players (from TheSportsDB's `strNationality`, e.g. "Egypt"), keyed by lowercase
// name. Reuses NATIONS' flags where the name matches, plus the extra countries the real roster
// needs. Approximate (stripes/crosses only, no emblems) — same simplification as NATIONS above.
export const REAL_FLAGS = {
  ...Object.fromEntries(NATIONS.map(n => [n.name.toLowerCase(), n.f])),
  egypt: { h: ["#ce1126", "#ffffff", "#000000"] },
  portugal: { v: ["#046a38", "#da020e"] },
  morocco: { disc: ["#c1272d", "#006233"] },
  canada: { v: ["#ff0000", "#ffffff", "#ff0000"] },
  croatia: { h: ["#ff0000", "#ffffff", "#171796"] },
  uruguay: { h: ["#0038a8", "#ffffff"] },
  ecuador: { h: ["#ffd100", "#0052a5", "#ef3340"], w: [2, 1, 1] },
  switzerland: { gcross: ["#d52b1e", "#ffffff"] },
  "south korea": { disc: ["#ffffff", "#c60c30"] },
  georgia: { gcross: ["#ffffff", "#ff0000"] },
  turkey: { disc: ["#e30a17", "#ffffff"] },
  scotland: { v: ["#0065bd"] },
};

// Invented clubs: colours, crest shape and monogram.
export const CLUBS = [
  { id: "hcf", name: "Harbour City", mono: "HC", c1: "#0e3a8a", c2: "#f5c518", shape: "shield", kit: "stripes", collar: "v" },
  { id: "nra", name: "Northridge Athletic", mono: "NA", c1: "#b91c1c", c2: "#ffffff", shape: "round", kit: "hoops", collar: "crew" },
  { id: "vmu", name: "Valmont United", mono: "VU", c1: "#111827", c2: "#22d3ee", shape: "diamond", kit: "sash", collar: "polo" },
  { id: "spr", name: "Sporting Riverside", mono: "SR", c1: "#047857", c2: "#fde68a", shape: "shield", kit: "halves", collar: "crew" },
  { id: "ost", name: "Ostrava Lions", mono: "OL", c1: "#7c2d12", c2: "#fbbf24", shape: "round", kit: "pinstripe", collar: "v" },
  { id: "cel", name: "Celestia FC", mono: "CF", c1: "#5b21b6", c2: "#e9d5ff", shape: "shield", kit: "chevron", collar: "v" },
  { id: "mrs", name: "Marisol Rovers", mono: "MR", c1: "#0369a1", c2: "#f8fafc", shape: "diamond", kit: "plain", collar: "polo" },
  { id: "kng", name: "Kingsgate Town", mono: "KT", c1: "#1f2937", c2: "#f43f5e", shape: "round", kit: "stripes", collar: "crew" },
];

export const POSITIONS = ["GK", "CB", "CB", "LB", "RB", "CDM", "CM", "CM", "CAM", "LW", "RW", "ST", "ST"];

// Rarity tiers: colour drives the light from the pack seams and the tunnel, and the card's own
// metal gradient (metal: [highlight, mid, deep, accent] — see PlayerCard.jsx's frame/background).
// 2026-12-08: retuned every tier's exact hex values to a strict, instantly-readable EA FC-style
// hierarchy per the user's spec — a copper-brown Bronze, cool steel Silver, warm amber Gold, a
// brighter glossy neon-edged Rare/Elite Gold, black-gold or blue-purple esports-style Star
// cards, and a white-silver marble Icon with a gold crown. Only the colours changed: the card's
// shield SHAPE (PlayerCard.jsx), the mandatory real photo, and every rating band in tierOf()
// below are unchanged on purpose — tierOf already drives the whole tuned economy (sellValue,
// pack categories, RTP), and shifting its boundaries would retune pricing across the board for
// a purely visual ask.
export const RARITY = {
  bronze: { label: "Bronze", light: "#C2824A", glow: "#92400E", metal: ["#92400E", "#78350F", "#451A03", "#B45309"], ink: "#FDE9D0", dark: true, topGlow: "rgba(194,130,74,.28)" },
  silver: { label: "Silver", light: "#E2E8F0", glow: "#CBD5E1", metal: ["#CBD5E1", "#94A3B8", "#475569", "#E2E8F0"], ink: "#111827" },
  gold:   { label: "Gold", light: "#FBBF24", glow: "#D97706", metal: ["#F59E0B", "#D97706", "#78350F", "#FCD34D"], ink: "#2b1e00" },
  weekly: { label: "Star of the Week", light: "#facc15", glow: "#facc15", metal: ["#4a4a4a", "#161616", "#050505", "#c9a227"], ink: "#fde68a", neon: true, dark: true, bolts: true, topGlow: "rgba(250,204,21,.22)" },
  star:   { label: "Season Star", light: "#22d3ee", glow: "#8b5cf6", metal: ["#bff6ff", "#2b7bff", "#1b0f55", "#a855f7"], ink: "#eef9ff", neon: true },
  legend: { label: "Legend", light: "#fde68a", glow: "#f472b6", metal: ["#fffdf2", "#f1dca0", "#8a6a2e", "#ffffff"], ink: "#2a1d05", neon: true },
  // Elite Gold: today's top-rated stars (90-92 OVR) — the "Rare / Elite Gold" tier from the
  // spec: a saturated, glossier gold than the classic Gold tier, with its neon edge (below)
  // standing in for the requested "neon gold outline", one tier below true Icons/Legends.
  eliteGold: { label: "Elite Gold", light: "#FDE047", glow: "#F59E0B", metal: ["#FEF3C7", "#FBBF24", "#92400E", "#FDE047"], ink: "#2b1e00", neon: true },
  // Icons: real legends of the game's history. Our own look (not a copy of any game's Icon
  // card template) — a pale pearl-and-gold finish instead of the usual neon rarity edge.
  icon:   { label: "Icon", light: "#caa355", glow: "#f3e3b5", metal: ["#fdf8ec", "#e9dcb0", "#8a6a2e", "#f6ecc9"], ink: "#4a3414", pearl: true },
};

// Rating -> tier, the single standard every mode (local DB, live API fetch, pack math,
// quick-sell value) uses, so a card's rarity always matches its OVR:
//   <65 bronze · 65-79 silver · 80-85 gold · 86-89 star (Season Star / Promo) ·
//   90-92 eliteGold (today's top stars) · icon flag -> legend (true Icons, 91-98).
export function tierOf(rating, icon) {
  if (icon) return "legend";
  if (rating >= 90) return "eliteGold";
  if (rating >= 86) return "star";
  if (rating >= 80) return "gold";
  if (rating >= 65) return "silver";
  return "bronze";
}

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a = 30, b = 99) => Math.max(a, Math.min(b, Math.round(v)));

export function stats(pos, r) {
  const w = { GK: [-25, -40, -10, -20, -45, -5], CB: [-8, -30, -12, -15, 4, 3], LB: [3, -22, -4, -2, -2, -6], RB: [3, -22, -4, -2, -2, -6],
    CDM: [-10, -12, 0, -4, 1, 2], CM: [-6, -6, 3, 0, -8, -4], CAM: [-2, -2, 3, 3, -30, -12], LW: [5, -3, -4, 3, -38, -14],
    RW: [5, -3, -4, 3, -38, -14], ST: [2, 3, -10, -2, -45, -2] }[pos];
  const k = pos === "GK" ? ["DIV", "HAN", "KIC", "REF", "SPD", "POS"] : ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"];
  return k.map((label, i) => [label, clamp(r + w[i] + rnd(-5, 5) + (pos === "GK" ? 22 : 0))]);
}

export const nationOf = id => NATIONS.find(x => x.id === id);
export const clubOf = id => CLUBS.find(x => x.id === id);
// Display names that also work for real players from the API (nationName / clubName on the card).
export const nationLabel = p => p?.nationName || nationOf(p?.nation)?.name || "";
export const clubLabel = p => p?.clubName || clubOf(p?.club)?.name || "";

// Invented leagues: four clubs each. Used by squad chemistry (same league = a link).
export const LEAGUES = [
  { id: "coast", name: "Coastline Premier", clubs: ["hcf", "nra", "mrs", "kng"] },
  { id: "conti", name: "Continental League", clubs: ["vmu", "spr", "ost", "cel"] },
];
// Real clubs (scripts/make-real-db.mjs gives each one an id like "t:local-manchester-city")
// mapped to their real-world league, by the slug after "t:local-". Factual grouping only —
// no club crests, badges or competition branding are used, just the league a club plays in.
const REAL_CLUB_LEAGUES = {
  "manchester-city": "Premier League", "manchester-united": "Premier League", liverpool: "Premier League",
  chelsea: "Premier League", arsenal: "Premier League", "tottenham-hotspur": "Premier League",
  "aston-villa": "Premier League", "newcastle-united": "Premier League", brighton: "Premier League", "ipswich-town": "Premier League",
  "real-madrid": "La Liga", barcelona: "La Liga", "atletico-madrid": "La Liga",
  "bayern-munich": "Bundesliga", "borussia-dortmund": "Bundesliga", "bayer-leverkusen": "Bundesliga",
  "paris-saint-germain": "Ligue 1",
  "inter-milan": "Serie A", "ac-milan": "Serie A", napoli: "Serie A",
  ajax: "Eredivisie", "dynamo-moscow": "Russian Premier League", santos: "Brasileirao",
};
export function leagueOf(clubId) {
  const fictional = LEAGUES.find(l => l.clubs.includes(clubId))?.id;
  if (fictional) return fictional;
  const m = /^t:local-(.+)$/.exec(clubId || "");
  return (m && REAL_CLUB_LEAGUES[m[1]]) || null;
}
export const leagueName = id => LEAGUES.find(l => l.id === id)?.name || id || "";
