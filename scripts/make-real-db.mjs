// Builds src/db/players.json from Z1's own real-player rosters (config.js), so the local
// database — used before TheSportsDB has answered, or if a visit is fully offline — is made
// of real footballers too, never invented ones. Nation/club here are a small factual lookup
// (no network call), separate from the live fetch, which gets fresher data from the API.
import { writeFileSync } from "fs";
import { REAL_ROSTER, ICON_ROSTER } from "../src/config.js";
import { stats } from "../src/players.js";

// q -> [nation, clubName], current squads (REAL_ROSTER) and each Icon's most associated club.
const FACTS = {
  Erling_Haaland: ["Norway", "Manchester City"], Kylian_Mbappe: ["France", "Real Madrid"],
  Mohamed_Salah: ["Egypt", "Liverpool"], Kevin_De_Bruyne: ["Belgium", "Manchester City"],
  Jude_Bellingham: ["England", "Real Madrid"], Vinicius_Junior: ["Brazil", "Real Madrid"],
  Harry_Kane: ["England", "Bayern Munich"], Rodri: ["Spain", "Manchester City"],
  Virgil_van_Dijk: ["Netherlands", "Liverpool"], Bukayo_Saka: ["England", "Arsenal"],
  Lamine_Yamal: ["Spain", "Barcelona"], Florian_Wirtz: ["Germany", "Liverpool"],
  Pedri: ["Spain", "Barcelona"], Declan_Rice: ["England", "Arsenal"],
  William_Saliba: ["France", "Arsenal"], Martin_Odegaard: ["Norway", "Arsenal"],
  Phil_Foden: ["England", "Manchester City"], Bruno_Fernandes: ["Portugal", "Manchester United"],
  Alisson: ["Brazil", "Liverpool"], Lautaro_Martinez: ["Argentina", "Inter Milan"],
  Achraf_Hakimi: ["Morocco", "Paris Saint-Germain"], Alphonso_Davies: ["Canada", "Bayern Munich"],
  Cole_Palmer: ["England", "Chelsea"], Jamal_Musiala: ["Germany", "Bayern Munich"],
  Robert_Lewandowski: ["Poland", "Barcelona"], Thibaut_Courtois: ["Belgium", "Real Madrid"],
  "Marc-Andre_ter_Stegen": ["Germany", "Barcelona"], Gianluigi_Donnarumma: ["Italy", "Paris Saint-Germain"],
  Ederson: ["Brazil", "Manchester City"], Emiliano_Martinez: ["Argentina", "Aston Villa"],
  David_Raya: ["Spain", "Arsenal"], Ruben_Dias: ["Portugal", "Manchester City"],
  Antonio_Rudiger: ["Germany", "Real Madrid"], Marquinhos: ["Brazil", "Paris Saint-Germain"],
  Josko_Gvardiol: ["Croatia", "Manchester City"], Ben_White: ["England", "Arsenal"],
  John_Stones: ["England", "Manchester City"], Theo_Hernandez: ["France", "AC Milan"],
  "Trent_Alexander-Arnold": ["England", "Real Madrid"], Kieran_Trippier: ["England", "Newcastle United"],
  Reece_James: ["England", "Chelsea"], Joshua_Kimmich: ["Germany", "Bayern Munich"],
  Federico_Valverde: ["Uruguay", "Real Madrid"], Moises_Caicedo: ["Ecuador", "Chelsea"],
  Enzo_Fernandez: ["Argentina", "Chelsea"], Granit_Xhaka: ["Switzerland", "Bayer Leverkusen"],
  Ilkay_Gundogan: ["Germany", "Manchester City"], Nicolo_Barella: ["Italy", "Inter Milan"],
  Casemiro: ["Brazil", "Manchester United"], "Son_Heung-Min": ["South Korea", "Tottenham Hotspur"],
  Victor_Osimhen: ["Nigeria", "Napoli"], Rafael_Leao: ["Portugal", "AC Milan"],
  Khvicha_Kvaratskhelia: ["Georgia", "Paris Saint-Germain"], Julian_Alvarez: ["Argentina", "Atletico Madrid"],
  Alexander_Isak: ["Sweden", "Newcastle United"], Ousmane_Dembele: ["France", "Paris Saint-Germain"],
  Leroy_Sane: ["Germany", "Bayern Munich"], Gabriel_Martinelli: ["Brazil", "Arsenal"],
  Gabriel_Jesus: ["Brazil", "Arsenal"], Darwin_Nunez: ["Uruguay", "Liverpool"],
  Kobbie_Mainoo: ["England", "Manchester United"], "Warren_Zaire-Emery": ["France", "Paris Saint-Germain"],
  Arda_Guler: ["Turkey", "Real Madrid"], Endrick: ["Brazil", "Real Madrid"],
  Desire_Doue: ["France", "Paris Saint-Germain"], Gavi: ["Spain", "Barcelona"],
  Conor_Gallagher: ["England", "Atletico Madrid"], Kalvin_Phillips: ["England", "Ipswich Town"],
  "Myles_Lewis-Skelly": ["England", "Arsenal"], Ben_Doak: ["Scotland", "Liverpool"],
  Rico_Lewis: ["England", "Manchester City"], Carney_Chukwuemeka: ["England", "Chelsea"],
  Facundo_Buonanotte: ["Argentina", "Brighton"], Youssoufa_Moukoko: ["Germany", "Borussia Dortmund"],
  Archie_Gray: ["England", "Tottenham Hotspur"], Ethan_Nwaneri: ["England", "Arsenal"],
  Chido_Obi: ["Denmark", "Manchester United"], Max_Dowman: ["England", "Arsenal"],
  // Icons: nation + the club they are most remembered at.
  Pele: ["Brazil", "Santos"], Diego_Maradona: ["Argentina", "Napoli"],
  Ronaldo_Nazario: ["Brazil", "Real Madrid"], Zinedine_Zidane: ["France", "Real Madrid"],
  Ronaldinho: ["Brazil", "Barcelona"], Johan_Cruyff: ["Netherlands", "Ajax"],
  Paolo_Maldini: ["Italy", "AC Milan"], Thierry_Henry: ["France", "Arsenal"],
  Lev_Yashin: ["Soviet Union", "Dynamo Moscow"], David_Beckham: ["England", "Manchester United"],
  Roberto_Carlos: ["Brazil", "Real Madrid"], Ruud_Gullit: ["Netherlands", "AC Milan"],
};

const out = [];
for (const entry of [...REAL_ROSTER, ...ICON_ROSTER.map(e => ({ ...e, icon: true }))]) {
  const [nationName, clubName] = FACTS[entry.q] || ["", ""];
  const parts = entry.q.replace(/_/g, " ").split(" ");
  const first = parts.length > 1 ? parts[0] : "", name = parts.length > 1 ? parts.slice(1).join(" ") : parts[0];
  const tier = entry.rating >= 90 ? "legend" : entry.rating >= 86 ? "star" : entry.rating >= 76 ? "gold" : entry.rating >= 65 ? "silver" : "bronze";
  out.push({
    pid: `z1-${entry.q.toLowerCase()}`,
    first, name, rating: entry.rating, pos: entry.pos, tier, rare: entry.rating >= 80,
    nation: `n:${nationName.toLowerCase()}`, nationName,
    club: clubName ? `t:local-${clubName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : "t:free", clubName,
    badge: null, cutout: null,
    stats: stats(entry.pos, entry.rating),
    real: true, icon: !!entry.icon,
  });
}
writeFileSync(new URL("../src/db/players.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(out.length, "real players written,", out.filter(p => p.icon).length, "icons");
