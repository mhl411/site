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

/* ---------- Player avatar ---------- */
function avatarSVG(p){
  const {skin, hair, style} = p.look, k = p.club.c, id = "j"+p.id;
  const hairs = [
    `<path d="M40 46c0-17 9-25 20-25s20 8 20 25c-4-8-11-11-20-11s-16 3-20 11z" fill="${hair}"/>`,
    `<path d="M39 50c-2-21 9-30 21-30s23 9 21 30c-2-9-6-12-21-12s-19 3-21 12z" fill="${hair}"/>`,
    `<path d="M42 40c4-11 11-15 18-15s14 4 18 15c-6-3-12-4-18-4s-12 1-18 4z" fill="${hair}"/>`,
    `<circle cx="60" cy="40" r="20" fill="${hair}"/>`
  ];
  return `<svg viewBox="0 0 120 120" class="avatar">
    <defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${k[0]}"/><stop offset="1" stop-color="${k[0]}" stop-opacity=".7"/></linearGradient></defs>
    <path d="M14 120c3-25 20-35 46-35s43 10 46 35z" fill="url(#${id})"/>
    <path d="M44 86l16 14 16-14" fill="none" stroke="${k[1]}" stroke-width="4"/>
    <rect x="52" y="66" width="16" height="22" rx="7" fill="${skin}"/><rect x="52" y="74" width="16" height="6" fill="#000" opacity=".12"/>
    ${style===3 ? hairs[3] : ""}
    <ellipse cx="60" cy="51" rx="18" ry="22" fill="${skin}"/>
    ${style!==3 ? hairs[style] : ""}
  </svg>`;
}

