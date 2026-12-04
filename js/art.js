// All artwork is drawn in code: flags, crests, avatars, pack illustrations.

/* ---------- Flags (simplified) ---------- */
function flagSVG(id, w=34){
  const h = w*2/3, V=(a,b,c)=>`<rect width="1" height="3" fill="${a}"/><rect x="1" width="1" height="3" fill="${b}"/><rect x="2" width="1" height="3" fill="${c}"/>`,
    H=(a,b,c)=>`<rect width="3" height="1" fill="${a}"/><rect y="1" width="3" height="1" fill="${b}"/><rect y="2" width="3" height="1" fill="${c}"/>`;
  const body = {
    fr:V("#0055a4","#fff","#ef4135"), it:V("#009246","#fff","#ce2b37"), ng:V("#008751","#fff","#008751"),
    de:H("#000","#dd0000","#ffce00"), nl:H("#ae1c28","#fff","#21468b"), hr:H("#ff0000","#fff","#171796")+`<rect x="1.2" y=".8" width=".6" height="1.1" rx=".15" fill="#ff0000" stroke="#fff" stroke-width=".08"/>`,
    es:`<rect width="3" height="3" fill="#aa151b"/><rect y=".75" width="3" height="1.5" fill="#f1bf00"/>`,
    ar:H("#74acdf","#fff","#74acdf")+`<circle cx="1.5" cy="1.5" r=".28" fill="#f6b40e"/>`,
    uy:`<rect width="3" height="3" fill="#fff"/>${[.33,1,1.67,2.33].map(y=>`<rect y="${y}" width="3" height=".33" fill="#0038a8"/>`).join("")}<rect width="1.3" height="1.33" fill="#fff"/><circle cx=".65" cy=".66" r=".3" fill="#fcd116"/>`,
    jp:`<rect width="3" height="3" fill="#fff"/><circle cx="1.5" cy="1.5" r=".8" fill="#bc002d"/>`,
    en:`<rect width="3" height="3" fill="#fff"/><rect x="1.3" width=".4" height="3" fill="#ce1124"/><rect y="1.3" width="3" height=".4" fill="#ce1124"/>`,
    no:`<rect width="3" height="3" fill="#ba0c2f"/><rect x=".8" width=".6" height="3" fill="#fff"/><rect y="1.2" width="3" height=".6" fill="#fff"/><rect x=".95" width=".3" height="3" fill="#00205b"/><rect y="1.35" width="3" height=".3" fill="#00205b"/>`,
    br:`<rect width="3" height="3" fill="#009c3b"/><path d="M1.5 .35 2.75 1.5 1.5 2.65 .25 1.5z" fill="#ffdf00"/><circle cx="1.5" cy="1.5" r=".55" fill="#002776"/>`,
    pt:`<rect width="3" height="3" fill="#da291c"/><rect width="1.2" height="3" fill="#046a38"/><circle cx="1.2" cy="1.5" r=".45" fill="#ffe900"/>`,
    ma:`<rect width="3" height="3" fill="#c1272d"/><path d="M1.5 .9l.18.55h.57l-.46.33.18.55-.47-.34-.47.34.18-.55-.46-.33h.57z" fill="none" stroke="#006233" stroke-width=".09"/>`
  }[id];
  return `<svg class="flagsvg" viewBox="0 0 3 3" preserveAspectRatio="none" width="${w}" height="${h}">${body}</svg>`;
}

/* ---------- Club crest ---------- */
function crestSVG(club, w=26){
  const [a,b] = club.c;
  return `<svg viewBox="0 0 60 70" width="${w}" height="${w*70/60}">
    <path d="M30 2l26 8v24c0 18-12 28-26 34C16 62 4 52 4 34V10z" fill="${a}" stroke="${b}" stroke-width="3"/>
    <path d="M30 2l26 8v24c0 18-12 28-26 34z" fill="#000" opacity=".15"/>
    <text x="30" y="46" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="800" font-size="22" fill="${b}">${club.s}</text>
  </svg>`;
}

// Rendered images (3D player renders) are filled in by app.js at start-up.
const SNAP = {packs:{}, busts:{}};

// Foil pouch outline with crimped top and bottom edges.
(function(){
  const n = 16, pts = [];
  for (let i=0;i<=n;i++) pts.push(`${(i/n*100).toFixed(2)}% ${i%2?0:2.2}%`);
  for (let i=n;i>=0;i--) pts.push(`${(i/n*100).toFixed(2)}% ${i%2?100:97.8}%`);
  document.documentElement.style.setProperty("--crimp", `polygon(${pts.join(",")})`);
})();

function packHTML(pk){
  return `<div class="pack t-${pk.theme}"><div class="pk-body">
    <div class="pk-bg"></div><div class="pk-word">${pk.name}</div><div class="pk-light"></div>
    <img class="pk-art" alt="" src="${SNAP.packs[pk.id]||""}">
    <div class="pk-holo"></div><div class="pk-glare"></div>
    <div class="pk-top"><span>PITCHPULL</span><span>${pk.tag}</span></div>
    <div class="pk-name"><b>${pk.name}</b><small>${pk.size} players</small></div>
  </div></div>`;
}

function cardHTML(p, extra="", style=""){
  const R = RARITY[p.rarity];
  const stats = Object.entries(p.stats).map(([k,v]) => `<span><b>${v}</b>${k}</span>`).join("");
  return `<div class="card r-${p.rarity} ${extra}" style="--c:${R.color};--g:${R.glow};${style}" data-id="${p.id}">
    <div class="shape"><div class="holo"></div><div class="glare"></div></div>
    <div class="ovr">${p.ovr}</div><div class="pos">${p.pos}</div>
    <div class="flag">${flagSVG(p.nation.id,24)}</div><div class="badge">${crestSVG(p.club,22)}</div>
    <img class="avatar" alt="" src="${SNAP.busts[p.rarity]||""}">
    <div class="name">${p.short}</div>
    <div class="stats">${stats}</div>
    <div class="tag">${R.label}</div>
  </div>`;
}
