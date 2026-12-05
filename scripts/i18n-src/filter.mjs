import fs from "fs";
const a = JSON.parse(fs.readFileSync("strings.json"));
const junk = s => /gradient|rgba?\(|\dpx|\ddeg|var\(--|translate|drop-shadow|Inter Variable|Barlow|min-width|prefers-|transform|opacity |ring-|hover:|duration-|^sbc-|^stake\.|^paid\.|cubic-bezier|ease-|^[A-Z0-9_]{3,}$|@z1-fut|^(PP|SHA-256|FUT|PC|Z1-FUT)$|^\{0\}$|^[\{\}0-9\s.,:+\-x%#·]*$|center top|^\d/.test(s);
const skipFile = f => /^(players\.js|config\.js|playerApiService\.js|PlayerAvatar\.jsx|LogoMark\.jsx|CurrencyIcons\.jsx|Background\.jsx|Scenes\.jsx|FootballArt\.jsx|Icons\.jsx|Emblems\.jsx)$/.test(f);
const out = a.filter(x => !junk(x.s) && !x.f.split(",").every(skipFile));
fs.writeFileSync("keep.json", JSON.stringify(out.map(x=>x.s)));
console.log(out.length, out.reduce((n,x)=>n+x.s.length,0));
const files={}; for (const x of out) for (const f of x.f.split(",")) files[f]=(files[f]||0)+1; console.log(files);
