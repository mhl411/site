// Project-wide settings.

// Where pack cards come from — both are real players, never invented:
//   "local"       – Z1's own offline database (src/db/players.json), built from REAL_ROSTER /
//                   ICON_ROSTER by scripts/make-real-db.mjs. Works everywhere, no network.
//   "thesportsdb" – the same roster fetched live from TheSportsDB (names, nationality, club,
//                   club badge and the transparent `strCutout` portrait), with Z1's own ratings.
// If the chosen source can't be reached (no network, blocked inside an embedded preview, rate
// limit), the site quietly uses the local database instead — still real players, just offline.
export const PLAYER_SOURCE = "thesportsdb";

// TheSportsDB v1 key. "123" is the public free key (30 requests a minute, 1 result per search).
// A premium key raises the limits.
export const THESPORTSDB_KEY = "123";

// How long fetched player data is kept in localStorage before it is fetched again.
export const PLAYER_CACHE_DAYS = 7;

// Real players to fetch. `q` is the TheSportsDB search name (spaces as underscores).
// Ratings and positions here are Z1's own numbers, not taken from any game.
export const REAL_ROSTER = [
  { q: "Erling_Haaland", pos: "ST", rating: 92 },
  { q: "Kylian_Mbappe", pos: "ST", rating: 92 },
  { q: "Mohamed_Salah", pos: "RW", rating: 90 },
  { q: "Kevin_De_Bruyne", pos: "CM", rating: 90 },
  { q: "Jude_Bellingham", pos: "CAM", rating: 91 },
  { q: "Vinicius_Junior", pos: "LW", rating: 91 },
  { q: "Harry_Kane", pos: "ST", rating: 90 },
  { q: "Rodri", pos: "CDM", rating: 91 },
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
  { q: "Robert_Lewandowski", pos: "ST", rating: 86 },
  { q: "Thibaut_Courtois", pos: "GK", rating: 88 },
  { q: "Marc-Andre_ter_Stegen", pos: "GK", rating: 85 },
  { q: "Gianluigi_Donnarumma", pos: "GK", rating: 87 },
  { q: "Ederson", pos: "GK", rating: 85 },
  { q: "Emiliano_Martinez", pos: "GK", rating: 84 },
  { q: "David_Raya", pos: "GK", rating: 83 },
  { q: "Ruben_Dias", pos: "CB", rating: 85 },
  { q: "Antonio_Rudiger", pos: "CB", rating: 84 },
  { q: "Marquinhos", pos: "CB", rating: 85 },
  { q: "Josko_Gvardiol", pos: "CB", rating: 83 },
  { q: "Ben_White", pos: "CB", rating: 82 },
  { q: "John_Stones", pos: "CB", rating: 81 },
  { q: "Theo_Hernandez", pos: "LB", rating: 85 },
  { q: "Trent_Alexander-Arnold", pos: "RB", rating: 86 },
  { q: "Kieran_Trippier", pos: "RB", rating: 81 },
  { q: "Reece_James", pos: "RB", rating: 83 },
  { q: "Joshua_Kimmich", pos: "CDM", rating: 86 },
  { q: "Federico_Valverde", pos: "CM", rating: 86 },
  { q: "Moises_Caicedo", pos: "CDM", rating: 83 },
  { q: "Enzo_Fernandez", pos: "CM", rating: 83 },
  { q: "Granit_Xhaka", pos: "CM", rating: 82 },
  { q: "Ilkay_Gundogan", pos: "CM", rating: 83 },
  { q: "Nicolo_Barella", pos: "CM", rating: 84 },
  { q: "Casemiro", pos: "CDM", rating: 81 },
  { q: "Son_Heung-Min", pos: "LW", rating: 86 },
  { q: "Victor_Osimhen", pos: "ST", rating: 85 },
  { q: "Rafael_Leao", pos: "LW", rating: 84 },
  { q: "Khvicha_Kvaratskhelia", pos: "LW", rating: 85 },
  { q: "Julian_Alvarez", pos: "ST", rating: 84 },
  { q: "Alexander_Isak", pos: "ST", rating: 85 },
  { q: "Ousmane_Dembele", pos: "RW", rating: 85 },
  { q: "Leroy_Sane", pos: "RW", rating: 82 },
  { q: "Gabriel_Martinelli", pos: "LW", rating: 81 },
  { q: "Gabriel_Jesus", pos: "ST", rating: 80 },
  { q: "Darwin_Nunez", pos: "ST", rating: 81 },
  { q: "Kobbie_Mainoo", pos: "CM", rating: 77 },
  { q: "Warren_Zaire-Emery", pos: "CM", rating: 77 },
  { q: "Arda_Guler", pos: "CAM", rating: 78 },
  { q: "Endrick", pos: "ST", rating: 76 },
  { q: "Desire_Doue", pos: "CAM", rating: 78 },
  { q: "Gavi", pos: "CM", rating: 79 },
  { q: "Conor_Gallagher", pos: "CM", rating: 76 },
  { q: "Kalvin_Phillips", pos: "CDM", rating: 74 },
  { q: "Myles_Lewis-Skelly", pos: "LB", rating: 75 },
  { q: "Ben_Doak", pos: "RW", rating: 73 },
  { q: "Rico_Lewis", pos: "RB", rating: 68 },
  { q: "Carney_Chukwuemeka", pos: "CM", rating: 67 },
  { q: "Facundo_Buonanotte", pos: "CAM", rating: 65 },
  { q: "Youssoufa_Moukoko", pos: "ST", rating: 66 },
  { q: "Archie_Gray", pos: "CM", rating: 63 },
  { q: "Ethan_Nwaneri", pos: "CAM", rating: 64 },
  { q: "Chido_Obi", pos: "ST", rating: 62 },
  { q: "Max_Dowman", pos: "RW", rating: 58 },
];

// Icons: real legends of the game's history (not current players). Same fetch path as
// REAL_ROSTER (TheSportsDB), tagged `icon: true` so they form their own isolated pool —
// the Legend Guarantee pack draws only from these, and they never drop anywhere else.
export const ICON_ROSTER = [
  { q: "Pele", pos: "ST", rating: 98 },
  { q: "Diego_Maradona", pos: "CAM", rating: 97 },
  { q: "Ronaldo_Nazario", pos: "ST", rating: 96 },
  { q: "Zinedine_Zidane", pos: "CAM", rating: 96 },
  { q: "Ronaldinho", pos: "CAM", rating: 95 },
  { q: "Johan_Cruyff", pos: "ST", rating: 95 },
  { q: "Paolo_Maldini", pos: "CB", rating: 94 },
  { q: "Thierry_Henry", pos: "ST", rating: 94 },
  { q: "Lev_Yashin", pos: "GK", rating: 94 },
  { q: "David_Beckham", pos: "RW", rating: 92 },
  { q: "Roberto_Carlos", pos: "LB", rating: 91 },
  { q: "Ruud_Gullit", pos: "CAM", rating: 94 },
];

// Live support chat across devices (Supabase). Leave both empty to keep chats in this browser only.
// 1) Run supabase/support.sql in the Supabase SQL Editor.  2) Paste Project URL and the "anon public"
// key from Settings → API below. The anon key is public by design: the database only lets it call
// the support functions, and each visitor only sees their own chats. The operator key
// (select admin_key from support_config;) is NOT put here: it is entered once in admin.html → Support.
export const SUPPORT_SUPABASE = { url: "https://goxtfirblqqsiaeoiznt.supabase.co", anonKey: "sb_publishable_HEBm7krn79WbT_wS8JpBbA_c4gzp0pr" };
