import fs from "fs";
const keys = JSON.parse(fs.readFileSync("keep_v1.json"));
const L = ["ru","de","es","fr","ar"];
const out = Object.fromEntries(L.map(l => [l, {}]));
let n = 0, bad = 0;
const put = (en, row) => {
  if (row.length === 1 && row[0] === "=") return;
  if (row.length !== 5) { console.log("COLS", row.length, en); bad++; return; }
  const ph = new Set(en.match(/\{\d+\}/g) || []);
  L.forEach((l, i) => {
    const t = row[i];
    for (const p of t.match(/\{\d+\}/g) || []) if (!ph.has(p)) { console.log("PH", l, en, "=>", t); bad++; }
    if (t !== en) out[l][en] = t;
  });
  n++;
};
for (const f of fs.readdirSync("tr").sort()) {
  for (const line of fs.readFileSync("tr/" + f, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const c = line.split("\t");
    if (f === "extra.tsv" || isNaN(+c[0])) put(c[0], c.slice(1));
    else { const en = keys[+c[0]]; if (en === undefined) { console.log("IDX", c[0]); continue; } put(en, c.slice(1)); }
  }
}
fs.mkdirSync("/home/user/site/src/locales", { recursive: true });
for (const l of L) fs.writeFileSync(`/home/user/site/src/locales/${l}.json`, JSON.stringify(out[l]));
console.log("rows", n, "bad", bad, Object.keys(out.ru).length);
