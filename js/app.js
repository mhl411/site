const $ = s => document.querySelector(s);
const fmt = n => n.toLocaleString("ru-RU");
const START_COINS = 50000;
let state; try { state = JSON.parse(localStorage.getItem("pp_state")); } catch(e) {}
state = state || {coins: START_COINS, club: []};
const save = () => { try { localStorage.setItem("pp_state", JSON.stringify(state)); } catch(e) {} renderHeader(); };

/* ---------- SVG: аватар и эмблема (всё рисуется кодом, без чужих ассетов) ---------- */
function avatarSVG(p){
  const {skin, hair, style} = p.look; const k = p.club.c;
  const hairs = [
    `<path d="M38 44c0-16 10-24 22-24s22 8 22 24c-4-8-12-11-22-11s-18 3-22 11z" fill="${hair}"/>`,
    `<path d="M37 48c-2-20 10-29 23-29s25 9 23 29c-3-10-6-6-6-6-6-6-28-6-34 0 0 0-3-4-6 6z" fill="${hair}"/>`,
    `<path d="M40 40c4-12 12-16 20-16s16 4 20 16c-6-4-14-5-20-5s-14 1-20 5z" fill="${hair}"/>`,
    `<circle cx="60" cy="38" r="21" fill="${hair}"/><circle cx="44" cy="30" r="9" fill="${hair}"/><circle cx="76" cy="30" r="9" fill="${hair}"/>`
  ];
  return `<svg viewBox="0 0 120 120" class="avatar">
    <path d="M18 120c2-26 18-36 42-36s40 10 42 36z" fill="${k[0]}"/>
    <path d="M48 86l12 14 12-14" fill="none" stroke="${k[1]}" stroke-width="4"/>
    <rect x="52" y="66" width="16" height="20" rx="6" fill="${skin}"/>
    ${style===3 ? hairs[3] : ""}
    <ellipse cx="60" cy="50" rx="19" ry="23" fill="${skin}"/>
    ${style!==3 ? hairs[style] : ""}
  </svg>`;
}
function crestSVG(club, cls="crest", w=26){
  const [a,b] = club.c;
  return `<svg viewBox="0 0 60 70" class="${cls}" width="${w}" height="${w*70/60}">
    <path d="M30 2l26 8v24c0 18-12 28-26 34C16 62 4 52 4 34V10z" fill="${a}" stroke="${b}" stroke-width="3"/>
    <path d="M4 30h52" stroke="${b}" stroke-width="3" opacity=".6"/>
    <text x="30" y="48" text-anchor="middle" font-family="Oswald" font-weight="700" font-size="18" fill="${b}">${club.s}</text>
  </svg>`;
}

function cardHTML(p, extra="", style=""){
  const R = RARITY[p.rarity];
  const stats = Object.entries(p.stats).map(([k,v]) => `<span><b>${v}</b>${k}</span>`).join("");
  return `<div class="card r-${p.rarity} ${extra}" style="--c:${R.color};--g:${R.glow};${style}" data-id="${p.id}">
    <div class="shape"><div class="inner"></div></div>
    <div class="ovr">${p.ovr}</div><div class="pos">${p.pos}</div>
    <div class="flag">${p.nation.f}</div><div class="badge">${crestSVG(p.club)}</div>
    ${avatarSVG(p)}
    <div class="name">${p.short}</div>
    <div class="stats">${stats}</div>
    <div class="tag">${R.label}</div>
  </div>`;
}