/* ---------- Pack illustrations (viewBox 200x240) ---------- */
function limbs(lines, w){ return lines.map(l => `<polyline points="${l.map(p=>p.join(",")).join(" ")}" stroke-width="${w}"/>`).join(""); }
function figure(pose){
  const g = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">`;
  const shape = (stroke, extra) => `${g}<g stroke="${stroke}">${limbs(pose.torso,30)}${limbs(pose.limbs,15)}</g></g><circle cx="${pose.head[0]}" cy="${pose.head[1]}" r="14" fill="${stroke}" ${extra||""}/>`;
  return `<g filter="url(#glow)" opacity=".9">${shape("var(--art-glow)")}</g><g>${shape("url(#fig)")}</g>`;
}
const POSES = {
  striker: {head:[96,46], torso:[[[92,68],[84,114]]],
    limbs:[[[92,72],[66,84],[48,70]], [[94,74],[118,88],[132,104]], [[84,116],[80,162],[70,206],[88,210]], [[86,116],[120,140],[152,126]]],
    ball:[168,118]},
  keeper: {head:[62,98], torso:[[[80,112],[128,148]]],
    limbs:[[[82,110],[60,82],[44,58]], [[84,116],[56,96],[34,78]], [[128,150],[160,158],[188,146]], [[126,154],[148,178],[176,196]]],
    gloves:[[44,58],[34,78]], ball:[30,40]}
};
function ballSVG(cx, cy, r){
  const pent = (x,y,s,rot) => `<path d="${[0,1,2,3,4].map(i=>{const a=rot+i*Math.PI*2/5;return (i?"L":"M")+(x+Math.cos(a)*s).toFixed(1)+" "+(y+Math.sin(a)*s).toFixed(1)}).join("")}Z" fill="#141821"/>`;
  const outer = [0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*Math.PI*2/5+Math.PI/5;return pent(cx+Math.cos(a)*r*.86, cy+Math.sin(a)*r*.86, r*.3, a+Math.PI/5)}).join("");
  const cid = "bc"+Math.round(cx)+Math.round(cy)+Math.round(r);
  return `<g><defs><clipPath id="${cid}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
    <radialGradient id="${cid}g" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#e8ecf2"/><stop offset="1" stop-color="#9aa3b2"/></radialGradient></defs>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${cid}g)"/>
    <g clip-path="url(#${cid})">${pent(cx,cy,r*.33,-Math.PI/2)}${outer}</g>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#000" stroke-opacity=".25"/></g>`;
}
let ART_UID = 0;
function packArtSVG(kind){
  const u = ++ART_UID;
  const defs = `<defs>
    <linearGradient id="fig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="var(--art-fill)"/></linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6cf"/><stop offset=".35" stop-color="#ffd34d"/><stop offset=".7" stop-color="#c98a00"/><stop offset="1" stop-color="#ffe9a0"/></linearGradient>
    <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter></defs>`;
  const speed = `<g stroke="var(--art-glow)" stroke-linecap="round" opacity=".55">${[[20,60,70],[10,92,50],[24,124,60],[14,156,40]].map(([x,y,l])=>`<line x1="${x}" y1="${y}" x2="${x+l}" y2="${y}" stroke-width="3"/>`).join("")}</g>`;
  let art = "";
  if (kind==="striker"){ const p=POSES.striker; art = speed + figure(p) + ballSVG(p.ball[0],p.ball[1],13) + `<path d="M150 112q14-30 40-40" fill="none" stroke="var(--art-glow)" stroke-width="2" stroke-dasharray="4 5" opacity=".8"/>`; }
  if (kind==="keeper"){ const p=POSES.keeper; art = `<g stroke="var(--art-glow)" opacity=".25" stroke-width="2">${[30,60,90,120,150,180].map(x=>`<line x1="${x}" y1="10" x2="${x}" y2="230"/>`).join("")}${[30,70,110,150,190].map(y=>`<line x1="10" y1="${y}" x2="190" y2="${y}"/>`).join("")}</g>` + figure(p) + p.gloves.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="var(--art-glow)"/>`).join("") + ballSVG(p.ball[0],p.ball[1]-6,13); }
  if (kind==="ball"){ art = `<g fill="none" stroke="var(--art-glow)" opacity=".5"><ellipse cx="100" cy="200" rx="70" ry="12" stroke-width="2"/><ellipse cx="100" cy="200" rx="46" ry="7" stroke-width="2"/></g><ellipse cx="100" cy="202" rx="48" ry="8" fill="#000" opacity=".35"/>` + speed + `<g filter="url(#glow)"><circle cx="100" cy="122" r="58" fill="var(--art-glow)" opacity=".7"/></g>` + ballSVG(100,122,58); }
  if (kind==="trophy"){ art = `<g filter="url(#glow)" opacity=".85"><path d="M58 34h84v34c0 34-20 56-42 60-22-4-42-26-42-60z" fill="var(--art-glow)"/></g>
    <g fill="none" stroke="url(#gold)" stroke-width="9" stroke-linecap="round"><path d="M60 50H38c0 26 14 40 30 42"/><path d="M140 50h22c0 26-14 40-30 42"/></g>
    <path d="M58 34h84v34c0 34-20 56-42 60-22-4-42-26-42-60z" fill="url(#gold)"/>
    <path d="M74 42h12v28c0 18 6 30 14 40-16-4-26-20-26-40z" fill="#fff" opacity=".45"/>
    <path d="M100 58l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#fff8dc" opacity=".9"/>
    <rect x="90" y="126" width="20" height="30" fill="url(#gold)"/><path d="M68 156h64l8 22H60z" fill="url(#gold)"/>
    <rect x="52" y="178" width="96" height="20" rx="3" fill="#2a1d05"/><rect x="52" y="178" width="96" height="4" fill="#ffd34d" opacity=".6"/>`; }
  return `<svg class="pk-art" viewBox="0 0 200 240">${defs}${art}</svg>`.replace(/(id="|url\(#)(fig|gold|glow)\b/g, `$1$2${u}`);
}

// Foil pouch outline with crimped top and bottom edges.
(function(){
  const n = 16, pts = [];
  for (let i=0;i<=n;i++) pts.push(`${(i/n*100).toFixed(2)}% ${i%2?0:2.2}%`);
  for (let i=n;i>=0;i--) pts.push(`${(i/n*100).toFixed(2)}% ${i%2?100:97.8}%`);
  document.documentElement.style.setProperty("--crimp", `polygon(${pts.join(",")})`);
})();

function packHTML(pk){
  return `<div class="pack t-${pk.theme}"><div class="pk-body">
    <div class="pk-bg"></div><div class="pk-rays"></div>
    ${packArtSVG(pk.art)}
    <div class="pk-holo"></div><div class="pk-glare"></div>
    <div class="pk-top">PITCHPULL</div>
    <div class="pk-name"><small>${pk.size} cards</small><b>${pk.name}</b></div>
  </div></div>`;
}

function cardHTML(p, extra="", style=""){
  const R = RARITY[p.rarity];
  const stats = Object.entries(p.stats).map(([k,v]) => `<span><b>${v}</b>${k}</span>`).join("");
  return `<div class="card r-${p.rarity} ${extra}" style="--c:${R.color};--g:${R.glow};${style}" data-id="${p.id}">
    <div class="shape"><div class="holo"></div><div class="glare"></div></div>
    <div class="ovr">${p.ovr}</div><div class="pos">${p.pos}</div>
    <div class="flag">${flagSVG(p.nation.id,24)}</div><div class="badge">${crestSVG(p.club,22)}</div>
    ${avatarSVG(p)}
    <div class="name">${p.short}</div>
    <div class="stats">${stats}</div>
    <div class="tag">${R.label}</div>
  </div>`;
}
