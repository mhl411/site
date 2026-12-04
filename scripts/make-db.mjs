// One-off: builds src/db/players.json, 40 fictional players rated 75-96.
import { writeFileSync } from "fs";
import { NATIONS, CLUBS, stats } from "../src/players.js";
const FIRST = ["Mateo","Luca","Kofi","Andrei","Tomas","Yuki","Rafael","Elias","Idris","Noah","Bruno","Sami","Viktor","Kai","Dario","Oskar","Thiago","Malik","Emil","Joel","Nico","Ilan","Arno","Tiago","Leon","Marek","Jonas","Ruben","Adem","Felix","Hugo","Ivo","Santi","Teo","Bas","Caio","Lior","Remi","Aron","Paulo"];
const LAST = ["Varela","Brandt","Moretti","Asante","Lindqvist","Duvall","Kowal","Hartvig","Navarro","Ferrante","Okafor","Silvan","Marchesi","Reyes","Novaro","Castell","Ivers","Delmont","Achterberg","Sorel","Quintana","Halvorsen","Benali","Rocha","Vidmar","Laurin","Esposti","Mensah","Torvik","Aldana","Kessler","Oyelaran","Brisco","Falk","Montiel","Szabor","Valcourt","Ndiaye-Brook","Petrakis","Ostrander"];
const POS = ["ST","ST","CAM","RW","LW","CM","CM","CDM","CB","CB","LB","RB","GK"];
let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; // seeded, so the file is stable
const plan = [["legend", true, 91, 96, 4], ["star", true, 86, 93, 8], ["gold", true, 84, 89, 10], ["gold", true, 79, 83, 8], ["gold", false, 75, 80, 10]];
const out = []; let i = 0;
for (const [tier, rare, lo, hi, n] of plan) for (let k = 0; k < n; k++, i++) {
  const rating = lo + Math.floor(r() * (hi - lo + 1)), pos = POS[Math.floor(r() * POS.length)];
  out.push({ pid: `p${String(i + 1).padStart(2, "0")}`, first: FIRST[i], name: LAST[i], rating, pos, tier, rare,
    nation: NATIONS[Math.floor(r() * NATIONS.length)].id, club: CLUBS[Math.floor(r() * CLUBS.length)].id, stats: stats(pos, rating) });
}
writeFileSync(new URL("../src/db/players.json", import.meta.url), JSON.stringify(out, null, 1));
console.log(out.length, out.map(p => p.rating).sort((a, b) => b - a).join(" "));
