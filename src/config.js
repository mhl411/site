// Project-wide settings.

// Where pack cards come from:
//   "local"       – Z1's own fictional database (src/db/players.json). Works everywhere.
//   "thesportsdb" – real players from TheSportsDB (names, nationality, club, club badge and the
//                   transparent `strCutout` portrait), with Z1's own ratings from REAL_ROSTER.
// If the chosen source can't be reached (no network, blocked inside an embedded preview, rate
// limit), the site quietly uses the local database instead.
export const PLAYER_SOURCE = "thesportsdb";

// TheSportsDB v1 key. "123" is the public free key (30 requests a minute, 1 result per search).
// A premium key raises the limits.
export const THESPORTSDB_KEY = "123";

// How long fetched player data is kept in localStorage before it is fetched again.
export const PLAYER_CACHE_DAYS = 7;

// Real players to fetch. `q` is the TheSportsDB search name (spaces as underscores).
// Ratings and positions here are Z1's own numbers, not taken from any game.
export const REAL_ROSTER = [
  { q: "Erling_Haaland", pos: "ST", rating: 88 },
  { q: "Kylian_Mbappe", pos: "ST", rating: 88 },
  { q: "Mohamed_Salah", pos: "RW", rating: 87 },
  { q: "Kevin_De_Bruyne", pos: "CM", rating: 86 },
  { q: "Jude_Bellingham", pos: "CAM", rating: 87 },
  { q: "Vinicius_Junior", pos: "LW", rating: 87 },
  { q: "Harry_Kane", pos: "ST", rating: 87 },
  { q: "Rodri", pos: "CDM", rating: 87 },
  { q: "Virgil_van_Dijk", pos: "CB", rating: 86 },
  { q: "Bukayo_Saka", pos: "RW", rating: 85 },
  { q: "Lamine_Yamal", pos: "RW", rating: 85 },
  { q: "Florian_Wirtz", pos: "CAM", rating: 85 },
  { q: "Pedri", pos: "CM", rating: 84 },
  { q: "Declan_Rice", pos: "CDM", rating: 84 },
  { q: "William_Saliba", pos: "CB", rating: 84 },
  { q: "Martin_Odegaard", pos: "CAM", rating: 84 },
  { q: "Phil_Foden", pos: "CAM", rating: 83 },
  { q: "Bruno_Fernandes", pos: "CAM", rating: 83 },
  { q: "Alisson", pos: "GK", rating: 86 },
  { q: "Lautaro_Martinez", pos: "ST", rating: 84 },
  { q: "Achraf_Hakimi", pos: "RB", rating: 83 },
  { q: "Alphonso_Davies", pos: "LB", rating: 81 },
  { q: "Cole_Palmer", pos: "CAM", rating: 84 },
  { q: "Jamal_Musiala", pos: "CAM", rating: 85 },
];

// Live support chat across devices (Supabase). Leave both empty to keep chats in this browser only.
// 1) Run supabase/support.sql in the Supabase SQL Editor.  2) Paste Project URL and the "anon public"
// key from Settings → API below. The anon key is public by design: the database only lets it call
// the support functions, and each visitor only sees their own chats. The operator key
// (select admin_key from support_config;) is NOT put here: it is entered once in admin.html → Support.
export const SUPPORT_SUPABASE = { url: "https://goxtfirblqqsiaeoiznt.supabase.co", anonKey: "sb_publishable_HEBm7krn79WbT_wS8JpBbA_c4gzp0pr" };
