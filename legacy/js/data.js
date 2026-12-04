// All players and clubs are fictional and generated at random.
const FIRST = ["Lucas","Miro","Tiago","Arne","Kenji","Mateo","Ilyas","Noah","Erik","Samuel","Rafael","Declan","Yusuf","Oskar","Bruno","Leo","Adrian","Kai","Nico","Eli","Theo","Marek","Daniel","Jonas","Amir","Felipe","Elias","Viktor","Hugo","Marcel"];
const LAST  = ["Vargas","Nordstrom","Colliari","Branco","Azumi","Ferreira","Okafor","Lindqvist","Martel","Duval","Rossberg","Karimov","Santuro","Helmar","Obele","Castelo","Vuk","Taiwo","Brightwood","Lasko","Moreno","Everton","Carvalho","Steiner","Ibarra","Kovac","Leblanc","Mansour","Falk","Oliveira"];
const NATIONS = [
  {id:"br",n:"Brazil"},{id:"fr",n:"France"},{id:"ar",n:"Argentina"},{id:"es",n:"Spain"},{id:"de",n:"Germany"},
  {id:"en",n:"England"},{id:"pt",n:"Portugal"},{id:"nl",n:"Netherlands"},{id:"it",n:"Italy"},{id:"ng",n:"Nigeria"},
  {id:"jp",n:"Japan"},{id:"ma",n:"Morocco"},{id:"hr",n:"Croatia"},{id:"no",n:"Norway"},{id:"uy",n:"Uruguay"}
];
const CLUBS = [
  {n:"Norden City",s:"NC",c:["#1e6bff","#ffffff"]},{n:"Aurora Athletic",s:"AA",c:["#d81e3a","#ffd23f"]},
  {n:"Steel Wolves",s:"SW",c:["#4a5566","#ff8a00"]},{n:"Port Sunrise",s:"PS",c:["#ff5a1f","#1b1b3a"]},
  {n:"Rivergate",s:"RG",c:["#0aa36b","#ffffff"]},{n:"Olympia Castro",s:"OC",c:["#6b2bd9","#f2c94c"]},
  {n:"Royal Lions",s:"RL",c:["#b8860b","#111111"]},{n:"Blue Harbor",s:"BH",c:["#00a3e0","#0b2545"]},
  {n:"Vulcan FC",s:"VF",c:["#c1121f","#222222"]},{n:"Silver Pines",s:"SP",c:["#9aa5b1","#0f5132"]}
];
const POSITIONS = ["GK","LB","CB","RB","CDM","CM","CAM","LM","RM","LW","RW","CF","ST"];
const POS_NAME = {GK:"Goalkeeper",LB:"Left Back",CB:"Centre Back",RB:"Right Back",CDM:"Holding Mid",CM:"Central Mid",CAM:"Attacking Mid",LM:"Left Mid",RM:"Right Mid",LW:"Left Wing",RW:"Right Wing",CF:"Centre Forward",ST:"Striker"};

// Rarities. walkout = gets the full cinematic reveal.
const RARITY = {
  bronze: {label:"Bronze",        min:50, max:64, color:"#c98a5b", glow:"#ff9e5e", walkout:false},
  silver: {label:"Silver",        min:65, max:74, color:"#c9d1d9", glow:"#e6f0ff", walkout:false},
  gold:   {label:"Gold",          min:75, max:82, color:"#e9c46a", glow:"#ffd76a", walkout:false},
  rare:   {label:"Rare Gold",     min:83, max:86, color:"#ffcf3f", glow:"#ffd84a", walkout:true},
  star:   {label:"Matchday Star", min:86, max:91, color:"#2be3ff", glow:"#29f0ff", walkout:true},
  hero:   {label:"Hero",          min:87, max:92, color:"#b04dff", glow:"#c77dff", walkout:true},
  legend: {label:"Legend",        min:90, max:97, color:"#fff4d6", glow:"#fff1c1", walkout:true}
};
const RARITY_ORDER = ["bronze","silver","gold","rare","star","hero","legend"];

// Packs: price in demo coins, card count, rarity weights, illustration.
const PACKS = [
  {id:"street", name:"Street Ball", tag:"Starter", price:1500, size:5, theme:"bronze", art:"ball",
   blurb:"Five cards to kick things off.", odds:{bronze:80, silver:17, gold:3}},
  {id:"strike", name:"Gold Strike", tag:"Popular", price:7500, size:6, theme:"gold", art:"striker",
   blurb:"Six cards, mostly gold, with a shot at a star.", odds:{silver:20, gold:66, rare:12, star:1.6, hero:0.4}},
  {id:"wall", name:"Last Line", tag:"Premium", price:25000, size:9, theme:"premium", art:"keeper",
   blurb:"Nine cards with boosted rare odds.", odds:{gold:55, rare:35, star:7, hero:2.5, legend:0.5}},
  {id:"legend", name:"Legends Trophy", tag:"Featured", price:100000, size:3, theme:"legend", art:"trophy",
   blurb:"Three cards. Every one is rare or better, with a 10% chance of a Legend.", odds:{rare:40, star:30, hero:20, legend:10}}
];

const rnd = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
function weighted(odds){
  const e = Object.entries(odds); let r = Math.random()*e.reduce((s,[,w])=>s+w,0);
  for (const [k,w] of e){ if ((r-=w) <= 0) return k; }
  return e[0][0];
}

function makePlayer(rarity){
  const R = RARITY[rarity], ovr = rnd(R.min, R.max), pos = pick(POSITIONS);
  const s = () => Math.max(30, Math.min(99, ovr + rnd(-14, 8)));
  const keys = pos==="GK" ? ["DIV","HND","KCK","REF","SPD","POS"] : ["SPD","SHT","PAS","DRB","DEF","PHY"];
  const last = pick(LAST);
  return {
    id: Date.now().toString(36)+Math.random().toString(36).slice(2,7),
    name: pick(FIRST)+" "+last, short: last, ovr, pos, rarity,
    stats: Object.fromEntries(keys.map(k => [k, s()])),
    nation: pick(NATIONS), club: pick(CLUBS),
    look: {skin: pick(["#f1c9a5","#d9a07a","#b07650","#7a4a2c","#5a3520"]), hair: pick(["#1a1a1a","#3b2416","#8a5a2b","#d8b26a","#6b6b6b"]), style: rnd(0,3)}
  };
}
function quickSell(p){
  const base = {bronze:150, silver:350, gold:800, rare:2500, star:6000, hero:9000, legend:20000}[p.rarity];
  return Math.round(base * (1 + (p.ovr - RARITY[p.rarity].min) * 0.08) / 50) * 50;
}
function openPack(pack){
  const cards = Array.from({length: pack.size}, () => makePlayer(weighted(pack.odds)));
  return cards.sort((a,b) => RARITY_ORDER.indexOf(b.rarity)-RARITY_ORDER.indexOf(a.rarity) || b.ovr-a.ovr);
}
