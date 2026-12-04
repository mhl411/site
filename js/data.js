// Все игроки и клубы вымышленные. Генерируются случайно.
const FIRST = ["Лукас","Мирон","Тиаго","Арне","Кенджи","Матео","Ильяс","Ноа","Эрик","Самуэль","Рафаэль","Деклан","Юсуф","Оскар","Бруно","Лео","Адриан","Кай","Нико","Илай","Тео","Марек","Даниэль","Йонас","Амир","Фелипе","Элиас","Виктор","Хуго","Марсель"];
const LAST  = ["Варгас","Нордстрём","Кольяри","Бранко","Азуми","Ферейра","Окафор","Линдквист","Мартель","Дюваль","Росси-Байер","Каримов","Сантуро","Хельмар","Обеле","Кастело","Вук","Тайо","Брайтвуд","Ласко","Морено","Эвертон","Карвальо","Штайнер","Ибарра","Ковач","Ле Блан","Мансур","Фальк","Оливейра"];
const NATIONS = [
  {n:"Бразилия",f:"🇧🇷"},{n:"Франция",f:"🇫🇷"},{n:"Аргентина",f:"🇦🇷"},{n:"Испания",f:"🇪🇸"},{n:"Германия",f:"🇩🇪"},
  {n:"Англия",f:"🏴"},{n:"Португалия",f:"🇵🇹"},{n:"Нидерланды",f:"🇳🇱"},{n:"Италия",f:"🇮🇹"},{n:"Нигерия",f:"🇳🇬"},
  {n:"Япония",f:"🇯🇵"},{n:"Марокко",f:"🇲🇦"},{n:"Хорватия",f:"🇭🇷"},{n:"Норвегия",f:"🇳🇴"},{n:"Уругвай",f:"🇺🇾"}
];
const CLUBS = [
  {n:"Норден Сити",s:"NC",c:["#1e6bff","#ffffff"]},{n:"Атлетико Аврора",s:"AA",c:["#d81e3a","#ffd23f"]},
  {n:"Стальные Волки",s:"СВ",c:["#4a5566","#ff8a00"]},{n:"Порт Санрайз",s:"PS",c:["#ff5a1f","#1b1b3a"]},
  {n:"Ривергейт",s:"RG",c:["#0aa36b","#ffffff"]},{n:"Олимпия Кастро",s:"OK",c:["#6b2bd9","#f2c94c"]},
  {n:"Королевский Лев",s:"КЛ",c:["#b8860b","#111111"]},{n:"Блю Харбор",s:"BH",c:["#00a3e0","#0b2545"]},
  {n:"ФК Вулкан",s:"ФВ",c:["#c1121f","#222222"]},{n:"Сильвер Пайнс",s:"SP",c:["#9aa5b1","#0f5132"]}
];
const POSITIONS = ["ВРТ","ЛЗ","ЦЗ","ПЗ","ЦОП","ЦП","ЦАП","ЛП","ПП","ЛВ","ПВ","ФРВ","НАП"];

// Редкости. min/max — диапазон рейтинга. walkout — показывать драматичный выход.
const RARITY = {
  bronze:  {label:"Бронза",        min:50, max:64, color:"#c98a5b", glow:"#ff9e5e", walkout:false},
  silver:  {label:"Серебро",       min:65, max:74, color:"#c9d1d9", glow:"#e6f0ff", walkout:false},
  gold:    {label:"Золото",        min:75, max:82, color:"#e9c46a", glow:"#ffd76a", walkout:false},
  rare:    {label:"Редкое золото", min:83, max:86, color:"#ffcf3f", glow:"#ffe27a", walkout:true},
  star:    {label:"Звезда недели", min:86, max:91, color:"#2be3ff", glow:"#29f0ff", walkout:true},
  hero:    {label:"Герой",         min:87, max:92, color:"#b04dff", glow:"#d58cff", walkout:true},
  legend:  {label:"Легенда",       min:90, max:97, color:"#fff4d6", glow:"#ffffff", walkout:true}
};
const RARITY_ORDER = ["bronze","silver","gold","rare","star","hero","legend"];

// Паки: цена в демо-монетах, кол-во карт и веса редкостей.
const PACKS = [
  {id:"bronze", name:"Бронзовый пак", price:1500, size:5, theme:"bronze",
   odds:{bronze:80, silver:17, gold:3}},
  {id:"gold", name:"Золотой пак", price:7500, size:6, theme:"gold",
   odds:{silver:20, gold:66, rare:12, star:1.6, hero:0.4}},
  {id:"premium", name:"Премиум золото", price:25000, size:9, theme:"premium",
   odds:{gold:55, rare:35, star:7, hero:2.5, legend:0.5}},
  {id:"legend", name:"Пак легенд", price:100000, size:3, theme:"legend",
   odds:{rare:40, star:30, hero:20, legend:10}}
];

const rnd = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
function weighted(odds){
  const entries = Object.entries(odds); const total = entries.reduce((s,[,w])=>s+w,0);
  let r = Math.random()*total;
  for (const [k,w] of entries){ if ((r-=w) <= 0) return k; }
  return entries[0][0];
}

function makePlayer(rarity){
  const R = RARITY[rarity];
  const ovr = rnd(R.min, R.max);
  const pos = pick(POSITIONS);
  const s = () => Math.max(30, Math.min(99, ovr + rnd(-14, 8)));
  const stats = pos==="ВРТ"
    ? {"ПРЫ":s(),"РУК":s(),"УДР":s(),"РЕА":s(),"СКР":s(),"ПОЗ":s()}
    : {"СКР":s(),"УДР":s(),"ПАС":s(),"ДРБ":s(),"ЗАЩ":s(),"ФИЗ":s()};
  return {
    id: Date.now().toString(36)+Math.random().toString(36).slice(2,7),
    name: pick(FIRST)+" "+pick(LAST), short: pick(LAST),
    ovr, pos, rarity, stats,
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
  cards.sort((a,b) => RARITY_ORDER.indexOf(b.rarity)-RARITY_ORDER.indexOf(a.rarity) || b.ovr-a.ovr);
  return cards;
}