/* ---------- Магазин и клуб ---------- */
function renderHeader(){
  $("#coins").textContent = fmt(state.coins);
  $("#clubCount").textContent = state.club.length;
  document.querySelectorAll(".buy").forEach(b => b.disabled = state.coins < +b.dataset.price);
}
function renderStore(){
  $("#packs").innerHTML = PACKS.map(pk => {
    const odds = Object.entries(pk.odds).map(([r,w]) => `<span>${RARITY[r].label}</span><b>${w}%</b>`).join("");
    return `<div class="pack-tile theme-${pk.theme}">
      <div class="pack theme-${pk.theme}"><div class="logo">P</div><div class="lbl">${pk.name}</div></div>
      <h3>${pk.name}</h3><div class="meta">${pk.size} карт</div>
      <div class="odds">${odds}</div>
      <button class="buy" data-pack="${pk.id}" data-price="${pk.price}"><span class="coin"></span>${fmt(pk.price)}</button>
    </div>`;
  }).join("");
  document.querySelectorAll(".buy").forEach(b => b.onclick = () => startOpening(PACKS.find(p => p.id===b.dataset.pack)));
  renderHeader();
}
function renderClub(){
  const sorted = [...state.club].sort((a,b) => b.ovr-a.ovr);
  $("#clubValue").textContent = sorted.length;
  $("#clubGrid").innerHTML = sorted.length ? sorted.map(p =>
    `<div class="club-item">${cardHTML(p,"mini")}<button class="sell" data-id="${p.id}">Продать за ${fmt(quickSell(p))}</button></div>`).join("")
    : `<div class="empty">Пока пусто. Открой первый пак в магазине.</div>`;
  document.querySelectorAll(".sell").forEach(b => b.onclick = () => {
    const i = state.club.findIndex(p => p.id===b.dataset.id);
    state.coins += quickSell(state.club[i]); state.club.splice(i,1); save(); renderClub();
  });
}
document.querySelectorAll(".tab").forEach(t => t.onclick = () => {
  document.querySelectorAll(".tab,.view").forEach(e => e.classList.remove("active"));
  t.classList.add("active"); $("#view-"+t.dataset.view).classList.add("active");
  if (t.dataset.view==="club") renderClub();
});
$("#refill").onclick = () => { state.coins += 50000; save(); };

/* ---------- Частицы ---------- */
const cv = $("#fx"), ctx = cv.getContext("2d"); let parts = [], raf;
function sizeCanvas(){ cv.width = innerWidth*devicePixelRatio; cv.height = innerHeight*devicePixelRatio; }
addEventListener("resize", sizeCanvas); sizeCanvas();
function burst(color, n=120, power=14){
  const cx = cv.width/2, cy = cv.height/2;
  for (let i=0;i<n;i++){ const a = Math.random()*Math.PI*2, v = (Math.random()*power+2)*devicePixelRatio;
    parts.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:1,size:(Math.random()*3+1)*devicePixelRatio,color: Math.random()<.3?"#fff":color}); }
  if (!raf) loop();
}
function loop(){
  ctx.clearRect(0,0,cv.width,cv.height);
  parts = parts.filter(p => p.life>0);
  for (const p of parts){ p.x+=p.vx; p.y+=p.vy; p.vx*=.96; p.vy=p.vy*.96+.15*devicePixelRatio; p.life-=.012;
    ctx.globalAlpha = Math.max(p.life,0); ctx.fillStyle = p.color; ctx.shadowBlur = 12; ctx.shadowColor = p.color;
    ctx.beginPath(); ctx.arc(p.x,p.y,p.size,0,7); ctx.fill(); }
  raf = parts.length ? requestAnimationFrame(loop) : (ctx.clearRect(0,0,cv.width,cv.height), null);
}

/* ---------- Открытие пака ---------- */
let run = null; // текущая сессия открытия
function wait(ms){ const r = run; return new Promise(res => { const t = setTimeout(res, ms); r.cancel.push(() => { clearTimeout(t); res(); }); }); }
function waitClick(el){ const r = run; return new Promise(res => { el.addEventListener("click", res, {once:true}); r.cancel.push(res); }); }
const skipped = () => run.skipped;
function flash(color){ const f = document.createElement("div"); f.className="flash"; f.style.background=color; $("#opening").append(f); setTimeout(()=>f.remove(),700); }

