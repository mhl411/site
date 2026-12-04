// Fictional player generator. Nations use real flags; every name and club is invented.
const FIRST = ["Mateo","Luca","Kofi","Andrei","Tomas","Yuki","Rafael","Elias","Idris","Noah","Bruno","Sami","Viktor","Kai","Dario","Oskar","Thiago","Malik","Emil","Joel","Nico","Ilan","Arno","Tiago","Leon","Marek","Jonas","Ruben","Adem","Felix","Hugo","Ivo","Santi","Teo","Bas","Caio"];
const LAST = ["Varela","Brandt","Moretti","Asante","Lindqvist","Duvall","Kowal","Hartvig","Navarro","Ferrante","Okafor","Silvan","Marchesi","Reyes","Novaro","Castell","Ivers","Delmont","Achterberg","Sorel","Quintana","Halvorsen","Benali","Rocha","Vidmar","Laurin","Esposti","Mensah","Torvik","Aldana","Kessler","Oyelaran","Brisco","Falk","Montiel","Szabor"];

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

// Invented clubs: colours, crest shape and monogram.
export const CLUBS = [
  { id: "hcf", name: "Harbour City", mono: "HC", c1: "#0e3a8a", c2: "#f5c518", shape: "shield" },
  { id: "nra", name: "Northridge Athletic", mono: "NA", c1: "#b91c1c", c2: "#ffffff", shape: "round" },
  { id: "vmu", name: "Valmont United", mono: "VU", c1: "#111827", c2: "#22d3ee", shape: "diamond" },
  { id: "spr", name: "Sporting Riverside", mono: "SR", c1: "#047857", c2: "#fde68a", shape: "shield" },
  { id: "ost", name: "Ostrava Lions", mono: "OL", c1: "#7c2d12", c2: "#fbbf24", shape: "round" },
  { id: "cel", name: "Celestia FC", mono: "CF", c1: "#5b21b6", c2: "#e9d5ff", shape: "shield" },
  { id: "mrs", name: "Marisol Rovers", mono: "MR", c1: "#0369a1", c2: "#f8fafc", shape: "diamond" },
  { id: "kng", name: "Kingsgate Town", mono: "KT", c1: "#1f2937", c2: "#f43f5e", shape: "round" },
];

export const POSITIONS = ["GK", "CB", "CB", "LB", "RB", "CDM", "CM", "CM", "CAM", "LW", "RW", "ST", "ST"];

// Rarity tiers: colour drives the light from the pack seams and the tunnel.
export const RARITY = {
  bronze: { label: "Bronze", light: "#f0874a", glow: "#ff9b5c", metal: ["#f6c39b", "#b4622f", "#4a220b", "#e99a62"], ink: "#2a1206" },
  silver: { label: "Silver", light: "#dbe4ee", glow: "#e8f1ff", metal: ["#ffffff", "#aeb8c6", "#3c4452", "#e3e9f1"], ink: "#151a22" },
  gold:   { label: "Gold", light: "#fcd34d", glow: "#ffd95e", metal: ["#fff5c4", "#e2b22a", "#5a3f06", "#ffe27a"], ink: "#2b1e00" },
  star:   { label: "Season Star", light: "#22d3ee", glow: "#8b5cf6", metal: ["#bff6ff", "#2b7bff", "#1b0f55", "#a855f7"], ink: "#eef9ff", neon: true },
  legend: { label: "Legend", light: "#fde68a", glow: "#f472b6", metal: ["#fffdf2", "#f1dca0", "#8a6a2e", "#ffffff"], ink: "#2a1d05", neon: true },
};

const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a = 30, b = 99) => Math.max(a, Math.min(b, Math.round(v)));

function stats(pos, r) {
  const w = { GK: [-25, -40, -10, -20, -45, -5], CB: [-8, -30, -12, -15, 4, 3], LB: [3, -22, -4, -2, -2, -6], RB: [3, -22, -4, -2, -2, -6],
    CDM: [-10, -12, 0, -4, 1, 2], CM: [-6, -6, 3, 0, -8, -4], CAM: [-2, -2, 3, 3, -30, -12], LW: [5, -3, -4, 3, -38, -14],
    RW: [5, -3, -4, 3, -38, -14], ST: [2, 3, -10, -2, -45, -2] }[pos];
  const k = pos === "GK" ? ["DIV", "HAN", "KIC", "REF", "SPD", "POS"] : ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"];
  return k.map((label, i) => [label, clamp(r + w[i] + rnd(-5, 5) + (pos === "GK" ? 22 : 0))]);
}

let n = 0;
export function makePlayer(tier, min, max, extra = {}) {
  const rating = ri(min, max), pos = pick(POSITIONS);
  return { uid: `${Date.now().toString(36)}${(n++).toString(36)}${ri(0, 1e6).toString(36)}`, name: pick(LAST), first: pick(FIRST),
    rating, pos, nation: pick(NATIONS).id, club: pick(CLUBS).id, tier, rare: !!extra.rare || tier === "star" || tier === "legend", stats: stats(pos, rating), ...extra };
}

const roll = p => Math.random() * 100 < p;
// What each pack contains. Every item is a player for now.
export function openPack(id) {
  const out = [], add = (k, ...a) => { for (let i = 0; i < k; i++) out.push(makePlayer(...a)); };
  switch (id) {
    case "bronze": for (let i = 0; i < 12; i++) out.push(makePlayer("bronze", 52, 64, { rare: roll(8) })); break;
    case "premium-gold": add(1, "gold", 76, 84, { rare: true }); add(11, "gold", 75, 81); break;
    case "gold-rare":
      if (roll(1.5)) add(1, "star", 85, 89); else add(1, "gold", 82, 86, { rare: true });
      add(2, "gold", 78, 84, { rare: true }); add(9, "gold", 75, 82, { rare: true }); break;
    case "matchday": add(1, "star", 84, 89); add(1, "gold", 80, 85, { rare: true }); add(5, "gold", 75, 82); break;
    case "season-stars":
      if (roll(1.8)) add(1, "legend", 89, 95); add(1, "star", 88, 93);
      add(2, "gold", 84, 87, { rare: true }); while (out.length < 12) out.push(makePlayer("gold", 68, 82)); break;
    case "legend-guarantee": add(1, "legend", 88, 96); add(2, "gold", 84, 88, { rare: true }); break;
    default: add(5, "silver", 65, 74);
  }
  const seen = new Set();
  for (const p of out) {
    if (p.tier === "gold" && p.rating < 75) p.tier = "silver";
    for (let k = 0; seen.has(p.name) && k < 20; k++) p.name = pick(LAST);
    seen.add(p.name);
  }
  const rank = { legend: 4, star: 3, gold: 2, silver: 1, bronze: 0 };
  return out.sort((a, b) => rank[b.tier] - rank[a.tier] || b.rating - a.rating || b.rare - a.rare);
}

export const nationOf = id => NATIONS.find(x => x.id === id);
export const clubOf = id => CLUBS.find(x => x.id === id);