async function startOpening(pack){
  if (state.coins < pack.price) return;
  state.coins -= pack.price; save();
  const cards = openPack(pack), best = cards[0], R = RARITY[best.rarity];
  run = {cards, skipped:false, cancel:[]};
  const ov = $("#opening"); ov.classList.remove("hidden","lit"); $("#results").classList.add("hidden");
  $("#walkout").innerHTML = $("#reveal").innerHTML = "";
  ov.style.setProperty("--glow", getComputedStyle(document.querySelector(".theme-"+pack.theme)).getPropertyValue("--glow"));

  // 1. Пак в центре, ждём клик
  $("#packStage").innerHTML = `<div class="pack theme-${pack.theme}"><div class="logo">P</div><div class="lbl">${pack.name}</div></div><div class="hint">Нажми на пак</div>`;
  const packEl = $("#packStage .pack");
  await waitClick(packEl); if (skipped()) return;

  // 2. Зарядка: тряска, свечение меняется на цвет лучшей карты
  $("#packStage .hint").remove(); packEl.classList.add("charging");
  await wait(800); packEl.style.setProperty("--glow", R.glow);
  await wait(900); if (skipped()) return;
  packEl.classList.add("burst"); flash(R.glow); burst(R.glow, R.walkout?220:90);
  ov.style.setProperty("--glow", R.glow);
  await wait(450); $("#packStage").innerHTML = ""; if (skipped()) return;

  // 3. Выход (walkout) для редких: флаг → позиция → клуб
  if (R.walkout){
    ov.classList.add("lit");
    const steps = [
      `<div class="big">${best.nation.f}</div><div class="txt">${best.nation.n}</div>`,
      `<div class="big" style="font-family:Oswald;font-size:110px">${best.pos}</div><div class="txt">Позиция</div>`,
      `<div>${crestSVG(best.club,"crest",120)}</div><div class="txt">${best.club.n}</div>`
    ];
    for (const s of steps){
      $("#walkout").innerHTML = `<div class="teaser">${s}</div>`;
      await wait(1700); if (skipped()) return;
      $("#walkout .teaser").classList.add("out"); await wait(450); if (skipped()) return;
    }
    $("#walkout").innerHTML = "";
  }

  // 4. Переворот и появление лучшей карты
  $("#reveal").innerHTML = `<div class="shock"></div>
    <div class="flip"><div class="face">${cardHTML(best)}</div><div class="face back"><div class="cardback">P</div></div></div>
    <div class="rar-label">${R.label} · ${best.ovr}</div>
    <button class="btn gold continue">Дальше</button>`;
  await wait(900); flash(R.glow); burst(R.glow, R.walkout?260:120, R.walkout?18:12);
  if (best.rarity==="legend"||best.rarity==="hero"){ await wait(300); burst("#ffffff",160,20); }
  await waitClick($("#reveal .continue")); if (skipped()) return;
  showResults();
}

function showResults(){
  const {cards} = run;
  $("#packStage").innerHTML = $("#walkout").innerHTML = $("#reveal").innerHTML = "";
  $("#results").classList.remove("hidden");
  $("#resultsGrid").innerHTML = cards.map((p,i) => cardHTML(p, "", `animation-delay:${i*.12}s`)).join("");
  $("#sellSum").textContent = fmt(cards.reduce((s,p)=>s+quickSell(p),0));
}
function closeOpening(){ $("#opening").classList.add("hidden"); run = null; renderHeader(); }
$("#skip").onclick = () => { if (!run) return; if ($("#results").classList.contains("hidden")){ run.skipped = true; run.cancel.forEach(f=>f()); showResults(); } else { keepAll(); } };
function keepAll(){ state.club.push(...run.cards); save(); closeOpening(); }
$("#keepAll").onclick = keepAll;
$("#sellAll").onclick = () => { state.coins += run.cards.reduce((s,p)=>s+quickSell(p),0); save(); closeOpening(); };

renderStore();
